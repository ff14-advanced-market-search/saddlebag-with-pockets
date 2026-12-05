import { useActionData, useLoaderData, useNavigation } from '@remix-run/react'
import { PageWrapper } from '~/components/Common'
import SmallFormContainer from '~/components/form/SmallFormContainer'
import {
  ItemClassSelect,
  ItemQualitySelect
} from '~/components/form/WoW/WoWScanForm'
import { InputWithLabel } from '~/components/form/InputWithLabel'
import Select from '~/components/form/select'
import type {
  ActionFunction,
  LoaderFunction,
  MetaFunction
} from '@remix-run/cloudflare'
import { json } from '@remix-run/cloudflare'
import { z } from 'zod'
import type {
  ForeverShortagePredictorProps,
  PredictionResponse
} from '~/requests/WoWForever/ShortagePredictor'
import WoWForeverShortagePredictor from '~/requests/WoWForever/ShortagePredictor'
import NoResults from '~/components/Common/NoResults'
import { ForeverShortagePredictorResults } from '~/components/WoWForever/ShortagePredictorResults'
import { getUserSessionData } from '~/sessions.server'
import { parseStringToNumber } from '~/utils/zodHelpers'
import { useState } from 'react'
import {
  getActionUrl,
  handleCopyButton,
  handleSearchParamChange
} from '~/utils/urlSeachParamsHelpers'
import { SubmitButton } from '~/components/form/SubmitButton'
import { getCommodityItemClasses } from '~/utils/WoWFilters/commodityClasses'
import {
  getHomeForeverAuctionHouseId,
  isEnabledForeverAuctionHouseId,
  WOW_FOREVER_MARKETS,
  type WoWForeverRegion
} from '~/utils/WoWForever'

const PAGE_URL = '/wow-forever/shortage-predictor'

const REGION_OPTIONS = [
  { label: 'North America (NA Forever)', value: 'NA' },
  { label: 'Europe (EU Forever)', value: 'EU' }
]

const AUCTION_HOUSE_OPTIONS = WOW_FOREVER_MARKETS.map(({ id, label }) => ({
  label: `${label} (${id})`,
  value: String(id)
}))

const defaultFormValues = {
  desiredAvgPrice: '1',
  desiredSalesPerDay: '50',
  itemQuality: '1',
  itemClass: '-1',
  itemSubClass: '-1',
  region: 'NA',
  auctionHouseId: '111',
  desiredPriceVsAvgPercent: '120',
  desiredQuantityVsAvgPercent: '50'
}

const inputMap: Record<string, string> = {
  desiredAvgPrice: 'Minimum Desired Average Price',
  desiredSalesPerDay: 'Minimum Desired Sales Per Day',
  itemQuality: 'Item Quality',
  itemClass: 'Item Category',
  itemSubClass: 'Item Sub Category',
  region: 'Region',
  auctionHouseId: 'Auction House (item links)',
  desiredPriceVsAvgPercent: 'Current Price Percent Above Average',
  desiredQuantityVsAvgPercent: 'Current Market Quantity Percentage'
}

const pageTitle = 'Commodity Shortage Futures'
const pageDescription =
  'Find Forever commodity shortages and price spikes early using regional daily quantity history.'

const normalizeRegion = (value: string | null): WoWForeverRegion => {
  if (!value) return 'NA'
  const upper = value.trim().toUpperCase()
  if (upper === 'EU') return 'EU'
  return 'NA'
}

