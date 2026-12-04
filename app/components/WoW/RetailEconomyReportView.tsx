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

const REGIONS: Array<{ value: WoWServerRegion; label: string }> = [
  { value: 'NA', label: 'NA Region' },
  { value: 'EU', label: 'EU Region' }
]

const pillClasses = (active: boolean) =>
  active
    ? 'bg-blue-600 text-white shadow-sm'
    : 'bg-gray-100 text-gray-700 hover:bg-gray-200 dark:bg-slate-800 dark:text-gray-200 dark:hover:bg-slate-700'

const percentBadgeClasses = (percentChange: number) => {
  if (percentChange > 0) {
    return 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/70 dark:text-emerald-300'
  }
  if (percentChange < 0) {
    return 'bg-red-100 text-red-800 dark:bg-red-950/70 dark:text-red-300'
  }
  return 'bg-gray-100 text-gray-700 dark:bg-slate-700 dark:text-gray-200'
}

const RetailGoldPrice = ({ amount }: { amount: number }) => (
  <span className="font-semibold text-amber-600 dark:text-amber-400 tabular-nums">
    {formatRetailGold(amount)}
  </span>
)

const MoverCard = ({
  title,
  subtitle,
  items,
  variant,
  region,
  emptyText
}: {
  title: string
  subtitle: string
  items: Array<RetailEconomyReportItem>
  variant: 'spiking' | 'crashing'
  region: WoWServerRegion
  emptyText: string
}) => {
  const isSpiking = variant === 'spiking'
  const Icon = isSpiking ? ArrowTrendingUpIcon : ArrowTrendingDownIcon
  const headerAccent = isSpiking
    ? 'border-emerald-200 bg-emerald-50/80 dark:border-emerald-900/70 dark:bg-emerald-950/40'
    : 'border-red-200 bg-red-50/80 dark:border-red-900/70 dark:bg-red-950/40'
  const iconAccent = isSpiking
    ? 'text-emerald-600 dark:text-emerald-400'
    : 'text-red-600 dark:text-red-400'

  return (
    <section className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm dark:border-slate-700 dark:bg-slate-900">
      <div className={`border-b px-4 py-3 ${headerAccent}`}>
        <div className="flex items-center gap-2">
          <Icon
            className={`h-5 w-5 shrink-0 ${iconAccent}`}
            aria-hidden="true"
          />
          <h2 className="text-lg font-bold text-gray-900 dark:text-white">
            {title}
          </h2>
        </div>
        <p className="mt-0.5 text-xs text-gray-600 dark:text-gray-300">
          {subtitle}
        </p>
      </div>

      {items.length === 0 ? (
        <p className="px-4 py-6 text-sm text-gray-500 dark:text-gray-400">
          {emptyText}
        </p>
      ) : (
        <ol className="divide-y divide-gray-100 dark:divide-slate-800">
          {items.map((item, index) => (
            <li
              key={item.itemID}
              className="flex flex-col gap-1.5 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="min-w-0">
                <div className="flex items-baseline gap-2">
                  <span className="text-xs font-bold text-gray-400 dark:text-gray-500 tabular-nums">
                    #{index + 1}
                  </span>
                  <Link
                    to={buildRetailItemDataHref(item.itemID, region)}
                    className="truncate font-semibold text-blue-700 hover:underline dark:text-blue-400">
                    {item.itemName}
                  </Link>
                </div>
                <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-gray-600 dark:text-gray-300">
                  <span className="inline-flex items-baseline gap-1">
                    <RetailGoldPrice amount={item.historicPrice} />
                    <span aria-hidden="true" className="text-gray-400">
                      →
                    </span>
                    <RetailGoldPrice amount={item.minPrice} />
                  </span>
                  <span className="text-gray-400 dark:text-gray-600">•</span>
                  <span className="inline-flex items-baseline gap-1">
                    <RetailGoldPrice amount={item.currentMarketValue} />
                    <span>/day</span>
                  </span>
                  <span className="text-gray-400 dark:text-gray-600">•</span>
                  <span>
                    {formatRetailSalesPerDay(item.salesPerDay)} sales/day
                  </span>
                </div>
              </div>

              <span
                className={`inline-flex shrink-0 self-start rounded-full px-2.5 py-1 text-sm font-bold tabular-nums sm:self-center ${percentBadgeClasses(
                  item.percentChange
                )}`}>
                {formatRetailPercentChange(item.percentChange)}
              </span>
            </li>
          ))}
        </ol>
      )}
    </section>
  )
}

