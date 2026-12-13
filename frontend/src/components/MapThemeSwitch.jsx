const THEMES = [
  { id: 'grey', label: 'Grey' },
  { id: 'dark', label: 'Dark' },
]

export default function MapThemeSwitch({ theme, onChange }) {
  return (
    <div className="map-theme-switch" role="group" aria-label="Map theme">
      {THEMES.map((option) => (
        <button
          key={option.id}
          type="button"
          aria-pressed={theme === option.id}
          onClick={() => onChange(option.id)}
        >
          {option.label}
        </button>
      ))}
    </div>
  )
}
