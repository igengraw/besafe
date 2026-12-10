
import { supabase } from './supabaseClient'

// Register a new account.
export async function signUpWithEmail(email, password) {
  const { data, error } = await supabase.auth.signUp({
    email: email.trim().toLowerCase(),
    password,
    options: {
      emailRedirectTo: window.location.origin,
    },
  })

  if (error) throw new Error(error.message)

  return {
    user: data.user,
    needsEmailConfirmation: !data.session,
  }
}

// Sign in with email and password.
export async function signInWithEmail(email, password) {
  const { data, error } = await supabase.auth.signInWithPassword({
    email: email.trim().toLowerCase(),
    password,
  })

  if (error) throw new Error(error.message)

  return data.user
}

// Sign out.
export async function signOut() {
  const { error } = await supabase.auth.signOut()

  if (error) throw new Error(error.message)
}

// Get the current authenticated user.
export async function getCurrentUser() {
  const { data, error } = await supabase.auth.getUser()

  if (error) throw new Error(error.message)

  return data.user
}

// Activate moderator access using an invitation code.
export async function activateModerator(invitationCode) {
  const code = invitationCode.trim()

  if (code.length < 16 || code.length > 128) {
    throw new Error('Invalid invitation code')
  }

  const { data, error } = await supabase.functions.invoke(
    'redeem-moderator-invite',
    {
      body: { invitationCode: code },
    }
  )

  if (error) {
    let message = error.message

    try {
      const response = await error.context.json()
      if (response?.error) message = response.error
    } catch {
      // Keep the default error message.
    }

    throw new Error(message)
  }

  if (!data?.ok) {
    throw new Error('Could not activate moderator account')
  }

  return data
}

// Get the current user's moderator role.
export async function getModeratorRole() {
  const user = await getCurrentUser()

  if (!user) return null

  const { data, error } = await supabase
    .from('moderators')
    .select('role')
    .eq('user_id', user.id)
    .maybeSingle()

  if (error) throw new Error(error.message)

  return data?.role ?? null
}

// Generate an invitation (admin only).
export async function createModeratorInvite() {
  const { data, error } = await supabase.functions.invoke(
    'create-moderator-invite',
    {
      body: {},
    }
  )

  if (error) {
    let message = error.message

    try {
      const response = await error.context.json()
      if (response?.error) message = response.error
    } catch {
      // Keep the default error message.
    }

    throw new Error(message)
  }

  return data
}