const RetailEconomyReportView = ({
  data
}: {
  data: RetailEconomyReportLoaderData
}) => {
  const navigation = useNavigation()
  const isLoading = navigation.state === 'loading'
  const [copyFeedback, setCopyFeedback] = useState<
    'link' | 'summary' | 'error' | null
  >(null)
  const [pdfState, setPdfState] = useState<
    'idle' | 'generating' | 'done' | 'error'
  >('idle')

  useEffect(() => {
    if (!copyFeedback) return
    const timer = setTimeout(() => setCopyFeedback(null), 2500)
    return () => clearTimeout(timer)
  }, [copyFeedback])

  useEffect(() => {
    if (pdfState !== 'done' && pdfState !== 'error') return
    const timer = setTimeout(() => setPdfState('idle'), 3000)
    return () => clearTimeout(timer)
  }, [pdfState])

  const regionLabel = getRetailRegionLabel(data.region)
  const reportPath = buildRetailEconomyReportPath(data.region)
  const marketshareHref = buildRetailMarketshareHref(data.region)

  const getShareUrl = () => {
    const origin =
      typeof window !== 'undefined'
        ? window.location.origin
        : 'https://saddlebagexchange.com'
    return `${origin}${reportPath}`
  }

  const copyText = async (text: string, type: 'link' | 'summary') => {
    if (
      typeof navigator === 'undefined' ||
      !navigator.clipboard ||
      typeof navigator.clipboard.writeText !== 'function'
    ) {
      setCopyFeedback('error')
      return
    }
    try {
      await navigator.clipboard.writeText(text)
      setCopyFeedback(type)
    } catch {
      setCopyFeedback('error')
    }
  }

  const handleCopyLink = () => {
    void copyText(getShareUrl(), 'link')
  }

  const handleCopySummary = () => {
    if (!data.report) return
    const summary = formatRetailEconomyReportSummary({
      region: data.region,
      report: data.report,
      shareUrl: getShareUrl()
    })
    void copyText(summary, 'summary')
  }

  const handleDownloadPdf = async () => {
    if (!data.report || pdfState === 'generating') return
    setPdfState('generating')
    try {
      const { downloadRetailEconomyReportPdf } = await import(
        '~/utils/WoW/economyReportPdf.client'
      )
      const darkMode =
        typeof document !== 'undefined' &&
        document.documentElement.classList.contains('dark')
      await downloadRetailEconomyReportPdf({
        region: data.region,
        report: data.report,
        totalItemsEvaluated: data.totalItemsEvaluated ?? 0,
        shareUrl: getShareUrl(),
        darkMode
      })
      setPdfState('done')
    } catch {
      setPdfState('error')
    }
  }

  return (
    <div className="mx-auto max-w-6xl space-y-6 pb-8">
      <header className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm dark:border-slate-700 dark:bg-slate-900">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
          <div>
            <h1 className="text-2xl font-extrabold tracking-tight text-gray-900 dark:text-white sm:text-3xl">
              WoW Retail Commodities Economy Reports
            </h1>
            <p className="mt-1 text-sm text-gray-600 dark:text-gray-300">
              Snapshot of the biggest gold markets and sharpest price moves for{' '}
              <span className="font-semibold text-blue-700 dark:text-blue-400">
                {`${regionLabel} Commodities`}
              </span>{' '}
              {`(${RETAIL_ECONOMY_REPORT_MIN_SALES_PER_DAY}+ est. sales/day).`}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleCopyLink}
              className="inline-flex items-center gap-1.5 rounded-md border border-gray-300 bg-white px-3 py-1.5 text-sm font-medium text-gray-700 shadow-sm hover:bg-gray-50 dark:border-slate-600 dark:bg-slate-800 dark:text-gray-200 dark:hover:bg-slate-700">
              <LinkIcon className="h-4 w-4" aria-hidden="true" />
              {copyFeedback === 'link' ? 'Link Copied!' : 'Copy Link'}
            </button>
            {data.report ? (
              <>
                <button
                  type="button"
                  onClick={handleCopySummary}
                  className="inline-flex items-center gap-1.5 rounded-md bg-blue-600 px-3 py-1.5 text-sm font-semibold text-white shadow-sm hover:bg-blue-700">
                  {copyFeedback === 'summary' ? (
                    <ClipboardDocumentCheckIcon
                      className="h-4 w-4"
                      aria-hidden="true"
                    />
                  ) : (
                    <ClipboardDocumentIcon
                      className="h-4 w-4"
                      aria-hidden="true"
                    />
                  )}
                  {copyFeedback === 'summary'
                    ? 'Summary Copied!'
                    : 'Copy Summary'}
                </button>
                <button
                  type="button"
                  onClick={() => void handleDownloadPdf()}
                  disabled={pdfState === 'generating'}
                  className="inline-flex items-center gap-1.5 rounded-md border border-blue-600 bg-white px-3 py-1.5 text-sm font-semibold text-blue-700 shadow-sm hover:bg-blue-50 disabled:cursor-not-allowed disabled:opacity-60 dark:border-blue-500 dark:bg-slate-800 dark:text-blue-300 dark:hover:bg-slate-700">
                  <ArrowDownTrayIcon className="h-4 w-4" aria-hidden="true" />
                  {pdfState === 'generating'
                    ? 'Generating PDF...'
                    : pdfState === 'done'
                    ? 'PDF Downloaded!'
                    : 'Download PDF'}
                </button>
              </>
            ) : null}
            <Link
              to={marketshareHref}
              className="inline-flex items-center gap-1.5 rounded-md border border-gray-300 bg-white px-3 py-1.5 text-sm font-medium text-gray-700 shadow-sm hover:bg-gray-50 dark:border-slate-600 dark:bg-slate-800 dark:text-gray-200 dark:hover:bg-slate-700">
              <ChartBarSquareIcon className="h-4 w-4" aria-hidden="true" />
              Full Retail Marketshare
            </Link>
          </div>
        </div>

        {copyFeedback === 'error' ? (
          <p className="mt-2 text-xs text-red-600 dark:text-red-400">
            Could not access clipboard in this browser context.
          </p>
        ) : null}

        {pdfState === 'error' ? (
          <p className="mt-2 text-xs text-red-600 dark:text-red-400">
            Could not generate the PDF report in this browser context.
          </p>
        ) : null}

        <nav
          aria-label="Region selector"
          className="mt-4 flex flex-wrap items-center gap-x-6 gap-y-3 border-t border-gray-100 pt-4 dark:border-slate-800">
          <div className="flex items-center gap-1.5">
            <span className="text-xs font-semibold uppercase tracking-wide text-gray-500 dark:text-gray-400">
              Region
            </span>
            <div className="flex gap-1">
              {REGIONS.map((option) => (
                <Link
                  key={option.value}
                  to={buildRetailEconomyReportPath(option.value)}
                  className={`rounded-md px-2.5 py-1 text-xs font-semibold transition-colors ${pillClasses(
                    data.region === option.value
                  )}`}>
                  {option.label}
                </Link>
              ))}
            </div>
          </div>

          <span className="text-xs text-gray-500 dark:text-gray-400">
            Region-wide retail commodities (shared across all realms)
          </span>

          {isLoading ? (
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
        <div className={isLoading ? 'opacity-60 transition-opacity' : ''}>
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <MoverCard
              title="Top 5 Spiking"
              subtitle={`Active commodities (${RETAIL_ECONOMY_REPORT_MIN_SALES_PER_DAY}+ est. sales/day) rising the most vs regional historic average price`}
              items={data.report.topSpiking}
              variant="spiking"
              region={data.region}
              emptyText={`No active commodities (${RETAIL_ECONOMY_REPORT_MIN_SALES_PER_DAY}+ est. sales/day) are spiking in price in this region right now.`}
            />
            <MoverCard
              title="Top 5 Crashing"
              subtitle={`Active commodities (${RETAIL_ECONOMY_REPORT_MIN_SALES_PER_DAY}+ est. sales/day) dropping the most vs regional historic average price`}
              items={data.report.topCrashing}
              variant="crashing"
              region={data.region}
              emptyText={`No active commodities (${RETAIL_ECONOMY_REPORT_MIN_SALES_PER_DAY}+ est. sales/day) are crashing in price in this region right now.`}
            />
          </div>

          <section className="mt-6 overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm dark:border-slate-700 dark:bg-slate-900">
            <div className="border-b border-blue-200 bg-blue-50/70 px-4 py-3 dark:border-blue-900/60 dark:bg-blue-950/30">
              <h2 className="text-lg font-bold text-gray-900 dark:text-white">
                Top 10 Biggest Markets
              </h2>
              <p className="mt-0.5 text-xs text-gray-600 dark:text-gray-300">
                {`Highest estimated daily gold earned (Current Min Price × Est. Daily Sales) among retail commodities with ≥ ${RETAIL_ECONOMY_REPORT_MIN_SALES_PER_DAY} est. sales/day, with price movement vs historic average.`}
              </p>
            </div>

            {data.report.topMarkets.length === 0 ? (
              <p className="px-4 py-6 text-sm text-gray-500 dark:text-gray-400">
                No commodity market data available for this region right now.
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-gray-200 text-sm dark:divide-slate-800">
                  <thead className="bg-gray-50 text-xs uppercase tracking-wide text-gray-500 dark:bg-slate-800/70 dark:text-gray-400">
                    <tr>
                      <th scope="col" className="px-4 py-2.5 text-left">
                        #
                      </th>
                      <th scope="col" className="px-4 py-2.5 text-left">
                        Item
                      </th>
                      <th scope="col" className="px-4 py-2.5 text-right">
                        Daily Gold Earned
                      </th>
                      <th scope="col" className="px-4 py-2.5 text-right">
                        Current Price
                      </th>
                      <th scope="col" className="px-4 py-2.5 text-right">
                        Historic Avg
                      </th>
                      <th scope="col" className="px-4 py-2.5 text-right">
                        % Change
                      </th>
                      <th scope="col" className="px-4 py-2.5 text-right">
                        Est. Sales/Day
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100 dark:divide-slate-800">
                    {data.report.topMarkets.map((item, index) => (
                      <tr
                        key={item.itemID}
                        className="hover:bg-gray-50 dark:hover:bg-slate-800/40">
                        <td className="whitespace-nowrap px-4 py-3 font-semibold text-gray-400 dark:text-gray-500 tabular-nums">
                          {index + 1}
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex flex-wrap items-center gap-2">
                            <Link
                              to={buildRetailItemDataHref(
                                item.itemID,
                                data.region
                              )}
                              className="font-semibold text-blue-700 hover:underline dark:text-blue-400">
                              {item.itemName}
                            </Link>
                            <span className="rounded bg-gray-100 px-1.5 py-0.5 text-[11px] font-medium text-gray-600 dark:bg-slate-800 dark:text-gray-400">
                              Commodity
                            </span>
                          </div>
                        </td>
                        <td className="whitespace-nowrap px-4 py-3 text-right">
                          <RetailGoldPrice amount={item.currentMarketValue} />
                        </td>
                        <td className="whitespace-nowrap px-4 py-3 text-right">
                          <RetailGoldPrice amount={item.minPrice} />
                        </td>
                        <td className="whitespace-nowrap px-4 py-3 text-right">
                          <RetailGoldPrice amount={item.historicPrice} />
                        </td>
                        <td className="whitespace-nowrap px-4 py-3 text-right">
                          <span
                            className={`inline-flex rounded-full px-2 py-0.5 text-xs font-bold tabular-nums ${percentBadgeClasses(
                              item.percentChange
                            )}`}>
                            {formatRetailPercentChange(item.percentChange)}
                          </span>
                        </td>
                        <td className="whitespace-nowrap px-4 py-3 text-right font-medium text-gray-700 dark:text-gray-200 tabular-nums">
                          {formatRetailSalesPerDay(item.salesPerDay)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>

          <footer className="mt-4 rounded-lg bg-gray-50 px-4 py-3 text-xs text-gray-600 dark:bg-slate-900/70 dark:text-gray-400">
            <p>
              {`Computed from the top ${
                data.totalItemsEvaluated ?? 0
              } region-wide retail commodities matching ≥ ${RETAIL_ECONOMY_REPORT_MIN_SALES_PER_DAY} est. sales/day on ${regionLabel}. Top 5 Crashing & Spiking also require ≥ ${formatRetailGold(
                MIN_RETAIL_MOVER_HISTORIC_PRICE_GOLD
              )} historic price and ≥ ${formatRetailGold(
                MIN_RETAIL_MOVER_DAILY_VOLUME_GOLD
              )} daily gold volume.`}
            </p>
          </footer>
        </div>
      ) : null}
    </div>
  )
}

export default RetailEconomyReportView
