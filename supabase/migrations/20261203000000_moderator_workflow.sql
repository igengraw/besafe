
-- BeSafe moderator workflow
-- Tables, RLS policies, privileges and secure moderation functions.

-- 1. Moderators
CREATE TABLE IF NOT EXISTS public.moderators (
    user_id UUID PRIMARY KEY
        REFERENCES auth.users(id) ON DELETE CASCADE,
    role TEXT NOT NULL DEFAULT 'moderator'
        CHECK (role IN ('admin', 'moderator')),
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.moderators ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON public.moderators
FROM PUBLIC, anon, authenticated;

GRANT SELECT ON public.moderators TO authenticated;

DROP POLICY IF EXISTS "moderators_read_own_membership"
ON public.moderators;

CREATE POLICY "moderators_read_own_membership"
ON public.moderators
FOR SELECT
TO authenticated
USING ((SELECT auth.uid()) = user_id);


-- 2. Moderation history
CREATE TABLE IF NOT EXISTS public.moderation_log (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    report_id UUID NOT NULL
        REFERENCES public.reports(id) ON DELETE RESTRICT,
    moderator_id UUID NOT NULL
        REFERENCES auth.users(id) ON DELETE RESTRICT,
    action TEXT NOT NULL
        CHECK (action IN ('approved', 'rejected')),
    reason TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_moderation_log_report
ON public.moderation_log(report_id);

CREATE INDEX IF NOT EXISTS idx_moderation_log_moderator
ON public.moderation_log(moderator_id);

ALTER TABLE public.moderation_log ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON public.moderation_log
FROM PUBLIC, anon, authenticated;

GRANT SELECT ON public.moderation_log TO authenticated;

DROP POLICY IF EXISTS "moderators_read_moderation_history"
ON public.moderation_log;

CREATE POLICY "moderators_read_moderation_history"
ON public.moderation_log
FOR SELECT
TO authenticated
USING (
    EXISTS (
        SELECT 1
        FROM public.moderators m
        WHERE m.user_id = (SELECT auth.uid())
    )
);


-- 3. Restrict direct updates of reports
REVOKE UPDATE ON public.reports
FROM anon, authenticated;

DROP POLICY IF EXISTS "moderators_read_all_reports"
ON public.reports;

CREATE POLICY "moderators_read_all_reports"
ON public.reports
FOR SELECT
TO authenticated
USING (
    EXISTS (
        SELECT 1
        FROM public.moderators m
        WHERE m.user_id = (SELECT auth.uid())
    )
);


-- 4. Secure moderation function
CREATE OR REPLACE FUNCTION public.moderate_report(
    p_report_id UUID,
    p_action TEXT,
    p_reason TEXT DEFAULT NULL
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $function$
DECLARE
    v_moderator_id UUID;
    v_current_status TEXT;
    v_reason TEXT;
BEGIN
    v_moderator_id := auth.uid();

    IF v_moderator_id IS NULL THEN
        RAISE EXCEPTION 'Authentication required'
            USING ERRCODE = '28000';
    END IF;

    IF NOT EXISTS (
        SELECT 1
        FROM public.moderators m
        WHERE m.user_id = v_moderator_id
    ) THEN
        RAISE EXCEPTION 'Moderator access required'
            USING ERRCODE = '42501';
    END IF;

    IF p_report_id IS NULL THEN
        RAISE EXCEPTION 'Report ID is required'
            USING ERRCODE = '22023';
    END IF;

    IF p_action IS NULL
       OR p_action NOT IN ('approved', 'rejected') THEN
        RAISE EXCEPTION 'Invalid moderation action'
            USING ERRCODE = '22023';
    END IF;

    v_reason := NULLIF(pg_catalog.btrim(p_reason), '');

    IF p_action = 'rejected' AND v_reason IS NULL THEN
        RAISE EXCEPTION 'A rejection reason is required'
            USING ERRCODE = '22023';
    END IF;

    IF v_reason IS NOT NULL
       AND pg_catalog.char_length(v_reason) > 1000 THEN
        RAISE EXCEPTION 'Reason must not exceed 1000 characters'
            USING ERRCODE = '22023';
    END IF;

    SELECT r.status
    INTO v_current_status
    FROM public.reports r
    WHERE r.id = p_report_id
    FOR UPDATE;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Report not found'
            USING ERRCODE = 'P0002';
    END IF;

    IF v_current_status <> 'pending' THEN
        RAISE EXCEPTION 'Only pending reports can be moderated'
            USING ERRCODE = '55000';
    END IF;

    UPDATE public.reports
    SET status = p_action
    WHERE id = p_report_id;

    INSERT INTO public.moderation_log (
        report_id,
        moderator_id,
        action,
        reason
    )
    VALUES (
        p_report_id,
        v_moderator_id,
        p_action,
        v_reason
    );

    RETURN pg_catalog.jsonb_build_object(
        'report_id', p_report_id,
        'status', p_action
    );
END;
$function$;

REVOKE ALL ON FUNCTION
    public.moderate_report(UUID, TEXT, TEXT)
FROM PUBLIC, anon, authenticated;

GRANT EXECUTE ON FUNCTION
    public.moderate_report(UUID, TEXT, TEXT)
TO authenticated;


-- 5. Moderator invitations
CREATE TABLE IF NOT EXISTS public.moderator_invites (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    code_hash TEXT NOT NULL UNIQUE
        CHECK (code_hash ~ '^[0-9a-f]{64}$'),
    created_by UUID
        REFERENCES auth.users(id) ON DELETE SET NULL,
    expires_at TIMESTAMPTZ NOT NULL,
    used_at TIMESTAMPTZ,
    used_by UUID
        REFERENCES auth.users(id) ON DELETE RESTRICT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),

    CONSTRAINT invite_usage_consistency CHECK (
        (used_at IS NULL AND used_by IS NULL)
        OR
        (used_at IS NOT NULL AND used_by IS NOT NULL)
    )
);

CREATE INDEX IF NOT EXISTS idx_moderator_invites_expires
ON public.moderator_invites(expires_at);

ALTER TABLE public.moderator_invites
ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON public.moderator_invites
FROM PUBLIC, anon, authenticated;

GRANT ALL ON public.moderator_invites
TO service_role;


-- 6. Atomic invitation redemption
CREATE OR REPLACE FUNCTION public.redeem_moderator_invite(
    p_code_hash TEXT,
    p_user_id UUID
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $function$
DECLARE
    v_invite_id UUID;
BEGIN
    IF p_user_id IS NULL THEN
        RAISE EXCEPTION 'User ID is required';
    END IF;

    IF p_code_hash IS NULL
       OR p_code_hash !~ '^[0-9a-f]{64}$' THEN
        RAISE EXCEPTION 'Invalid invitation code';
    END IF;

    IF EXISTS (
        SELECT 1
        FROM public.moderators
        WHERE user_id = p_user_id
    ) THEN
        RAISE EXCEPTION 'User is already a moderator';
    END IF;

    UPDATE public.moderator_invites
    SET
        used_at = pg_catalog.now(),
        used_by = p_user_id
    WHERE code_hash = p_code_hash
      AND used_at IS NULL
      AND expires_at > pg_catalog.now()
    RETURNING id INTO v_invite_id;

    IF v_invite_id IS NULL THEN
        RAISE EXCEPTION
            'Invalid, expired or already used invitation';
    END IF;

    INSERT INTO public.moderators (user_id, role)
    VALUES (p_user_id, 'moderator');

    RETURN pg_catalog.jsonb_build_object(
        'success', true,
        'moderator_id', p_user_id,
        'role', 'moderator'
    );
END;
$function$;

REVOKE ALL ON FUNCTION
    public.redeem_moderator_invite(TEXT, UUID)
FROM PUBLIC, anon, authenticated;

GRANT EXECUTE ON FUNCTION
    public.redeem_moderator_invite(TEXT, UUID)
TO service_role;
