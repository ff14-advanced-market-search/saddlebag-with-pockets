import type { LoaderFunction, MetaFunction } from '@remix-run/cloudflare'
import { json } from '@remix-run/cloudflare'
import { useLoaderData } from '@remix-run/react'
import { PageWrapper } from '~/components/Common'
import EconomyReportView, {
  type ForeverEconomyReportLoaderData
} from '~/components/WoWForever/EconomyReportView'
import WoWForeverEconomyReports from '~/requests/WoWForever/EconomyReports'
import { getUserSessionData } from '~/sessions.server'
import { parseDateRangeSlug } from '~/utils/economyReportDateRange'
import {
  foreverAuctionHouseLabel,
  getHomeForeverAuctionHouseId,
  isEnabledForeverAuctionHouseId
} from '~/utils/WoWForever'
import {
  ECONOMY_REPORT_MIN_SALES_PER_DAY,
  ECONOMY_REPORTS_PATH,
  normalizeForeverRegion
} from '~/utils/WoWForever/economyReports'

export const meta: MetaFunction = () => {
  return [
    { charset: 'utf-8' },
    { title: 'Saddlebag Exchange: WoW Forever Economy Reports' },
    { name: 'viewport', content: 'width=device-width,initial-scale=1' },
    {
      name: 'description',
      content:
        'WoW Forever Economy Reports comparing live auction house prices and regional quantity against the last 2 weeks of Blizzard AH snapshots — Top 10 markets, Top 5 price spikes/crashes, and Top 5 quantity surplus/shortage charts.'
    },
    {
      tagName: 'link',
      rel: 'canonical',
      href: `https://saddlebagexchange.com${ECONOMY_REPORTS_PATH}`
    }
  ]
}

export const loader: LoaderFunction = async ({ request, params }) => {
  const session = await getUserSessionData(request)
  const {
    region: sessionRegion,
    faction,
    ruleset
  } = session.getWoWForeverSessionData()
  const defaultHouseId = getHomeForeverAuctionHouseId(faction, ruleset)

  const searchParams = new URL(request.url).searchParams
  const region =
    normalizeForeverRegion(searchParams.get('region')) ?? sessionRegion

  const rawHouseId = searchParams.get('auctionHouseId')
  const parsedHouseId =
    rawHouseId != null && rawHouseId.trim() !== ''
      ? Number.parseInt(rawHouseId, 10)
      : Number.NaN
  const auctionHouseId =
    !Number.isNaN(parsedHouseId) &&
    isEnabledForeverAuctionHouseId(parsedHouseId)
      ? parsedHouseId
      : defaultHouseId

  const auctionHouseLabel = foreverAuctionHouseLabel(auctionHouseId)
  const dateRangeSlugParam =
    typeof params.dateRange === 'string' ? params.dateRange : null
  const parsedRange = parseDateRangeSlug(dateRangeSlugParam)

  if (dateRangeSlugParam && !parsedRange) {
    return json<ForeverEconomyReportLoaderData>({
      region,
      auctionHouseId,
      auctionHouseLabel,
      mode: 'historical',
      dateRangeSlug: dateRangeSlugParam,
      exception:
        'Invalid historical date range. Use a classicwowforever-style slug covering 2–31 UTC days, e.g. 18-25-november-2026.'
    })
  }

  try {
    const result = await WoWForeverEconomyReports({
      auctionHouseId,
      region,
      desiredSalesPerDay: ECONOMY_REPORT_MIN_SALES_PER_DAY,
      itemQuality: 1,
      requiredLevel: -1,
      itemClass: -1,
      itemSubClass: -1,
      iLvl: -1,
      startDate: parsedRange?.startDate,
      endDate: parsedRange?.endDate
    })

    if ('exception' in result) {
      return json<ForeverEconomyReportLoaderData>({
        region,
        auctionHouseId,
        auctionHouseLabel,
        mode: parsedRange ? 'historical' : 'live',
        startDate: parsedRange?.startDate,
        endDate: parsedRange?.endDate,
        dateRangeSlug: parsedRange?.slug,
        exception: result.exception
      })
    }

    return json<ForeverEconomyReportLoaderData>({
      region,
      auctionHouseId,
      auctionHouseLabel,
      report: result.data,
      totalItemsEvaluated: result.data.totalItemsEvaluated,
      mode: result.data.mode || (parsedRange ? 'historical' : 'live'),
      startDate: result.data.startDate ?? parsedRange?.startDate ?? null,
      endDate: result.data.endDate ?? parsedRange?.endDate ?? null,
      dateRangeSlug: result.data.dateRangeSlug ?? parsedRange?.slug ?? null
    })
  } catch {
    return json<ForeverEconomyReportLoaderData>({
      region,
      auctionHouseId,
      auctionHouseLabel,
      mode: parsedRange ? 'historical' : 'live',
      startDate: parsedRange?.startDate,
      endDate: parsedRange?.endDate,
      dateRangeSlug: parsedRange?.slug,
      exception:
        'Failed to load WoW Forever economy report data. POST /api/wow/forever/economy-reports may not be available right now.'
    })
  }
}

export default function WoWForeverEconomyReportsPage() {
  const data = useLoaderData<ForeverEconomyReportLoaderData>()

  return (
    <PageWrapper>
      <EconomyReportView data={data} />
    </PageWrapper>
  )
}
