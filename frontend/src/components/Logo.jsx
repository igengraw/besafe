import logoOnDark from '../assets/besafe-logo-on-dark.svg'
import logoOnLight from '../assets/besafe-logo-on-light.svg'

// Full BeSafe logo (symbol + wordmark). Set onDark when it sits on a dark background.
export default function Logo({ height = 40, onDark = false }) {
  return (
    <img
      className="logo"
      src={onDark ? logoOnDark : logoOnLight}
      alt="BeSafe"
      width={Math.round((height * 526) / 138)}
      height={height}
    />
  )
}
