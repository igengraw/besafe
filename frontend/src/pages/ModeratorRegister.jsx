
import { useState } from 'react'
import {
  signUpWithEmail,
  activateModerator,
} from '../api/auth'

export default function ModeratorRegister() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [invitationCode, setInvitationCode] = useState('')

  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')
  const [confirmationRequired, setConfirmationRequired] = useState(false)

  async function handleSubmit(event) {
    event.preventDefault()

    setError('')
    setMessage('')

    if (password.length < 8) {
      setError('Password must contain at least 8 characters.')
      return
    }

    if (password !== confirmPassword) {
      setError('Passwords do not match.')
      return
    }

    const code = invitationCode.trim()

    if (code && (code.length < 16 || code.length > 128)) {
      setError('Invalid invitation code format.')
      return
    }

    setLoading(true)

    try {
      const result = await signUpWithEmail(email, password)

      // Email confirmation is required.
      // The invitation will be activated after the user signs in.
      if (result.needsEmailConfirmation) {
        setConfirmationRequired(true)
        setMessage(
          'Your registration request has been submitted. Check your email and confirm your address. Then sign in and activate your invitation.'
        )
        return
      }

      // Activate moderator access when a code was provided.
      if (code) {
        await activateModerator(code)

        window.location.hash = '/moderator/dashboard'
        return
      }

      // Bootstrap case: initial admin is promoted separately.
      setMessage(
        'Your account was created, but moderator access has not been assigned. The initial administrator must be promoted during project setup.'
      )
    } catch (err) {
      setError(err.message || 'Registration failed.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <section className="shell moderator-page">
      <div className="report-card moderator-card">
        <p className="eyebrow">BeSafe · Moderator Portal</p>

        <h1>Create account</h1>

        <p className="report-lead">
          Register to join the BeSafe moderation team.
        </p>

        <form className="moderator-form" onSubmit={handleSubmit}>
          <div>
            <label className="field-label" htmlFor="register-email">
              Email address
            </label>

            <input
              id="register-email"
              className="moderator-input"
              type="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              placeholder="moderator@example.com"
              autoComplete="email"
              required
            />
          </div>

          <div>
            <label className="field-label" htmlFor="register-password">
              Password
            </label>

            <input
              id="register-password"
              className="moderator-input"
              type="password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              placeholder="At least 8 characters"
              autoComplete="new-password"
              minLength={8}
              required
            />
          </div>

          <div>
            <label className="field-label" htmlFor="confirm-password">
              Confirm password
            </label>

            <input
              id="confirm-password"
              className="moderator-input"
              type="password"
              value={confirmPassword}
              onChange={(event) => setConfirmPassword(event.target.value)}
              placeholder="Repeat your password"
              autoComplete="new-password"
              required
            />
          </div>

          <div>
            <label className="field-label" htmlFor="invitation-code">
              Invitation code
            </label>

            <input
              id="invitation-code"
              className="moderator-input"
              type="text"
              value={invitationCode}
              onChange={(event) => setInvitationCode(event.target.value)}
              placeholder="BESAFE-..."
              maxLength={128}
              autoComplete="off"
            />

            <p className="map-note">
              A valid invitation is required for moderator access.
              The initial administrator is promoted separately.
            </p>
          </div>

          {error && (
            <p className="moderator-message is-error" role="alert">
              {error}
            </p>
          )}

          {message && (
            <p className="moderator-message is-info" role="status">
              {message}
            </p>
          )}

          <button
            type="submit"
            className="btn btn-primary btn-block"
            disabled={loading || confirmationRequired}
          >
            {loading ? 'Creating account...' : 'Create account'}
          </button>
        </form>

        <p className="moderator-switch">
          Already registered?{' '}
          <a href="#/moderator/login">Sign in</a>
        </p>

        <a className="moderator-back" href="#/">
          Back to BeSafe
        </a>
      </div>
    </section>
  )
}
