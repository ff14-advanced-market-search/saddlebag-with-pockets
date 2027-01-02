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
      className="flex w-full flex-col items-center justify-center gap-2 sm:w-auto sm:flex-row sm:flex-wrap">
      <span className="text-sm font-semibold text-gray-700 dark:text-gray-200 sm:text-base">
        Region
      </span>
      <div className="grid w-full grid-cols-2 gap-2 sm:flex sm:w-auto sm:flex-wrap sm:justify-center">
        {(['NA', 'EU'] as const).map((option) => (
          <button
            key={option}
            type="button"
            aria-pressed={region === option}
            onClick={() => onChange(option)}
            className={`min-h-11 min-w-0 rounded-lg px-2 py-2 text-sm font-semibold sm:min-h-0 sm:px-3 sm:py-1.5 sm:text-base ${
              region === option
                ? 'bg-blue-600 text-white'
                : 'bg-gray-200 text-gray-800 hover:bg-gray-300 dark:bg-gray-700 dark:text-gray-100 dark:hover:bg-gray-600'
            }`}>
            {option === 'NA' ? 'North America (NA)' : 'Europe (EU)'}
          </button>
        ))}
      </div>
    </div>
  )
}
