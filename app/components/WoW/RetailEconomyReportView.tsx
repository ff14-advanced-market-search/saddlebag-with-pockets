import { useEffect, useState } from 'react'
import { Link, useNavigation } from '@remix-run/react'
import {
  ArrowDownTrayIcon,
  ArrowTrendingDownIcon,
  ArrowTrendingUpIcon,
  ChartBarSquareIcon,
  ClipboardDocumentCheckIcon,
  ClipboardDocumentIcon,
  LinkIcon
} from '@heroicons/react/24/outline'
import type { WoWServerRegion } from '~/requests/WoW/types'
import { usePageStyledPdfExport } from '~/utils/pdf/usePageStyledPdfExport'
import {
  buildRetailEconomyReportPath,
  buildRetailItemDataHref,
  buildRetailMarketshareHref,
  formatRetailEconomyReportSummary,
  formatRetailGold,
  formatRetailPercentChange,
  formatRetailSalesPerDay,
  getRetailRegionLabel,
  MIN_RETAIL_MOVER_DAILY_VOLUME_GOLD,
  MIN_RETAIL_MOVER_HISTORIC_PRICE_GOLD,
  RETAIL_ECONOMY_REPORT_MIN_SALES_PER_DAY,
  type RetailEconomyReport,
  type RetailEconomyReportItem
} from '~/utils/WoW/economyReports'

export interface RetailEconomyReportLoaderData {
  region: WoWServerRegion
  report?: RetailEconomyReport
  totalItemsEvaluated?: number
  exception?: string
}

type CopyFeedback = 'link' | 'summary' | 'error' | null

const REGION_OPTIONS: ReadonlyArray<{
  code: WoWServerRegion
  title: string
}> = [
  { code: 'NA', title: 'NA Region' },
  { code: 'EU', title: 'EU Region' }
]

const TABLE_COLUMNS: ReadonlyArray<{ label: string; align: 'left' | 'right' }> =
  [
    { label: '#', align: 'left' },
    { label: 'Item', align: 'left' },
    { label: 'Daily Gold Earned', align: 'right' },
    { label: 'Current Price', align: 'right' },
    { label: 'Historic Avg', align: 'right' },
    { label: '% Change', align: 'right' },
    { label: 'Est. Sales/Day', align: 'right' }
  ]

const getChangeToneClass = (delta: number): string => {
  if (delta > 0) {
    return 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/70 dark:text-emerald-300'
  }
  if (delta < 0) {
    return 'bg-red-100 text-red-800 dark:bg-red-950/70 dark:text-red-300'
  }
  return 'bg-gray-100 text-gray-700 dark:bg-slate-700 dark:text-gray-200'
}

const GoldAmount = ({ value }: { value: number }) => (
  <span className="font-semibold text-amber-600 dark:text-amber-400 tabular-nums">
    {formatRetailGold(value)}
  </span>
)

const ChangePill = ({
  percentChange,
  size
}: {
  percentChange: number
  size: 'sm' | 'md'
}) => {
  const sizing =
    size === 'md'
      ? 'shrink-0 self-start px-2.5 py-1 text-sm sm:self-center'
      : 'px-2 py-0.5 text-xs'
  return (
    <span
      className={`inline-flex rounded-full font-bold tabular-nums ${sizing} ${getChangeToneClass(
        percentChange
      )}`}>
      {formatRetailPercentChange(percentChange)}
    </span>
  )
}

