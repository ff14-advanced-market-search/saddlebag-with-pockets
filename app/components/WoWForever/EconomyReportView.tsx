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
import WeeklyPriceQuantityChart from '~/components/Charts/WeeklyPriceQuantityChart'
import GoldPrice from '~/components/WoW/GoldPrice'
import type { ForeverEconomyReportItem } from '~/requests/WoWForever/EconomyReports'
import { useTypedSelector } from '~/redux/useTypedSelector'
import {
  WOW_FOREVER_RULESETS,
  type WoWForeverRegion,
  type WoWForeverRuleset
} from '~/utils/WoWForever'
import { usePageStyledPdfExport } from '~/utils/pdf/usePageStyledPdfExport'
import {
  buildForeverEconomyReportPath,
  ECONOMY_REPORT_HISTORY_DAYS,
  ECONOMY_REPORT_MIN_SALES_PER_DAY,
  formatForeverEconomyReportSummary,
  formatPercentChange,
  formatQuantity,
  formatSalesPerDay,
  getForeverAuctionHouseId,
  MIN_MOVER_DAILY_VOLUME_GOLD,
  MIN_MOVER_HISTORIC_PRICE_GOLD,
  parseForeverAuctionHouse,
  WOW_FOREVER_REPORT_FACTIONS,
  type ForeverEconomyReport,
  type WoWForeverMarketFaction
} from '~/utils/WoWForever/economyReports'

export interface ForeverEconomyReportLoaderData {
  region: WoWForeverRegion
  auctionHouseId: number
  auctionHouseLabel: string
  report?: ForeverEconomyReport
  totalItemsEvaluated?: number
  exception?: string
}

const REGIONS: Array<{ value: WoWForeverRegion; label: string }> = [
  { value: 'NA', label: 'NA Forever' },
  { value: 'EU', label: 'EU Forever' }
]

const pillClasses = (active: boolean) =>
  active
    ? 'bg-amber-600 text-white shadow-sm'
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

const itemDataHref = (
  itemID: number,
  region: WoWForeverRegion,
  auctionHouseId: number
) =>
  `/wow-forever/item-data/${itemID}?region=${region}&auctionHouseId=${auctionHouseId}`

const historyDaysLabel = (report?: ForeverEconomyReport) =>
  report?.historyDays || ECONOMY_REPORT_HISTORY_DAYS

const PriceMoverCard = ({
  title,
  subtitle,
  items,
  variant,
  region,
  auctionHouseId,
  emptyText,
  darkMode
}: {
  title: string
  subtitle: string
  items: Array<ForeverEconomyReportItem>
  variant: 'spiking' | 'crashing'
  region: WoWForeverRegion
  auctionHouseId: number
  emptyText: string
  darkMode: boolean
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
            <li key={item.itemID} className="px-4 py-3">
              <div className="flex flex-col gap-1.5 sm:flex-row sm:items-center sm:justify-between">
                <div className="min-w-0">
                  <div className="flex items-baseline gap-2">
                    <span className="text-xs font-bold text-gray-400 dark:text-gray-500 tabular-nums">
                      #{index + 1}
                    </span>
                    <Link
                      to={itemDataHref(item.itemID, region, auctionHouseId)}
                      className="truncate font-semibold text-blue-700 hover:underline dark:text-blue-400">
                      {item.itemName}
                    </Link>
                  </div>
                  <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-gray-600 dark:text-gray-300">
                    <span className="inline-flex items-baseline gap-1">
                      <GoldPrice amount={item.historicPrice} />
                      <span aria-hidden="true" className="text-gray-400">
                        →
                      </span>
                      <GoldPrice amount={item.minPrice} />
                    </span>
                    <span className="text-gray-400 dark:text-gray-600">•</span>
                    <span className="inline-flex items-baseline gap-1">
                      <GoldPrice amount={item.currentMarketValue} />
                      <span>/day</span>
                    </span>
                    <span className="text-gray-400 dark:text-gray-600">•</span>
                    <span>{formatSalesPerDay(item.salesPerDay)} sales/day</span>
                  </div>
                </div>

                <span
                  className={`inline-flex shrink-0 self-start rounded-full px-2.5 py-1 text-sm font-bold tabular-nums sm:self-center ${percentBadgeClasses(
                    item.percentChange
                  )}`}>
                  {formatPercentChange(item.percentChange)}
                </span>
              </div>

              {item.history.length > 0 ? (
                <HistoryChart item={item} darkMode={darkMode} />
              ) : null}
            </li>
          ))}
        </ol>
      )}
    </section>
  )
}

