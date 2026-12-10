import { useEffect, useState } from 'react'
import { getStats } from '../api/stats'
import { label } from '../labels'
import almatySunset from '../assets/almaty-sunset-hero.png'

const STEPS = [
  {
    title: 'Describe the area',
    text: 'Pick a district and a few categories. No exact address, no description of a person.',
  },
  {
    title: 'Moderators review',
    text: 'Trained moderators remove identifying details before anything is published.',
  },
  {
    title: 'Patterns appear',
    text: 'Reports become area summaries on the map, helping students plan and organisations act.',
  },
]

export default function HomePage() {
  const [stats, setStats] = useState(null)

  useEffect(() => {
    getStats()
      .then(setStats)
      .catch(() => {})
  }, [])

  const topCategory = stats?.by_category?.[0]?.code

  return (
    <>
      <section className="shell">
        <div className="home-hero">
          <div>
            <p className="eyebrow">Almaty · Student safety</p>
            <h1>
              Say it safely.
              <br />
              See it clearly.
            </h1>
            <p className="hero-lead">
              An anonymous way to report harassment and see which areas of Almaty students
              feel unsafe. No name, no account, no tracking.
            </p>
            <div className="hero-actions">
              <a className="btn btn-primary" href="#/report">
                Report an incident
              </a>
              <a className="btn btn-secondary" href="#/map">
                Explore the map
              </a>
            </div>
            <div className="hero-points">
              <span>No account</span>
              <span>No IP logging</span>
              <span>Moderated</span>
            </div>
          </div>

          <div className="hero-visual hero-visual-cinematic" aria-hidden="true">
            <img className="hero-photo" src={almatySunset} alt="" />
            <div className="hero-photo-vignette" />
            <div className="hero-photo-shimmer" />
            <div className="hero-photo-orb hero-photo-orb-one" />
            <div className="hero-photo-orb hero-photo-orb-two" />
            <div className="hero-location-tag">
              <span className="hero-location-dot" />
              ALMATY <span>·</span> KAZAKHSTAN
            </div>
            <div className="hero-photo-caption">
              <span className="hero-caption-kicker">BE SAFE. BE HEARD.</span>
              <span className="hero-caption-line" />
            </div>
          </div>
        </div>

        <div className="step-grid">
          {STEPS.map((step, index) => (
            <article className="step-card" key={step.title}>
              <div className="step-num">{index + 1}</div>
              <h3>{step.title}</h3>
              <p>{step.text}</p>
            </article>
          ))}
        </div>

        <div className="home-stats">
  <div className="home-stat">
    <strong>{stats?.total ?? '—'}</strong>
    <span>Published reports</span>
  </div>

  <div className="home-stat">
    <strong>{stats?.recent?.last_30_days ?? '—'}</strong>
    <span>In the last 30 days</span>
  </div>

  <div className="home-stat">
    <strong>{topCategory ? label(topCategory) : '—'}</strong>
    <span>Most reported category</span>
  </div>

  <a className="text-link" href="#/stats">
    Explore statistics <span>↗</span>
  </a>
</div>
      </section>
    </>
  )
}