export const action: ActionFunction = async ({ request }) => {
  const formData = await request.formData()
  const formPayload = Object.fromEntries(formData)

  const validateFormData = z.object({
    desiredAvgPrice: z
      .string()
      .min(1)
      .transform((value) => parseFloat(value) * 10000),
    desiredSalesPerDay: parseStringToNumber,
    itemQuality: parseStringToNumber,
    itemClass: parseStringToNumber,
    itemSubClass: parseStringToNumber,
    region: z.union([z.literal('NA'), z.literal('EU')]),
    auctionHouseId: parseStringToNumber,
    desiredPriceVsAvgPercent: parseStringToNumber,
    desiredQuantityVsAvgPercent: parseStringToNumber
  })

  const validInput = validateFormData.safeParse(formPayload)

  if (!validInput.success) {
    return json({
      exception: `Missing: ${validInput.error.issues
        .map(({ path }) =>
          path.map((field) => inputMap[String(field)] || 'Unknown input error')
        )
        .join(', ')}`
    })
  }

  const {
    auctionHouseId,
    desiredAvgPrice,
    desiredSalesPerDay,
    itemQuality,
    itemClass,
    itemSubClass,
    region,
    desiredPriceVsAvgPercent,
    desiredQuantityVsAvgPercent
  } = validInput.data

  const apiPayload: ForeverShortagePredictorProps = {
    desiredAvgPrice,
    desiredSalesPerDay,
    itemQuality,
    itemClass,
    itemSubClass,
    region,
    desiredPriceVsAvgPercent,
    desiredQuantityVsAvgPercent
  }

  const response = await WoWForeverShortagePredictor(apiPayload)
  const data = await response.json()

  if (!response.ok) {
    return json({
      exception: JSON.stringify(data, null, 2),
      region,
      auctionHouseId
    })
  }

  return json({
    ...(data as PredictionResponse),
    region,
    auctionHouseId
  })
}

type ActionResponse =
  | (PredictionResponse & {
      region: WoWForeverRegion
      auctionHouseId: number
    })
  | { exception: string; region?: WoWForeverRegion; auctionHouseId?: number }
  | {}