const HistoryChart = ({
  item,
  darkMode
}: {
  item: ForeverEconomyReportItem
  darkMode: boolean
}) => {
  const [mounted, setMounted] = useState(false)
  useEffect(() => {
    setMounted(true)
  }, [])

  if (!mounted || item.history.length === 0) {
    return null
  }

  return (
    <div className="mt-3 overflow-hidden rounded-lg border border-gray-100 dark:border-slate-800">
      <WeeklyPriceQuantityChart
        weeklyData={item.history}
        darkMode={darkMode}
        itemName={item.itemName}
        height={220}
      />
    </div>
  )
}

const QuantityMoverCard = ({
  title,
  subtitle,
  items,
  variant,
  region,
  auctionHouseId,
  emptyText,
  darkMode
}: {
  title: string
  subtitle: string
  items: Array<ForeverEconomyReportItem>
  variant: 'surplus' | 'shortage'
  region: WoWForeverRegion
  auctionHouseId: number
  emptyText: string
  darkMode: boolean
}) => {
  const isSurplus = variant === 'surplus'
  const Icon = isSurplus ? ArrowTrendingUpIcon : ArrowTrendingDownIcon
  const headerAccent = isSurplus
    ? 'border-sky-200 bg-sky-50/80 dark:border-sky-900/70 dark:bg-sky-950/40'
    : 'border-violet-200 bg-violet-50/80 dark:border-violet-900/70 dark:bg-violet-950/40'
  const iconAccent = isSurplus
    ? 'text-sky-600 dark:text-sky-400'
    : 'text-violet-600 dark:text-violet-400'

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
            <li key={item.itemID} className="px-4 py-3">
              <div className="flex flex-col gap-1.5 sm:flex-row sm:items-center sm:justify-between">
                <div className="min-w-0">
                  <div className="flex items-baseline gap-2">
                    <span className="text-xs font-bold text-gray-400 dark:text-gray-500 tabular-nums">
                      #{index + 1}
                    </span>
                    <Link
                      to={itemDataHref(item.itemID, region, auctionHouseId)}
                      className="truncate font-semibold text-blue-700 hover:underline dark:text-blue-400">
                      {item.itemName}
                    </Link>
                  </div>
                  <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-gray-600 dark:text-gray-300">
                    <span>
                      Qty {formatQuantity(item.avgQuantity)} →{' '}
                      {formatQuantity(item.regionalQuantity)}
                    </span>
                    <span className="text-gray-400 dark:text-gray-600">•</span>
                    <span className="inline-flex items-baseline gap-1">
                      <GoldPrice amount={item.minPrice} />
                      <span>now</span>
                    </span>
                    <span className="text-gray-400 dark:text-gray-600">•</span>
                    <span>{formatSalesPerDay(item.salesPerDay)} sales/day</span>
                  </div>
                </div>

                <span
                  className={`inline-flex shrink-0 self-start rounded-full px-2.5 py-1 text-sm font-bold tabular-nums sm:self-center ${percentBadgeClasses(
                    item.quantityPercentChange
                  )}`}>
                  {formatPercentChange(item.quantityPercentChange)}
                </span>
              </div>

              {item.history.length > 0 ? (
                <HistoryChart item={item} darkMode={darkMode} />
              ) : null}
            </li>
          ))}
        </ol>
      )}
    </section>
  )
}

