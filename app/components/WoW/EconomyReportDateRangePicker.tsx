import { useState, type FormEvent } from 'react'
import { Form, Link, useNavigate } from '@remix-run/react'
import {
  buildEconomyReportDateRange,
  defaultHistoricalDraftRange,
  type EconomyReportMode
} from '~/utils/economyReportDateRange'

type HistoricalPathBuilder = (...args: [string]) => string

interface EconomyReportDateRangePickerProps {
  mode: EconomyReportMode
  startDate?: string | null
  endDate?: string | null
  livePath: string
  buildHistoricalPath: HistoricalPathBuilder
}

const EconomyReportDateRangePicker = ({
  mode,
  startDate,
  endDate,
  livePath,
  buildHistoricalPath
}: EconomyReportDateRangePickerProps) => {
  const navigate = useNavigate()
  const draftDefaults = defaultHistoricalDraftRange()
  const [draftStart, setDraftStart] = useState(
    startDate ?? draftDefaults.startDate
  )
  const [draftEnd, setDraftEnd] = useState(endDate ?? draftDefaults.endDate)
  const [error, setError] = useState<string | null>(null)

  const onSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const result = buildEconomyReportDateRange(draftStart, draftEnd)
    if ('error' in result) {
      setError(result.error)
      return
    }
    setError(null)
    navigate(buildHistoricalPath(result.range.slug))
  }

  return (
    <div
      data-pdf-exclude="true"
      className="mt-4 rounded-lg border border-gray-100 bg-gray-50/80 p-3 dark:border-slate-800 dark:bg-slate-950/40">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-gray-500 dark:text-gray-400">
            Report window
          </p>
          <p className="mt-0.5 text-sm text-gray-700 dark:text-gray-200">
            {mode === 'historical' && startDate && endDate
              ? `Historical ${startDate} → ${endDate} UTC (prices frozen at end of range)`
              : 'Live now vs past ~2 weeks of Blizzard history'}
          </p>
        </div>
        {mode === 'historical' ? (
          <Link
            to={livePath}
            className="rounded-md px-2.5 py-1 text-xs font-semibold text-amber-800 hover:bg-amber-100 dark:text-amber-300 dark:hover:bg-amber-950/50">
            Back to live report
          </Link>
        ) : null}
      </div>

      <Form
        method="get"
        onSubmit={onSubmit}
        className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-[1fr_1fr_auto] sm:items-end">
        <label className="block text-sm">
          <span className="mb-1 block text-xs font-medium text-gray-600 dark:text-gray-300">
            Start (UTC)
          </span>
          <input
            type="date"
            name="startDate"
            value={draftStart}
            onChange={(event) => {
              setDraftStart(event.target.value)
            }}
            className="w-full rounded-md border border-gray-300 bg-white px-2.5 py-1.5 text-sm text-gray-900 dark:border-slate-600 dark:bg-slate-800 dark:text-gray-100"
          />
        </label>
        <label className="block text-sm">
          <span className="mb-1 block text-xs font-medium text-gray-600 dark:text-gray-300">
            End (UTC)
          </span>
          <input
            type="date"
            name="endDate"
            value={draftEnd}
            onChange={(event) => {
              setDraftEnd(event.target.value)
            }}
            className="w-full rounded-md border border-gray-300 bg-white px-2.5 py-1.5 text-sm text-gray-900 dark:border-slate-600 dark:bg-slate-800 dark:text-gray-100"
          />
        </label>
        <button
          type="submit"
          className="inline-flex items-center justify-center rounded-md bg-amber-600 px-3 py-1.5 text-sm font-semibold text-white shadow-sm hover:bg-amber-700">
          View historical
        </button>
      </Form>
      {error ? (
        <p role="alert" className="mt-2 text-xs text-red-600 dark:text-red-400">
          {error}
        </p>
      ) : (
        <p className="mt-2 text-xs text-gray-500 dark:text-gray-400">
          Shareable URLs use classicwowforever-style date slugs (2–31 UTC days).
        </p>
      )}
    </div>
  )
}

export default EconomyReportDateRangePicker