export const meta: MetaFunction = () => {
  return [
    { charset: 'utf-8' },
    { title: 'Saddlebag Exchange: WoW Forever Commodity Shortage Futures' },
    { name: 'viewport', content: 'width=device-width,initial-scale=1' },
    {
      name: 'description',
      content: pageDescription
    },
    {
      tagName: 'link',
      rel: 'canonical',
      href: `https://saddlebagexchange.com${PAGE_URL}`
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
  const region = normalizeRegion(params.get('region') || sessionRegion)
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

  return {
    desiredAvgPrice:
      params.get('desiredAvgPrice') || defaultFormValues.desiredAvgPrice,
    desiredSalesPerDay:
      params.get('desiredSalesPerDay') || defaultFormValues.desiredSalesPerDay,
    itemQuality: params.get('itemQuality') || defaultFormValues.itemQuality,
    itemClass: params.get('itemClass') || defaultFormValues.itemClass,
    itemSubClass: params.get('itemSubClass') || defaultFormValues.itemSubClass,
    region,
    auctionHouseId: String(auctionHouseId),
    desiredPriceVsAvgPercent:
      params.get('desiredPriceVsAvgPercent') ||
      defaultFormValues.desiredPriceVsAvgPercent,
    desiredQuantityVsAvgPercent:
      params.get('desiredQuantityVsAvgPercent') ||
      defaultFormValues.desiredQuantityVsAvgPercent
  }
}

const Index = () => {
  const transition = useNavigation()
  const loaderData = useLoaderData<typeof defaultFormValues>()
  const [searchParams, setSearchParams] = useState({ ...loaderData })
  const results = useActionData<ActionResponse>()
  const loading = transition.state === 'submitting'

  const onSubmit = (e: React.MouseEvent<HTMLButtonElement>) => {
    if (loading) {
      e.preventDefault()
    }
  }

  const handleFormChange = (
    name: keyof typeof defaultFormValues,
    value: string
  ) => {
    handleSearchParamChange(name, value)
    setSearchParams((prev) => ({ ...prev, [name]: value }))
  }

  if (results) {
    if (!Object.keys(results).length) {
      return <NoResults href={PAGE_URL} title="No results found" />
    }

    if ('data' in results && Array.isArray(results.data)) {
      if (!results.data.length) {
        return <NoResults href={PAGE_URL} title="No shortage futures found" />
      }
      return (
        <ForeverShortagePredictorResults
          results={results}
          pageTitle={pageTitle}
          region={results.region}
          auctionHouseId={results.auctionHouseId}
        />
      )
    }
  }

  const error =
    results && 'exception' in results ? results.exception : undefined

  return (
    <PageWrapper>
      <SmallFormContainer
        title={pageTitle}
        description={pageDescription}
        onClick={onSubmit}
        error={error}
        loading={loading}
        action={getActionUrl(PAGE_URL, searchParams)}>
        <div className="pt-2">
          <div className="flex justify-end mb-2">
            <SubmitButton
              title="Share this search!"
              onClick={handleCopyButton}
              type="button"
            />
          </div>
        </div>
        <div className="pt-2 md:pt-4">
          <p className="mb-3 text-sm text-gray-600 dark:text-gray-300">
            Regional Forever daily Blizzard quantity history powers this tool
            (today&apos;s unfinalized hourly samples fold into the current day).
            Auction house is only used for item-data links.
          </p>
          <InputWithLabel
            defaultValue={loaderData.desiredAvgPrice}
            labelTitle={inputMap.desiredAvgPrice}
            type="number"
            inputTag="Gold"
            name="desiredAvgPrice"
            min={0}
            step={0.0001}
            toolTip="Minimum TSM average sale price in gold (4dp copper precision)."
            onChange={(e) =>
              handleFormChange('desiredAvgPrice', e.target.value)
            }
          />
          <InputWithLabel
            defaultValue={loaderData.desiredSalesPerDay}
            labelTitle={inputMap.desiredSalesPerDay}
            type="number"
            inputTag="Sales"
            name="desiredSalesPerDay"
            min={0}
            toolTip="Minimum TSM sold-per-day."
            onChange={(e) =>
              handleFormChange('desiredSalesPerDay', e.target.value)
            }
          />
          <ItemQualitySelect
            defaultValue={loaderData.itemQuality}
            onChange={(value) => handleFormChange('itemQuality', value)}
          />
          <ItemClassSelect
            itemClass={parseInt(loaderData.itemClass, 10)}
            itemSubClass={parseInt(loaderData.itemSubClass, 10)}
            onChange={(itemClassValue, itemSubClassValue) => {
              handleFormChange('itemClass', itemClassValue.toString())
              handleFormChange('itemSubClass', itemSubClassValue.toString())
            }}
            itemClassesOverride={getCommodityItemClasses()}
          />
          <Select
            title={inputMap.region}
            id="region"
            name="region"
            defaultValue={loaderData.region}
            options={REGION_OPTIONS}
            onChange={(e) => handleFormChange('region', e.target.value)}
          />
          <Select
            title={inputMap.auctionHouseId}
            id="auctionHouseId"
            name="auctionHouseId"
            defaultValue={loaderData.auctionHouseId}
            options={AUCTION_HOUSE_OPTIONS}
            onChange={(e) => handleFormChange('auctionHouseId', e.target.value)}
          />
          <InputWithLabel
            defaultValue={loaderData.desiredPriceVsAvgPercent}
            type="number"
            labelTitle={inputMap.desiredPriceVsAvgPercent}
            inputTag="%"
            name="desiredPriceVsAvgPercent"
            min={0}
            toolTip="Maximum current price vs ~14-day average. 120% means at most 20% above average."
            onChange={(e) =>
              handleFormChange('desiredPriceVsAvgPercent', e.target.value)
            }
          />
          <InputWithLabel
            defaultValue={loaderData.desiredQuantityVsAvgPercent}
            type="number"
            labelTitle={inputMap.desiredQuantityVsAvgPercent}
            inputTag="%"
            name="desiredQuantityVsAvgPercent"
            min={0}
            toolTip="How much of average quantity remains. 50% finds items at or below half stock."
            onChange={(e) =>
              handleFormChange('desiredQuantityVsAvgPercent', e.target.value)
            }
          />
        </div>
      </SmallFormContainer>
    </PageWrapper>
  )
}

export default Index