const MoverListCard = ({
  heading,
  description,
  entries,
  direction,
  region,
  emptyNotice
}: {
  heading: string
  description: string
  entries: ReadonlyArray<RetailEconomyReportItem>
  direction: 'up' | 'down'
  region: WoWServerRegion
  emptyNotice: string
}) => {
  const upward = direction === 'up'
  const TrendIcon = upward ? ArrowTrendingUpIcon : ArrowTrendingDownIcon
  const headerTone = upward
    ? 'border-emerald-200 bg-emerald-50/80 dark:border-emerald-900/70 dark:bg-emerald-950/40'
    : 'border-red-200 bg-red-50/80 dark:border-red-900/70 dark:bg-red-950/40'
  const iconTone = upward
    ? 'text-emerald-600 dark:text-emerald-400'
    : 'text-red-600 dark:text-red-400'

  return (
    <section className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm dark:border-slate-700 dark:bg-slate-900">
      <div className={`border-b px-4 py-3 ${headerTone}`}>
        <div className="flex items-center gap-2">
          <TrendIcon
            className={`h-5 w-5 shrink-0 ${iconTone}`}
            aria-hidden="true"
          />
          <h2 className="text-lg font-bold text-gray-900 dark:text-white">
            {heading}
          </h2>
        </div>
        <p className="mt-0.5 text-xs text-gray-600 dark:text-gray-300">
          {description}
        </p>
      </div>

      {entries.length === 0 ? (
        <p className="px-4 py-6 text-sm text-gray-500 dark:text-gray-400">
          {emptyNotice}
        </p>
      ) : (
        <ol className="divide-y divide-gray-100 dark:divide-slate-800">
          {entries.map((entry, idx) => (
            <li
              key={entry.itemID}
              className="flex flex-col gap-1.5 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="min-w-0">
                <div className="flex items-baseline gap-2">
                  <span className="text-xs font-bold text-gray-400 dark:text-gray-500 tabular-nums">
                    {`#${idx + 1}`}
                  </span>
                  <Link
                    to={buildRetailItemDataHref(entry.itemID, region)}
                    className="truncate font-semibold text-blue-700 hover:underline dark:text-blue-400">
                    {entry.itemName}
                  </Link>
                </div>
                <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-gray-600 dark:text-gray-300">
                  <span className="inline-flex items-baseline gap-1">
                    <GoldAmount value={entry.historicPrice} />
                    <span aria-hidden="true" className="text-gray-400">
                      →
                    </span>
                    <GoldAmount value={entry.minPrice} />
                  </span>
                  <span className="text-gray-400 dark:text-gray-600">•</span>
                  <span className="inline-flex items-baseline gap-1">
                    <GoldAmount value={entry.currentMarketValue} />
                    <span>/day</span>
                  </span>
                  <span className="text-gray-400 dark:text-gray-600">•</span>
                  <span>{`${formatRetailSalesPerDay(
                    entry.salesPerDay
                  )} sales/day`}</span>
                </div>
              </div>
              <ChangePill percentChange={entry.percentChange} size="md" />
            </li>
          ))}
        </ol>
      )}
    </section>
  )
}

