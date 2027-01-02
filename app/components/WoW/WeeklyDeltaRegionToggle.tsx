import type { WoWServerRegion } from '~/requests/WoW/types'

export default function WeeklyDeltaRegionToggle({
  region,
  onChange
}: {
  region: WoWServerRegion
  onChange: (region: WoWServerRegion) => void
}) {
  return (
    <div
      role="group"
      aria-label="Region"
      className="flex flex-wrap items-center justify-center gap-2">
      <span className="font-semibold">Region</span>
      {(['NA', 'EU'] as const).map((option) => (
        <button
          key={option}
          type="button"
          aria-pressed={region === option}
          onClick={() => onChange(option)}
          className={`rounded-lg px-3 py-1.5 font-semibold ${
            region === option
              ? 'bg-blue-600 text-white'
              : 'bg-gray-200 text-gray-800 hover:bg-gray-300 dark:bg-gray-700 dark:text-gray-100 dark:hover:bg-gray-600'
          }`}>
          {option === 'NA' ? 'North America (NA)' : 'Europe (EU)'}
        </button>
      ))}
    </div>
  )
}
