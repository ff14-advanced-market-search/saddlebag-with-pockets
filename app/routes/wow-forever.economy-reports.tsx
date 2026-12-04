import type { LoaderFunction, MetaFunction } from '@remix-run/cloudflare'
import { json } from '@remix-run/cloudflare'
import { useLoaderData } from '@remix-run/react'
import { PageWrapper } from '~/components/Common'
import EconomyReportView, {
  type ForeverEconomyReportLoaderData
} from '~/components/WoWForever/EconomyReportView'
import WoWForeverMarketshare from '~/requests/WoWForever/Marketshare'
import { getUserSessionData } from '~/sessions.server'
import {
  foreverAuctionHouseLabel,
  getHomeForeverAuctionHouseId,
  isEnabledForeverAuctionHouseId
} from '~/utils/WoWForever'
import {
  buildForeverEconomyReport,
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
        'Simplified WoW Forever Economy Reports showing the Top 10 biggest daily gold markets, Top 5 crashing items, and Top 5 spiking items for every region, ruleset, and faction.'
    },
    {
      tagName: 'link',
      rel: 'canonical',
      href: `https://saddlebagexchange.com${ECONOMY_REPORTS_PATH}`
    }
  ]
}

export const loader: LoaderFunction = async ({ request }) => {
  const session = await getUserSessionData(request)
  const {
    region: sessionRegion,
    faction,
    ruleset
  } = session.getWoWForeverSessionData()
  const defaultHouseId = getHomeForeverAuctionHouseId(faction, ruleset)

  const params = new URL(request.url).searchParams
  const region = normalizeForeverRegion(params.get('region')) ?? sessionRegion

  const rawHouseId = params.get('auctionHouseId')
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

  try {
    const result = await WoWForeverMarketshare({
      auctionHouseId,
      region,
      desiredAvgPrice: 0,
      desiredSalesPerDay: ECONOMY_REPORT_MIN_SALES_PER_DAY,
      itemQuality: 1,
      requiredLevel: -1,
      itemClass: -1,
      itemSubClass: -1,
      iLvl: -1
    })

    if ('exception' in result) {
      return json<ForeverEconomyReportLoaderData>({
        region,
        auctionHouseId,
        auctionHouseLabel,
        exception: result.exception
      })
    }

    const report = buildForeverEconomyReport(result.data)
    return json<ForeverEconomyReportLoaderData>({
      region,
      auctionHouseId,
      auctionHouseLabel,
      report,
      totalItemsEvaluated: result.data.length
    })
  } catch {
    return json<ForeverEconomyReportLoaderData>({
      region,
      auctionHouseId,
      auctionHouseLabel,
      exception:
        'Failed to load WoW Forever economy report data. POST /api/wow/forever/marketshare may not be available right now.'
    })
  }
}

export default function WoWForeverEconomyReports() {
  const data = useLoaderData<ForeverEconomyReportLoaderData>()

  return (
    <PageWrapper>
      <EconomyReportView data={data} />
    </PageWrapper>
  )
}