const ReportHeaderActions = ({
  copyFeedback,
  hasReport,
  isExportingPdf,
  isLoading,
  marketshareHref,
  onCopyLink,
  onCopySummary,
  onDownloadPdf
}: {
  copyFeedback: 'link' | 'summary' | 'error' | null
  hasReport: boolean
  isExportingPdf: boolean
  isLoading: boolean
  marketshareHref: string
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
      {copyFeedback === 'link' ? 'Link Copied!' : 'Copy Link'}
    </button>
    {hasReport ? (
      <>
        <button
          type="button"
          onClick={onCopySummary}
          className="inline-flex items-center gap-1.5 rounded-md bg-amber-600 px-3 py-1.5 text-sm font-semibold text-white shadow-sm hover:bg-amber-700">
          {copyFeedback === 'summary' ? (
            <ClipboardDocumentCheckIcon
              className="h-4 w-4"
              aria-hidden="true"
            />
          ) : (
            <ClipboardDocumentIcon className="h-4 w-4" aria-hidden="true" />
          )}
          {copyFeedback === 'summary' ? 'Summary Copied!' : 'Copy Summary'}
        </button>
        <button
          type="button"
          onClick={onDownloadPdf}
          disabled={isExportingPdf || isLoading}
          aria-busy={isExportingPdf}
          className="inline-flex items-center gap-1.5 rounded-md border border-gray-300 bg-white px-3 py-1.5 text-sm font-medium text-gray-700 shadow-sm hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-60 dark:border-slate-600 dark:bg-slate-800 dark:text-gray-200 dark:hover:bg-slate-700">
          <ArrowDownTrayIcon className="h-4 w-4" aria-hidden="true" />
          {isExportingPdf ? 'Generating PDF...' : 'Download PDF'}
        </button>
      </>
    ) : null}
    <Link
      to={marketshareHref}
      className="inline-flex items-center gap-1.5 rounded-md border border-gray-300 bg-white px-3 py-1.5 text-sm font-medium text-gray-700 shadow-sm hover:bg-gray-50 dark:border-slate-600 dark:bg-slate-800 dark:text-gray-200 dark:hover:bg-slate-700">
      <ChartBarSquareIcon className="h-4 w-4" aria-hidden="true" />
      Full Marketshare
    </Link>
  </div>
)

const EconomyReportView = ({
  data
}: {
  data: ForeverEconomyReportLoaderData
}) => {
  const navigation = useNavigation()
  const isLoading = navigation.state === 'loading'
  const { darkmode } = useTypedSelector((state) => state.user)
  const [copyFeedback, setCopyFeedback] = useState<
    'link' | 'summary' | 'error' | null
  >(null)
  const { reportRef, isExportingPdf, pdfError, triggerPdfExport } =
    usePageStyledPdfExport({
      identityKey: `${data.region}:${data.auctionHouseId}`,
      report: data.report,
      isLoading
    })

  useEffect(() => {
    if (!copyFeedback) return
    const timer = setTimeout(() => setCopyFeedback(null), 2500)
    return () => clearTimeout(timer)
  }, [copyFeedback])

  const { ruleset, faction } = parseForeverAuctionHouse(data.auctionHouseId)
  const reportPath = buildForeverEconomyReportPath(
    data.region,
    data.auctionHouseId
  )
  const marketshareHref = `/wow-forever/marketshare?region=${data.region}&auctionHouseId=${data.auctionHouseId}&desiredSalesPerDay=${ECONOMY_REPORT_MIN_SALES_PER_DAY}`
  const days = historyDaysLabel(data.report)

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
    const summary = formatForeverEconomyReportSummary({
      region: data.region,
      auctionHouseId: data.auctionHouseId,
      report: data.report,
      shareUrl: getShareUrl()
    })
    void copyText(summary, 'summary')
  }

  const handleDownloadPdf = () => {
    const capturedRegion = data.region
    const capturedSourceUrl = getShareUrl()
    triggerPdfExport(async (element, shouldCancel) => {
      const { downloadForeverEconomyReportPdf } = await import(
        '~/utils/WoWForever/economyReportPdf.client'
      )
      if (shouldCancel()) {
        return
      }
      await downloadForeverEconomyReportPdf({
        element,
        region: capturedRegion,
        ruleset,
        faction,
        sourceUrl: capturedSourceUrl,
        shouldCancel
      })
    })
  }

  const buildHouseLink = (
    nextRegion: WoWForeverRegion,
    nextRuleset: WoWForeverRuleset,
    nextFaction: WoWForeverMarketFaction
  ) =>
    buildForeverEconomyReportPath(
      nextRegion,
      getForeverAuctionHouseId(nextRuleset, nextFaction)
    )

  return (
    <div ref={reportRef} className="mx-auto max-w-6xl space-y-6 pb-8">
      <header className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm dark:border-slate-700 dark:bg-slate-900">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
          <div>
            <h1 className="text-2xl font-extrabold tracking-tight text-gray-900 dark:text-white sm:text-3xl">
              WoW Forever Economy Reports
            </h1>
            <p className="mt-1 text-sm text-gray-600 dark:text-gray-300">
              Live house prices and regional quantity vs the last {days} days of
              Blizzard AH snapshots for{' '}
              <span className="font-semibold text-amber-700 dark:text-amber-400">
                {`${data.region} Forever — ${data.auctionHouseLabel}`}
              </span>{' '}
              {`(${ECONOMY_REPORT_MIN_SALES_PER_DAY}+ est. sales/day).`}
            </p>
          </div>

          <ReportHeaderActions
            copyFeedback={copyFeedback}
            hasReport={Boolean(data.report)}
            isExportingPdf={isExportingPdf}
            isLoading={isLoading}
            marketshareHref={marketshareHref}
            onCopyLink={handleCopyLink}
            onCopySummary={handleCopySummary}
            onDownloadPdf={handleDownloadPdf}
          />
        </div>

        {copyFeedback === 'error' ? (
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
          data-pdf-exclude="true"
          aria-label="Auction house selector"
          className="mt-4 flex flex-wrap items-center gap-x-6 gap-y-3 border-t border-gray-100 pt-4 dark:border-slate-800">
          <div className="flex items-center gap-1.5">
            <span className="text-xs font-semibold uppercase tracking-wide text-gray-500 dark:text-gray-400">
              Region
            </span>
            <div className="flex gap-1">
              {REGIONS.map((option) => (
                <Link
                  key={option.value}
                  to={buildHouseLink(option.value, ruleset, faction)}
                  className={`rounded-md px-2.5 py-1 text-xs font-semibold transition-colors ${pillClasses(
                    data.region === option.value
                  )}`}>
                  {option.label}
                </Link>
              ))}
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            <span className="text-xs font-semibold uppercase tracking-wide text-gray-500 dark:text-gray-400">
              Ruleset
            </span>
            <div className="flex flex-wrap gap-1">
              {WOW_FOREVER_RULESETS.map((option) => (
                <Link
                  key={option.value}
                  to={buildHouseLink(data.region, option.value, faction)}
                  className={`rounded-md px-2.5 py-1 text-xs font-semibold transition-colors ${pillClasses(
                    ruleset === option.value
                  )}`}>
                  {option.label}
                </Link>
              ))}
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            <span className="text-xs font-semibold uppercase tracking-wide text-gray-500 dark:text-gray-400">
              Faction
            </span>
            <div className="flex flex-wrap gap-1">
              {WOW_FOREVER_REPORT_FACTIONS.map((option) => (
                <Link
                  key={option.value}
                  to={buildHouseLink(data.region, ruleset, option.value)}
                  className={`rounded-md px-2.5 py-1 text-xs font-semibold transition-colors ${pillClasses(
                    faction === option.value
                  )}`}>
                  {option.label}
                </Link>
              ))}
            </div>
          </div>

          {isLoading ? (
            <span className="text-xs font-medium text-amber-600 dark:text-amber-400">
              Loading house data...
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
            <PriceMoverCard
              title="Top 5 Spiking"
              subtitle={`Active items (${ECONOMY_REPORT_MIN_SALES_PER_DAY}+ est. sales/day) rising the most vs ${days}-day Blizzard regional median price`}
              items={data.report.topSpiking}
              variant="spiking"
              region={data.region}
              auctionHouseId={data.auctionHouseId}
              emptyText={`No active items (${ECONOMY_REPORT_MIN_SALES_PER_DAY}+ est. sales/day) are spiking vs the last ${days} days of Blizzard prices on this auction house right now.`}
              darkMode={darkmode}
            />
            <PriceMoverCard
              title="Top 5 Crashing"
              subtitle={`Active items (${ECONOMY_REPORT_MIN_SALES_PER_DAY}+ est. sales/day) dropping the most vs ${days}-day Blizzard regional median price`}
              items={data.report.topCrashing}
              variant="crashing"
              region={data.region}
              auctionHouseId={data.auctionHouseId}
              emptyText={`No active items (${ECONOMY_REPORT_MIN_SALES_PER_DAY}+ est. sales/day) are crashing vs the last ${days} days of Blizzard prices on this auction house right now.`}
              darkMode={darkmode}
            />
          </div>

          <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-2">
            <QuantityMoverCard
              title="Top 5 Quantity Surplus"
              subtitle={`Regional supply rising fastest vs ${days}-day Blizzard average — surplus that may pressure prices down`}
              items={data.report.topQuantitySurplus}
              variant="surplus"
              region={data.region}
              auctionHouseId={data.auctionHouseId}
              emptyText={`No active items show a clear regional quantity surplus vs the last ${days} days right now.`}
              darkMode={darkmode}
            />
            <QuantityMoverCard
              title="Top 5 Quantity Shortage"
              subtitle={`Regional supply falling fastest vs ${days}-day Blizzard average — shortages that may lift prices soon`}
              items={data.report.topQuantityShortage}
              variant="shortage"
              region={data.region}
              auctionHouseId={data.auctionHouseId}
              emptyText={`No active items show a clear regional quantity shortage vs the last ${days} days right now.`}
              darkMode={darkmode}
            />
          </div>

          <section className="mt-6 overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm dark:border-slate-700 dark:bg-slate-900">
            <div className="border-b border-amber-200 bg-amber-50/70 px-4 py-3 dark:border-amber-900/60 dark:bg-amber-950/30">
              <h2 className="text-lg font-bold text-gray-900 dark:text-white">
                Top 10 Biggest Markets
              </h2>
              <p className="mt-0.5 text-xs text-gray-600 dark:text-gray-300">
                {`Highest estimated daily gold earned (Current Min Price × Est. Daily Sales) among items with ≥ ${ECONOMY_REPORT_MIN_SALES_PER_DAY} est. sales/day. Historic avg is the ${days}-day Blizzard regional median.`}
              </p>
            </div>

            {data.report.topMarkets.length === 0 ? (
              <p className="px-4 py-6 text-sm text-gray-500 dark:text-gray-400">
                No market data available for this auction house right now.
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
                        {`${days}d Blizzard Avg`}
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
                              to={itemDataHref(
                                item.itemID,
                                data.region,
                                data.auctionHouseId
                              )}
                              className="font-semibold text-blue-700 hover:underline dark:text-blue-400">
                              {item.itemName}
                            </Link>
                            <span className="rounded bg-gray-100 px-1.5 py-0.5 text-[11px] font-medium capitalize text-gray-600 dark:bg-slate-800 dark:text-gray-400">
                              {item.item_type === 'commodity'
                                ? 'Commodity'
                                : 'Item'}
                            </span>
                          </div>
                        </td>
                        <td className="whitespace-nowrap px-4 py-3 text-right">
                          <GoldPrice amount={item.currentMarketValue} />
                        </td>
                        <td className="whitespace-nowrap px-4 py-3 text-right">
                          <GoldPrice amount={item.minPrice} />
                        </td>
                        <td className="whitespace-nowrap px-4 py-3 text-right">
                          <GoldPrice amount={item.historicPrice} />
                        </td>
                        <td className="whitespace-nowrap px-4 py-3 text-right">
                          <span
                            className={`inline-flex rounded-full px-2 py-0.5 text-xs font-bold tabular-nums ${percentBadgeClasses(
                              item.percentChange
                            )}`}>
                            {formatPercentChange(item.percentChange)}
                          </span>
                        </td>
                        <td className="whitespace-nowrap px-4 py-3 text-right font-medium text-gray-700 dark:text-gray-200 tabular-nums">
                          {formatSalesPerDay(item.salesPerDay)}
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
              {`Computed from ${
                data.totalItemsEvaluated ?? data.report.totalItemsEvaluated
              } markets matching ≥ ${ECONOMY_REPORT_MIN_SALES_PER_DAY} est. sales/day on ${
                data.region
              } Forever (${
                data.auctionHouseLabel
              }). Price crashing/spiking compares this house’s live min price to the ${days}-day Blizzard regional median from itemQuantity history. Quantity surplus/shortage compares latest regional supply to the same ${days}-day Blizzard average. Activity filters still use regional TSM sale rates. Top movers also require ≥ ${Math.round(
                MIN_MOVER_HISTORIC_PRICE_GOLD * 100
              )}s historic price and ≥ ${MIN_MOVER_DAILY_VOLUME_GOLD}g daily gold volume. All prices keep full silver & copper precision.`}
            </p>
          </footer>
        </div>
      ) : null}
    </div>
  )
}

export default EconomyReportView