const BiggestMarketsTable = ({
  markets,
  region
}: {
  markets: ReadonlyArray<RetailEconomyReportItem>
  region: WoWServerRegion
}) => (
  <section className="mt-6 overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm dark:border-slate-700 dark:bg-slate-900">
    <div className="border-b border-blue-200 bg-blue-50/70 px-4 py-3 dark:border-blue-900/60 dark:bg-blue-950/30">
      <h2 className="text-lg font-bold text-gray-900 dark:text-white">
        Top 10 Biggest Markets
      </h2>
      <p className="mt-0.5 text-xs text-gray-600 dark:text-gray-300">
        {`Highest estimated daily gold earned (Current Min Price × Est. Daily Sales) among retail commodities with ≥ ${RETAIL_ECONOMY_REPORT_MIN_SALES_PER_DAY} est. sales/day, with price movement vs historic average.`}
      </p>
    </div>

    {markets.length === 0 ? (
      <p className="px-4 py-6 text-sm text-gray-500 dark:text-gray-400">
        No commodity market data available for this region right now.
      </p>
    ) : (
      <div className="overflow-x-auto">
        <table className="min-w-full divide-y divide-gray-200 text-sm dark:divide-slate-800">
          <thead className="bg-gray-50 text-xs uppercase tracking-wide text-gray-500 dark:bg-slate-800/70 dark:text-gray-400">
            <tr>
              {TABLE_COLUMNS.map((col) => (
                <th
                  key={col.label}
                  scope="col"
                  className={`px-4 py-2.5 ${
                    col.align === 'right' ? 'text-right' : 'text-left'
                  }`}>
                  {col.label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100 dark:divide-slate-800">
            {markets.map((entry, idx) => (
              <tr
                key={entry.itemID}
                className="hover:bg-gray-50 dark:hover:bg-slate-800/40">
                <td className="whitespace-nowrap px-4 py-3 font-semibold text-gray-400 dark:text-gray-500 tabular-nums">
                  {idx + 1}
                </td>
                <td className="px-4 py-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <Link
                      to={buildRetailItemDataHref(entry.itemID, region)}
                      className="font-semibold text-blue-700 hover:underline dark:text-blue-400">
                      {entry.itemName}
                    </Link>
                    <span className="rounded bg-gray-100 px-1.5 py-0.5 text-[11px] font-medium text-gray-600 dark:bg-slate-800 dark:text-gray-400">
                      Commodity
                    </span>
                  </div>
                </td>
                <td className="whitespace-nowrap px-4 py-3 text-right">
                  <GoldAmount value={entry.currentMarketValue} />
                </td>
                <td className="whitespace-nowrap px-4 py-3 text-right">
                  <GoldAmount value={entry.minPrice} />
                </td>
                <td className="whitespace-nowrap px-4 py-3 text-right">
                  <GoldAmount value={entry.historicPrice} />
                </td>
                <td className="whitespace-nowrap px-4 py-3 text-right">
                  <ChangePill percentChange={entry.percentChange} size="sm" />
                </td>
                <td className="whitespace-nowrap px-4 py-3 text-right font-medium text-gray-700 dark:text-gray-200 tabular-nums">
                  {formatRetailSalesPerDay(entry.salesPerDay)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    )}
  </section>
)

const RetailReportHeaderActions = ({
  clipboardState,
  hasReport,
  isExportingPdf,
  pendingLoad,
  fullMarketshareUrl,
  onCopyLink,
  onCopySummary,
  onDownloadPdf
}: {
  clipboardState: CopyFeedback
  hasReport: boolean
  isExportingPdf: boolean
  pendingLoad: boolean
  fullMarketshareUrl: string
  onCopyLink: () => void
  onCopySummary: () => void
  onDownloadPdf: () => void
}) => (
  <div data-pdf-exclude="true" className="flex flex-wrap items-center gap-2">
    <button
      type="button"
      onClick={onCopyLink}
      className="inline-flex items-center gap-1.5 rounded-md border border-gray-300 bg-white px-3 py-1.5 text-sm font-medium text-gray-700 shadow-sm hover:bg-gray-50 dark:border-slate-600 dark:bg-slate-800 dark:text-gray-200 dark:hover:bg-slate-700">
      <LinkIcon className="h-4 w-4" aria-hidden="true" />
      {clipboardState === 'link' ? 'Link Copied!' : 'Copy Link'}
    </button>
    {hasReport ? (
      <>
        <button
          type="button"
          onClick={onCopySummary}
          className="inline-flex items-center gap-1.5 rounded-md bg-blue-600 px-3 py-1.5 text-sm font-semibold text-white shadow-sm hover:bg-blue-700">
          {clipboardState === 'summary' ? (
            <ClipboardDocumentCheckIcon
              className="h-4 w-4"
              aria-hidden="true"
            />
          ) : (
            <ClipboardDocumentIcon className="h-4 w-4" aria-hidden="true" />
          )}
          {clipboardState === 'summary' ? 'Summary Copied!' : 'Copy Summary'}
        </button>
        <button
          type="button"
          onClick={onDownloadPdf}
          disabled={isExportingPdf || pendingLoad}
          aria-busy={isExportingPdf}
          className="inline-flex items-center gap-1.5 rounded-md border border-blue-600 bg-white px-3 py-1.5 text-sm font-semibold text-blue-700 shadow-sm hover:bg-blue-50 disabled:cursor-not-allowed disabled:opacity-60 dark:border-blue-500 dark:bg-slate-800 dark:text-blue-300 dark:hover:bg-slate-700">
          <ArrowDownTrayIcon className="h-4 w-4" aria-hidden="true" />
          {isExportingPdf ? 'Generating PDF...' : 'Download PDF'}
        </button>
      </>
    ) : null}
    <Link
      to={fullMarketshareUrl}
      className="inline-flex items-center gap-1.5 rounded-md border border-gray-300 bg-white px-3 py-1.5 text-sm font-medium text-gray-700 shadow-sm hover:bg-gray-50 dark:border-slate-600 dark:bg-slate-800 dark:text-gray-200 dark:hover:bg-slate-700">
      <ChartBarSquareIcon className="h-4 w-4" aria-hidden="true" />
      Full Retail Marketshare
    </Link>
  </div>
)

const RetailEconomyReportView = ({
  data
}: {
  data: RetailEconomyReportLoaderData
}) => {
  const { state: navState } = useNavigation()
  const pendingLoad = navState === 'loading'
  const [clipboardState, setClipboardState] = useState<CopyFeedback>(null)
  const { reportRef, isExportingPdf, pdfError, triggerPdfExport } =
    usePageStyledPdfExport({
      identityKey: data.region,
      report: data.report,
      isLoading: pendingLoad
    })

  useEffect(() => {
    if (!clipboardState) return
    const handle = setTimeout(() => setClipboardState(null), 2500)
    return () => clearTimeout(handle)
  }, [clipboardState])

  const regionTitle = getRetailRegionLabel(data.region)
  const canonicalPath = buildRetailEconomyReportPath(data.region)
  const fullMarketshareUrl = buildRetailMarketshareHref(data.region)

  const resolveShareUrl = () => {
    const base =
      typeof window !== 'undefined'
        ? window.location.origin
        : 'https://saddlebagexchange.com'
    return `${base}${canonicalPath}`
  }

  const writeToClipboard = async (
    payload: string,
    mode: 'link' | 'summary'
  ) => {
    const clipboardApi =
      typeof navigator !== 'undefined' ? navigator.clipboard : undefined
    if (!clipboardApi || typeof clipboardApi.writeText !== 'function') {
      setClipboardState('error')
      return
    }
    try {
      await clipboardApi.writeText(payload)
      setClipboardState(mode)
    } catch {
      setClipboardState('error')
    }
  }

  const onCopySummary = () => {
    if (!data.report) return
    const summaryText = formatRetailEconomyReportSummary({
      region: data.region,
      report: data.report,
      shareUrl: resolveShareUrl()
    })
    void writeToClipboard(summaryText, 'summary')
  }

  const onExportPdf = () => {
    const capturedRegion = data.region
    const capturedSourceUrl = resolveShareUrl()
    triggerPdfExport(async (element, shouldCancel) => {
      const { downloadRetailEconomyReportPdf } = await import(
        '~/utils/WoW/economyReportPdf.client'
      )
      if (shouldCancel()) {
        return
      }
      await downloadRetailEconomyReportPdf({
        element,
        region: capturedRegion,
        sourceUrl: capturedSourceUrl,
        shouldCancel
      })
    })
  }

  return (
    <div ref={reportRef} className="mx-auto max-w-6xl space-y-6 pb-8">
      <header className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm dark:border-slate-700 dark:bg-slate-900">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
          <div>
            <h1 className="text-2xl font-extrabold tracking-tight text-gray-900 dark:text-white sm:text-3xl">
              WoW Retail Commodities Economy Reports
            </h1>
            <p className="mt-1 text-sm text-gray-600 dark:text-gray-300">
              Snapshot of the biggest gold markets and sharpest price moves for{' '}
              <span className="font-semibold text-blue-700 dark:text-blue-400">
                {`${regionTitle} Commodities`}
              </span>{' '}
              {`(${RETAIL_ECONOMY_REPORT_MIN_SALES_PER_DAY}+ est. sales/day).`}
            </p>
          </div>

          <RetailReportHeaderActions
            clipboardState={clipboardState}
            hasReport={Boolean(data.report)}
            isExportingPdf={isExportingPdf}
            pendingLoad={pendingLoad}
            fullMarketshareUrl={fullMarketshareUrl}
            onCopyLink={() => void writeToClipboard(resolveShareUrl(), 'link')}
            onCopySummary={onCopySummary}
            onDownloadPdf={onExportPdf}
          />
        </div>

        {clipboardState === 'error' ? (
          <p
            data-pdf-exclude="true"
            className="mt-2 text-xs text-red-600 dark:text-red-400">
            Could not access clipboard in this browser context.
          </p>
        ) : null}

        {pdfError ? (
          <p
            role="alert"
            data-pdf-exclude="true"
            className="mt-2 text-xs text-red-600 dark:text-red-400">
            {pdfError}
          </p>
        ) : null}

        <nav
          aria-label="Region selector"
          data-pdf-exclude="true"
          className="mt-4 flex flex-wrap items-center gap-x-6 gap-y-3 border-t border-gray-100 pt-4 dark:border-slate-800">
          <div className="flex items-center gap-1.5">
            <span className="text-xs font-semibold uppercase tracking-wide text-gray-500 dark:text-gray-400">
              Region
            </span>
            <div className="flex gap-1">
              {REGION_OPTIONS.map(({ code, title }) => {
                const selected = data.region === code
                const stateClasses = selected
                  ? 'bg-blue-600 text-white shadow-sm'
                  : 'bg-gray-100 text-gray-700 hover:bg-gray-200 dark:bg-slate-800 dark:text-gray-200 dark:hover:bg-slate-700'
                return (
                  <Link
                    key={code}
                    to={buildRetailEconomyReportPath(code)}
                    className={`rounded-md px-2.5 py-1 text-xs font-semibold transition-colors ${stateClasses}`}>
                    {title}
                  </Link>
                )
              })}
            </div>
          </div>

          <span className="text-xs text-gray-500 dark:text-gray-400">
            Region-wide retail commodities (shared across all realms)
          </span>

          {pendingLoad ? (
            <span className="text-xs font-medium text-blue-600 dark:text-blue-400">
              Loading commodity data...
            </span>
          ) : null}
        </nav>
      </header>

      {data.exception ? (
        <div
          role="alert"
          className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800 dark:border-red-900/70 dark:bg-red-950/50 dark:text-red-200">
          <p className="font-semibold">Unable to load economy report</p>
          <p className="mt-1">{data.exception}</p>
        </div>
      ) : null}

      {data.report ? (
        <div className={pendingLoad ? 'opacity-60 transition-opacity' : ''}>
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <MoverListCard
              heading="Top 5 Spiking"
              description={`Active commodities (${RETAIL_ECONOMY_REPORT_MIN_SALES_PER_DAY}+ est. sales/day) rising the most vs regional historic average price`}
              entries={data.report.topSpiking}
              direction="up"
              region={data.region}
              emptyNotice={`No active commodities (${RETAIL_ECONOMY_REPORT_MIN_SALES_PER_DAY}+ est. sales/day) are spiking in price in this region right now.`}
            />
            <MoverListCard
              heading="Top 5 Crashing"
              description={`Active commodities (${RETAIL_ECONOMY_REPORT_MIN_SALES_PER_DAY}+ est. sales/day) dropping the most vs regional historic average price`}
              entries={data.report.topCrashing}
              direction="down"
              region={data.region}
              emptyNotice={`No active commodities (${RETAIL_ECONOMY_REPORT_MIN_SALES_PER_DAY}+ est. sales/day) are crashing in price in this region right now.`}
            />
          </div>

          <BiggestMarketsTable
            markets={data.report.topMarkets}
            region={data.region}
          />

          <footer className="mt-6 rounded-lg border border-gray-200 bg-gray-50 px-4 py-3 text-xs text-gray-600 dark:border-slate-800 dark:bg-slate-900/60 dark:text-gray-400">
            {`Computed from the top ${
              data.totalItemsEvaluated ?? 0
            } region-wide retail commodities matching ≥ ${RETAIL_ECONOMY_REPORT_MIN_SALES_PER_DAY} est. sales/day on ${regionTitle}. Top 5 Crashing & Spiking also require ≥ ${formatRetailGold(
              MIN_RETAIL_MOVER_HISTORIC_PRICE_GOLD
            )} historic price and ≥ ${formatRetailGold(
              MIN_RETAIL_MOVER_DAILY_VOLUME_GOLD
            )} daily gold volume to filter out low-value noise.`}
          </footer>
        </div>
      ) : null}
    </div>
  )
}

export default RetailEconomyReportView
