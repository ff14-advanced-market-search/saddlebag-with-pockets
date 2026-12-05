import type {
  ActionFunction,
  LoaderFunction,
  MetaFunction
} from '@remix-run/cloudflare'
import { json } from '@remix-run/cloudflare'
import { useActionData, useLoaderData, useNavigation } from '@remix-run/react'
import { useState } from 'react'
import { z } from 'zod'
import { PageWrapper } from '~/components/Common'
import NoResults from '~/components/Common/NoResults'
import ForeverCommodityToolSelects from '~/components/form/WoWForever/CommodityToolSelects'
import { InputWithLabel } from '~/components/form/InputWithLabel'
import SmallFormContainer from '~/components/form/SmallFormContainer'
import { SubmitButton } from '~/components/form/SubmitButton'
import { Results as ShortageResults } from '~/components/WoWResults/ShortagePredictor/Results'
import ExternalLink from '~/components/utilities/ExternalLink'
import type {
  ForeverShortagePredictorProps,
  PredictionResponse
} from '~/requests/WoWForever/ShortagePredictor'
import WoWForeverShortagePredictor from '~/requests/WoWForever/ShortagePredictor'
import { getUserSessionData } from '~/sessions.server'
import type { WoWForeverRegion } from '~/utils/WoWForever'
import {
  foreverItemDataPath,
  foreverShortageResultsOptions,
  normalizeForeverRegion,
  resolveForeverAuctionHouseId
} from '~/utils/WoWForever/shortageTools'
import {
  getActionUrl,
  handleCopyButton,
  handleSearchParamChange
} from '~/utils/urlSeachParamsHelpers'
import { parseStringToNumber } from '~/utils/zodHelpers'

const PAGE_URL = '/wow-forever/shortage-predictor'

type FormValues = {
  desiredAvgPrice: string
  desiredSalesPerDay: string
  itemQuality: string
  itemClass: string
  itemSubClass: string
  region: string
  auctionHouseId: string
  desiredPriceVsAvgPercent: string
  desiredQuantityVsAvgPercent: string
}

const defaultFormValues: FormValues = {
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

const inputMap: Record<keyof FormValues, string> = {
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

type ActionSuccess = PredictionResponse & {
  region: WoWForeverRegion
  auctionHouseId: number
}

type ActionFailure = {
  exception: string
  region?: WoWForeverRegion
  auctionHouseId?: number
}

type ActionResponse = ActionSuccess | ActionFailure

const isActionSuccess = (value: ActionResponse): value is ActionSuccess =>
  'data' in value && Array.isArray(value.data)

export const action: ActionFunction = async ({ request }) => {
  const formPayload = Object.fromEntries(await request.formData())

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
    return json<ActionFailure>({
      exception: `Missing: ${validInput.error.issues
        .map(({ path }) =>
          path.map(
            (field) =>
              inputMap[field as keyof FormValues] ?? 'Unknown input error'
          )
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
    return json<ActionFailure>({
      exception: JSON.stringify(data, null, 2),
      region,
      auctionHouseId
    })
  }

  return json<ActionSuccess>({
    ...(data as PredictionResponse),
    region,
    auctionHouseId
  })
}

export const meta: MetaFunction = () => {
  return [
    { charset: 'utf-8' },
    { title: 'Saddlebag Exchange: WoW Forever Commodity Shortage Futures' },
    { name: 'viewport', content: 'width=device-width,initial-scale=1' },
    { name: 'description', content: pageDescription },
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
  const params = new URL(request.url).searchParams
  const region = normalizeForeverRegion(params.get('region') ?? sessionRegion)
  const auctionHouseId = resolveForeverAuctionHouseId({
    rawHouseId: params.get('auctionHouseId'),
    faction,
    ruleset
  })

  return {
    desiredAvgPrice:
      params.get('desiredAvgPrice') ?? defaultFormValues.desiredAvgPrice,
    desiredSalesPerDay:
      params.get('desiredSalesPerDay') ?? defaultFormValues.desiredSalesPerDay,
    itemQuality: params.get('itemQuality') ?? defaultFormValues.itemQuality,
    itemClass: params.get('itemClass') ?? defaultFormValues.itemClass,
    itemSubClass: params.get('itemSubClass') ?? defaultFormValues.itemSubClass,
    region,
    auctionHouseId: String(auctionHouseId),
    desiredPriceVsAvgPercent:
      params.get('desiredPriceVsAvgPercent') ??
      defaultFormValues.desiredPriceVsAvgPercent,
    desiredQuantityVsAvgPercent:
      params.get('desiredQuantityVsAvgPercent') ??
      defaultFormValues.desiredQuantityVsAvgPercent
  } satisfies FormValues
}

const Index = () => {
  const transition = useNavigation()
  const loaderData = useLoaderData<FormValues>()
  const [searchParams, setSearchParams] = useState<FormValues>({
    ...loaderData
  })
  const results = useActionData<ActionResponse>()
  const loading = transition.state === 'submitting'

  const handleFormChange = (name: keyof FormValues, value: string) => {
    handleSearchParamChange(name, value)
    setSearchParams((prev) => ({ ...prev, [name]: value }))
  }

  if (results && isActionSuccess(results)) {
    if (!results.data.length) {
      return <NoResults href={PAGE_URL} title="No shortage futures found" />
    }
    const { region, auctionHouseId } = results
    return (
      <ShortageResults
        results={results}
        pageTitle={pageTitle}
        options={foreverShortageResultsOptions((itemId) => (
          <ExternalLink
            link={foreverItemDataPath(itemId, region, auctionHouseId)}
            text="Item Data"
            tooltip={`Forever item ${itemId}`}
          />
        ))}
      />
    )
  }

  const error =
    results && 'exception' in results ? results.exception : undefined

  return (
    <PageWrapper>
      <SmallFormContainer
        title={pageTitle}
        description={pageDescription}
        onClick={(e) => {
          if (loading) e.preventDefault()
        }}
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
            onChange={(e) => {
              handleFormChange('desiredAvgPrice', e.target.value)
            }}
          />
          <InputWithLabel
            defaultValue={loaderData.desiredSalesPerDay}
            labelTitle={inputMap.desiredSalesPerDay}
            type="number"
            inputTag="Sales"
            name="desiredSalesPerDay"
            min={0}
            toolTip="Minimum TSM sold-per-day."
            onChange={(e) => {
              handleFormChange('desiredSalesPerDay', e.target.value)
            }}
          />
          <ForeverCommodityToolSelects
            values={loaderData}
            onChange={handleFormChange}
          />
          <InputWithLabel
            defaultValue={loaderData.desiredPriceVsAvgPercent}
            type="number"
            labelTitle={inputMap.desiredPriceVsAvgPercent}
            inputTag="%"
            name="desiredPriceVsAvgPercent"
            min={0}
            toolTip="Maximum current price vs ~14-day average. 120% means at most 20% above average."
            onChange={(e) => {
              handleFormChange('desiredPriceVsAvgPercent', e.target.value)
            }}
          />
          <InputWithLabel
            defaultValue={loaderData.desiredQuantityVsAvgPercent}
            type="number"
            labelTitle={inputMap.desiredQuantityVsAvgPercent}
            inputTag="%"
            name="desiredQuantityVsAvgPercent"
            min={0}
            toolTip="How much of average quantity remains. 50% finds items at or below half stock."
            onChange={(e) => {
              handleFormChange('desiredQuantityVsAvgPercent', e.target.value)
            }}
          />
        </div>
      </SmallFormContainer>
    </PageWrapper>
  )
}

export default Index
