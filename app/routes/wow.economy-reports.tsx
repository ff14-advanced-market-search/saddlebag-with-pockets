import type { LoaderFunction, MetaFunction } from '@remix-run/cloudflare'
import { json } from '@remix-run/cloudflare'
import { useLoaderData } from '@remix-run/react'
import { PageWrapper } from '~/components/Common'
import RetailEconomyReportView, {
  type RetailEconomyReportLoaderData
} from '~/components/WoW/RetailEconomyReportView'
import WoWStatLookup from '~/requests/WoW/ItemStatLookup'
import { getUserSessionData } from '~/sessions.server'
import {
  buildRetailEconomyReport,
  getRetailCommodityRealmId,
  normalizeRetailRegion,
  parseRetailCommoditiesResponse,
  RETAIL_ECONOMY_REPORT_MIN_SALES_PER_DAY,
  RETAIL_ECONOMY_REPORTS_PATH
} from '~/utils/WoW/economyReports'

export const meta: MetaFunction = () => {
  return [
    { charset: 'utf-8' },
    { title: 'Saddlebag Exchange: WoW Retail Commodities Economy Reports' },
    { name: 'viewport', content: 'width=device-width,initial-scale=1' },
    {
      name: 'description',
      content:
        'Simplified Retail WoW Commodities Economy Reports showing the Top 10 biggest daily gold commodity markets, Top 5 crashing commodities, and Top 5 spiking commodities for NA and EU.'
    },
    {
      tagName: 'link',
      rel: 'canonical',
      href: `https://saddlebagexchange.com${RETAIL_ECONOMY_REPORTS_PATH}`
    }
  ]
}

export const loader: LoaderFunction = async ({ request }) => {
  const session = await getUserSessionData(request)
  const { region: sessionRegion } = session.getWoWSessionData()

  const params = new URL(request.url).searchParams
  const region = normalizeRetailRegion(params.get('region')) ?? sessionRegion

  try {
    const response = await WoWStatLookup({
      homeRealmId: getRetailCommodityRealmId(region),
      region,
      commodity: true,
      desiredAvgPrice: 0,
      desiredSalesPerDay: RETAIL_ECONOMY_REPORT_MIN_SALES_PER_DAY,
      itemQuality: 1,
      requiredLevel: -1,
      itemClass: -1,
      itemSubClass: -1,
      iLvl: -1,
      expansionNumber: -1
    })

    if (!response.ok) {
      let exception = `Retail commodities marketshare request failed (${response.status}). POST /api/wow/itemstats may not be available right now.`
      try {
        const errorBody: unknown = await response.json()
        if (
          typeof errorBody === 'object' &&
          errorBody !== null &&
          'exception' in errorBody &&
          typeof (errorBody as { exception?: unknown }).exception ===
            'string' &&
          (errorBody as { exception: string }).exception.trim() !== ''
        ) {
          exception = (errorBody as { exception: string }).exception
        }
      } catch {
        // Keep status-based fallback message when response is not JSON.
      }
      return json<RetailEconomyReportLoaderData>({
        region,
        exception
      })
    }

    const body: unknown = await response.json()
    const parsed = parseRetailCommoditiesResponse(body)

    if ('exception' in parsed) {
      return json<RetailEconomyReportLoaderData>({
        region,
        exception: parsed.exception
      })
    }

    const report = buildRetailEconomyReport(parsed.data)
    return json<RetailEconomyReportLoaderData>({
      region,
      report,
      totalItemsEvaluated: parsed.data.length
    })
  } catch {
    return json<RetailEconomyReportLoaderData>({
      region,
      exception:
        'Failed to load WoW retail commodities economy report data. POST /api/wow/itemstats may not be available right now.'
    })
  }
}

export default function WoWRetailEconomyReports() {
  const data = useLoaderData<RetailEconomyReportLoaderData>()

  return (
    <PageWrapper>
      <RetailEconomyReportView data={data} />
    </PageWrapper>
  )
}
