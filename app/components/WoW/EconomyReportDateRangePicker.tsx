import { useState, type FormEvent } from 'react'
import { Form, Link, useNavigate } from '@remix-run/react'
import {
  appendEconomyReportDateRangeSlug,
  buildEconomyReportFromReportDate,
  defaultHistoricalDraftReportDate,
  type EconomyReportMode
} from '~/utils/economyReportDateRange'

interface EconomyReportDateRangePickerProps {
  mode: EconomyReportMode
  reportDate?: string | null
  windowStartDate?: string | null
  livePath: string
}

const EconomyReportDateRangePicker = ({
  mode,
  reportDate,
  windowStartDate,
  livePath
}: EconomyReportDateRangePickerProps) => {
  const navigate = useNavigate()
  const [draftReportDate, setDraftReportDate] = useState(
    reportDate ?? defaultHistoricalDraftReportDate()
  )
  const [error, setError] = useState<string | null>(null)

  const onSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const result = buildEconomyReportFromReportDate(draftReportDate)
    if ('error' in result) {
      setError(result.error)
      return
    }
    setError(null)
    navigate(appendEconomyReportDateRangeSlug(livePath, result.range.slug))
  }

  return (
    <div
      data-pdf-exclude="true"
      className="mt-4 rounded-lg border border-gray-100 bg-gray-50/80 p-3 dark:border-slate-800 dark:bg-slate-950/40">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-gray-500 dark:text-gray-400">
            Report date
          </p>
          <p className="mt-0.5 text-sm text-gray-700 dark:text-gray-200">
            {mode === 'historical' && reportDate
              ? `Historical report date ${reportDate} UTC (lookback ${
                  windowStartDate ?? '—'
                } → ${reportDate}, prices frozen at report date)`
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
        className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-[1fr_auto] sm:items-end">
        <label className="block text-sm">
          <span className="mb-1 block text-xs font-medium text-gray-600 dark:text-gray-300">
            Report date (UTC)
          </span>
          <input
            type="date"
            name="reportDate"
            value={draftReportDate}
            onChange={(event) => {
              setDraftReportDate(event.target.value)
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
          Uses this day as the end of a fixed ~2 week Blizzard history window.
          Shareable URLs are end-anchored (e.g. 25-november-2026).
        </p>
      )}
    </div>
  )
}

export default EconomyReportDateRangePicker
