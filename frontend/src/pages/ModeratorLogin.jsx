
import { useState } from 'react'
import {
  signInWithEmail,
  getModeratorRole,
  activateModerator,
} from '../api/auth'

export default function ModeratorLogin() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [invitationCode, setInvitationCode] = useState('')

  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')

  async function handleSubmit(event) {
    event.preventDefault()

    setLoading(true)
    setError('')
    setMessage('')

    try {
      await signInWithEmail(email, password)

      // Check whether this account is already a moderator.
      const role = await getModeratorRole()

      if (role) {
        window.location.hash = '/moderator/dashboard'
        return
      }

      // An account without moderator membership needs an invitation.
      if (!invitationCode.trim()) {
        setMessage(
          'You are signed in, but moderator access is not activated. Enter your invitation code to continue.'
        )
        return
      }

      // Activate moderator membership using the invitation.
      await activateModerator(invitationCode)

      window.location.hash = '/moderator/dashboard'
    } catch (err) {
      setError(err.message || 'Could not sign in.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <section className="shell moderator-page">
      <div className="report-card moderator-card">
        <p className="eyebrow">BeSafe · Moderator Portal</p>

        <h1>Welcome back</h1>

        <p className="report-lead">
          Sign in to review and moderate submitted reports.
        </p>

        <form className="moderator-form" onSubmit={handleSubmit}>
          <div>
            <label className="field-label" htmlFor="moderator-email">
              Email address
            </label>

            <input
              id="moderator-email"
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
            <label className="field-label" htmlFor="moderator-password">
              Password
            </label>

            <input
              id="moderator-password"
              className="moderator-input"
              type="password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              placeholder="Enter your password"
              autoComplete="current-password"
              required
            />
          </div>

          <div>
            <label className="field-label" htmlFor="login-invitation">
              Invitation code (for new moderators)
            </label>

            <input
              id="login-invitation"
              className="moderator-input"
              type="text"
              value={invitationCode}
              onChange={(event) => setInvitationCode(event.target.value)}
              placeholder="BESAFE-..."
              maxLength={128}
              autoComplete="off"
            />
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
            disabled={loading}
          >
            {loading ? 'Signing in...' : 'Sign in'}
          </button>
        </form>

        <p className="moderator-switch">
          Don't have an account?{' '}
          <a href="#/moderator/register">
            Register with an invitation
          </a>
        </p>

        <a className="moderator-back" href="#/">
          Back to BeSafe
        </a>
      </div>
    </section>
  )
}
