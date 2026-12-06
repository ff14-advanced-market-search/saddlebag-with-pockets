import type { LoaderFunction, MetaFunction } from '@remix-run/cloudflare'
import { json } from '@remix-run/cloudflare'
import { useLoaderData } from '@remix-run/react'
import { PageWrapper } from '~/components/Common'
import RetailEconomyReportView, {
  type RetailEconomyReportLoaderData
} from '~/components/WoW/RetailEconomyReportView'
import fetchRetailEconomyReports from '~/requests/WoW/EconomyReports'
import { getUserSessionData } from '~/sessions.server'
import {
  buildEconomyReportWindowFields,
  parseDateRangeRouteParam
} from '~/utils/economyReportDateRange'
import {
  normalizeRetailRegion,
  parseLatestExpansionOnlyParam,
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
        'Retail WoW Commodities Economy Reports comparing Top 10 markets, Top 5 crashing/spiking prices, and Top 5 quantity surplus/shortage to ~2 weeks of Blizzard commodity AH history.'
    },
    {
      tagName: 'link',
      rel: 'canonical',
      href: `https://saddlebagexchange.com${RETAIL_ECONOMY_REPORTS_PATH}`
    }
  ]
}

export const loader: LoaderFunction = async ({ request, params }) => {
  const session = await getUserSessionData(request)
  const { region: sessionRegion } = session.getWoWSessionData()

  const searchParams = new URL(request.url).searchParams
  const region =
    normalizeRetailRegion(searchParams.get('region')) ?? sessionRegion
  const latestExpansionOnly = parseLatestExpansionOnlyParam(
    searchParams.get('latestExpansion')
  )
  const { rawSlug, parsedRange } = parseDateRangeRouteParam(params.dateRange)

  if (rawSlug && !parsedRange) {
    return json<RetailEconomyReportLoaderData>({
      region,
      latestExpansionOnly,
      mode: 'historical',
      dateRangeSlug: rawSlug,
      exception:
        'Invalid historical report date. Use an end-anchored UTC slug such as 25-november-2026.'
    })
  }

  try {
    const result = await fetchRetailEconomyReports({
      region,
      desiredSalesPerDay: RETAIL_ECONOMY_REPORT_MIN_SALES_PER_DAY,
      itemQuality: 1,
      requiredLevel: -1,
      itemClass: -1,
      itemSubClass: -1,
      iLvl: -1,
      expansionNumber: -1,
      latestExpansionOnly,
      reportDate: parsedRange?.reportDate
    })

    if ('exception' in result) {
      return json<RetailEconomyReportLoaderData>({
        region,
        latestExpansionOnly,
        ...buildEconomyReportWindowFields({ parsedRange }),
        exception: result.exception
      })
    }

    return json<RetailEconomyReportLoaderData>({
      region,
      latestExpansionOnly:
        result.data.latestExpansionOnly ?? latestExpansionOnly,
      report: result.data,
      totalItemsEvaluated: result.data.totalItemsEvaluated,
      ...buildEconomyReportWindowFields({
        parsedRange,
        apiMode: result.data.mode,
        apiStartDate: result.data.startDate,
        apiEndDate: result.data.endDate,
        apiDateRangeSlug: result.data.dateRangeSlug
      })
    })
  } catch {
    return json<RetailEconomyReportLoaderData>({
      region,
      latestExpansionOnly,
      ...buildEconomyReportWindowFields({ parsedRange }),
      exception:
        'Failed to load WoW retail commodities economy report data. POST /api/wow/economy-reports may not be available right now.'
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
