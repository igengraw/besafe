import { useEffect, useState } from 'react'
import {
  getModeratorRole,
  signOut,
  createModeratorInvite,
} from '../api/auth'
import {
  getPendingReports,
  getModerationHistory,
  moderateReport,
} from '../api/moderation'

function formatValue(value) {
  if (!value) return 'Not specified'
  return value.replaceAll('_', ' ')
}

function formatDate(value) {
  if (!value) return 'Unknown date'

  return new Date(`${value}T12:00:00`).toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  })
}

function ReportCard({ report, onDecision }) {
  const [reason, setReason] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  async function decide(action) {
    if (action === 'rejected' && !reason.trim()) {
      setError('Please provide a rejection reason.')
      return
    }

    if (
      !window.confirm(
        action === 'approved'
          ? 'Approve this report?'
          : 'Reject this report?'
      )
    ) {
      return
    }

    setLoading(true)
    setError('')

    try {
      await onDecision(report.id, action, reason)
    } catch (err) {
      setError(err.message || 'Could not update the report.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <article className="report-card moderation-report">
      <div className="moderation-report-header">
        <span className="moderation-category">
          {formatValue(report.category)}
        </span>

        <span className="moderation-status">
          Pending
        </span>
      </div>

      <div className="moderation-details">
        <div>
          <span className="field-label">Incident date</span>
          <strong>{formatDate(report.incident_date)}</strong>
        </div>

        <div>
          <span className="field-label">Time of day</span>
          <strong>{formatValue(report.time_of_day)}</strong>
        </div>

        <div>
          <span className="field-label">Person involved</span>
          <strong>{formatValue(report.who)}</strong>
        </div>

        <div>
          <span className="field-label">Context</span>
          <strong>{formatValue(report.context)}</strong>
        </div>
      </div>

      {report.description && (
        <div className="moderation-description">
          <span className="field-label">Description</span>
          <p>{report.description}</p>
        </div>
      )}

      <div className="moderation-reason">
        <label className="field-label" htmlFor={`reason-${report.id}`}>
          Rejection reason
        </label>

        <textarea
          id={`reason-${report.id}`}
          className="textarea"
          value={reason}
          onChange={(event) => setReason(event.target.value)}
          maxLength={1000}
          placeholder="Explain why this report should be rejected..."
        />
      </div>

      {error && (
        <p className="moderator-message is-error" role="alert">
          {error}
        </p>
      )}

      <div className="moderation-actions">
        <button
          type="button"
          className="btn btn-secondary"
          onClick={() => decide('rejected')}
          disabled={loading || !reason.trim()}
        >
          Reject
        </button>

        <button
          type="button"
          className="btn btn-primary"
          onClick={() => decide('approved')}
          disabled={loading}
        >
          Approve
        </button>
      </div>
    </article>
  )
}

export default function ModeratorDashboard() {
  const [role, setRole] = useState(null)
  const [access, setAccess] = useState('checking')
  const [activeTab, setActiveTab] = useState('pending')

  const [reports, setReports] = useState([])
  const [history, setHistory] = useState([])

  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')

  const [inviteLoading, setInviteLoading] = useState(false)
  const [createdInvite, setCreatedInvite] = useState(null)

  async function loadData() {
    setError('')

    const [pendingReports, moderationHistory] = await Promise.all([
      getPendingReports(),
      getModerationHistory(),
    ])

    setReports(pendingReports)
    setHistory(moderationHistory)
  }

  useEffect(() => {
    let active = true

    async function initialize() {
      try {
        const currentRole = await getModeratorRole()

        if (!active) return

        if (!currentRole) {
          setAccess('denied')
          return
        }

        setRole(currentRole)
        setAccess('granted')

        await loadData()
      } catch (err) {
        if (active) setError(err.message || 'Could not load dashboard.')
      } finally {
        if (active) setLoading(false)
      }
    }

    initialize()

    return () => {
      active = false
    }
  }, [])

  async function handleDecision(reportId, action, reason) {
    await moderateReport(reportId, action, reason)

    setReports((current) =>
      current.filter((report) => report.id !== reportId)
    )

    setMessage(
      action === 'approved'
        ? 'Report approved successfully.'
        : 'Report rejected successfully.'
    )

    await loadData()
  }

  async function handleCreateInvite() {
  setInviteLoading(true)
  setError('')
  setMessage('')

  try {
    const result = await createModeratorInvite()

    if (!result?.ok || !result?.invitationCode) {
      throw new Error('Could not create invitation.')
    }

    setCreatedInvite({
      code: result.invitationCode,
      expiresAt: result.expiresAt,
    })

    setMessage('Invitation created successfully. Copy the code now.')
  } catch (err) {
    setError(err.message || 'Could not create invitation.')
  } finally {
    setInviteLoading(false)
  }
}

async function handleCopyInvite() {
  if (!createdInvite?.code) return

  try {
    await navigator.clipboard.writeText(createdInvite.code)
    setMessage('Invitation code copied.')
  } catch {
    setMessage('Select and copy the invitation code manually.')
  }
}

  async function handleLogout() {
    try {
      await signOut()
      window.location.hash = '/moderator/login'
    } catch (err) {
      setError(err.message)
    }
  }

  if (access === 'checking' || loading) {
    return (
      <section className="shell moderator-page">
        <div className="report-card moderator-card">
          <p>Loading moderator dashboard...</p>
        </div>
      </section>
    )
  }

  if (access === 'denied') {
    return (
      <section className="shell moderator-page">
        <div className="report-card moderator-card">
          <h1>Access denied</h1>
          <p className="report-lead">
            Your account does not have moderator permissions.
          </p>

          <a href="#/moderator/login" className="btn btn-primary">
            Back to login
          </a>
        </div>
      </section>
    )
  }

  return (
    <section className="shell moderator-page">
      <div className="moderator-dashboard">
        <header className="moderator-dashboard-header">
          <div>
            <p className="eyebrow">BeSafe · Moderator Portal</p>
            <h1>Moderation Dashboard</h1>
            <p className="report-lead">
              Review anonymous reports before publication.
            </p>
          </div>

          <div className="moderator-account">
            <span className="moderator-role">
              {role}
            </span>

            <button
              type="button"
              className="btn btn-secondary"
              onClick={handleLogout}
            >
              Sign out
            </button>
          </div>
        </header>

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

        {role === 'admin' && (
            <section className="report-card moderator-invite-panel">
                <div className="moderator-invite-header">
                <div>
                    <p className="eyebrow">Administrator tools</p>
                    <h2>Moderator invitations</h2>
                    <p className="report-lead">
                    Create a one-time invitation for a new moderator.
                    Each invitation expires after 24 hours.
                    </p>
                </div>

                <button
                    type="button"
                    className="btn btn-primary"
                    onClick={handleCreateInvite}
                    disabled={inviteLoading}
                >
                    {inviteLoading ? 'Generating...' : 'Generate invitation'}
                </button>
                </div>

                {createdInvite && (
                <div className="moderator-invite-result">
                    <label className="field-label">
                    One-time invitation code
                    </label>

                    <input
                    className="moderator-input"
                    value={createdInvite.code}
                    readOnly
                    onFocus={(event) => event.target.select()}
                    />

                    <button
                    type="button"
                    className="btn btn-secondary"
                    onClick={handleCopyInvite}
                    >
                    Copy invitation code
                    </button>

                    <p className="map-note">
                    Expires: {new Date(createdInvite.expiresAt).toLocaleString()}
                    </p>

                    <p className="map-note">
                    Copy and share this code securely. It will not be shown again
                    after leaving this page.
                    </p>
                </div>
                )}
            </section>
            )}

        <nav className="moderator-tabs">
          <button
            type="button"
            className={activeTab === 'pending' ? 'is-active' : ''}
            onClick={() => setActiveTab('pending')}
          >
            Pending reports ({reports.length})
          </button>

          <button
            type="button"
            className={activeTab === 'history' ? 'is-active' : ''}
            onClick={() => setActiveTab('history')}
          >
            Moderation history
          </button>
        </nav>

        {activeTab === 'pending' && (
          <div className="moderation-list">
            {reports.length === 0 ? (
              <div className="report-card">
                <h2>All caught up!</h2>
                <p className="report-lead">
                  There are no reports waiting for moderation.
                </p>
              </div>
            ) : (
              reports.map((report) => (
                <ReportCard
                  key={report.id}
                  report={report}
                  onDecision={handleDecision}
                />
              ))
            )}
          </div>
        )}

        {activeTab === 'history' && (
          <div className="report-card moderation-history">
            <h2>Recent decisions</h2>

            {history.length === 0 ? (
              <p className="report-lead">
                No moderation decisions have been recorded yet.
              </p>
            ) : (
              history.map((item) => (
                <div className="moderation-history-item" key={item.id}>
                  <div>
                    <strong>{formatValue(item.action)}</strong>
                    <p>Report ID: {item.report_id}</p>
                    {item.reason && <p>Reason: {item.reason}</p>}
                  </div>

                  <span>
                    {new Date(item.created_at).toLocaleString()}
                  </span>
                </div>
              ))
            )}
          </div>
        )}
      </div>
    </section>
  )
}
