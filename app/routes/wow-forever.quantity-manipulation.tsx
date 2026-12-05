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
import { Results as ManipulationResults } from '~/components/WoWResults/QuantityManipulation/Results'
import ExternalLink from '~/components/utilities/ExternalLink'
import type {
  ErrorResponse,
  ForeverQuantityManipulationProps,
  ManipulationResponse
} from '~/requests/WoWForever/QuantityManipulation'
import WoWForeverQuantityManipulation from '~/requests/WoWForever/QuantityManipulation'
import { getUserSessionData } from '~/sessions.server'
import type { WoWForeverRegion } from '~/utils/WoWForever'
import {
  foreverGoblinResultsOptions,
  foreverItemDataPath,
  normalizeForeverRegion,
  resolveForeverAuctionHouseId
} from '~/utils/WoWForever/shortageTools'
import {
  getActionUrl,
  handleCopyButton,
  handleSearchParamChange
} from '~/utils/urlSeachParamsHelpers'
import { parseStringToNumber } from '~/utils/zodHelpers'

const PAGE_URL = '/wow-forever/quantity-manipulation'

type FormValues = {
  historicPrice: string
  salesPerDay: string
  minQuantityChangePercent: string
  minQuantitySwings: string
  hoursToAnalyze: string
  minPriceMultiplier: string
  itemQuality: string
  itemClass: string
  itemSubClass: string
  region: string
  auctionHouseId: string
}

const defaultFormValues: FormValues = {
  historicPrice: '1',
  salesPerDay: '50',
  minQuantityChangePercent: '70',
  minQuantitySwings: '3',
  hoursToAnalyze: '336',
  minPriceMultiplier: '3',
  itemQuality: '1',
  itemClass: '-1',
  itemSubClass: '-1',
  region: 'NA',
  auctionHouseId: '111'
}

const inputMap: Record<keyof FormValues, string> = {
  historicPrice: 'Minimum Historic Price',
  salesPerDay: 'Minimum Sales Per Day',
  minQuantityChangePercent: 'Minimum Quantity Change %',
  minQuantitySwings: 'Minimum Quantity Swings',
  hoursToAnalyze: 'Hours to Analyze (maps to days)',
  minPriceMultiplier: 'Minimum Price Multiplier',
  itemQuality: 'Item Quality',
  itemClass: 'Item Category',
  itemSubClass: 'Item Sub Category',
  region: 'Region',
  auctionHouseId: 'Auction House (item links)'
}

const pageTitle = 'Big Goblin Tracker'
const pageDescription =
  'Track suspicious Forever commodity quantity swings and price spikes using regional daily history.'

type ActionSuccess = ManipulationResponse & {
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
    historicPrice: parseStringToNumber,
    salesPerDay: z
      .string()
      .min(1)
      .transform((value) => parseFloat(value)),
    minQuantityChangePercent: parseStringToNumber,
    minQuantitySwings: parseStringToNumber,
    hoursToAnalyze: parseStringToNumber,
    minPriceMultiplier: z
      .string()
      .min(1)
      .transform((value) => parseFloat(value)),
    itemQuality: parseStringToNumber,
    itemClass: parseStringToNumber,
    itemSubClass: parseStringToNumber,
    region: z.union([z.literal('NA'), z.literal('EU')]),
    auctionHouseId: parseStringToNumber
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
    historicPrice,
    salesPerDay,
    minQuantityChangePercent,
    minQuantitySwings,
    hoursToAnalyze,
    minPriceMultiplier,
    itemQuality,
    itemClass,
    itemSubClass,
    region
  } = validInput.data

  const apiPayload: ForeverQuantityManipulationProps = {
    historicPrice,
    salesPerDay,
    minQuantityChangePercent,
    minQuantitySwings,
    hoursToAnalyze,
    minPriceMultiplier,
    itemQuality,
    itemClass,
    itemSubClass,
    region
  }

  const response = await WoWForeverQuantityManipulation(apiPayload)
  const data = await response.json()

  if (!response.ok) {
    return json<ActionFailure>({
      exception: JSON.stringify(data as ErrorResponse, null, 2),
      region,
      auctionHouseId
    })
  }

  return json<ActionSuccess>({
    ...(data as ManipulationResponse),
    region,
    auctionHouseId
  })
}

export const meta: MetaFunction = () => {
  return [
    { charset: 'utf-8' },
    { title: 'Saddlebag Exchange: WoW Forever Big Goblin Tracker' },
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
    historicPrice:
      params.get('historicPrice') ?? defaultFormValues.historicPrice,
    salesPerDay: params.get('salesPerDay') ?? defaultFormValues.salesPerDay,
    minQuantityChangePercent:
      params.get('minQuantityChangePercent') ??
      defaultFormValues.minQuantityChangePercent,
    minQuantitySwings:
      params.get('minQuantitySwings') ?? defaultFormValues.minQuantitySwings,
    hoursToAnalyze:
      params.get('hoursToAnalyze') ?? defaultFormValues.hoursToAnalyze,
    minPriceMultiplier:
      params.get('minPriceMultiplier') ?? defaultFormValues.minPriceMultiplier,
    itemQuality: params.get('itemQuality') ?? defaultFormValues.itemQuality,
    itemClass: params.get('itemClass') ?? defaultFormValues.itemClass,
    itemSubClass: params.get('itemSubClass') ?? defaultFormValues.itemSubClass,
    region,
    auctionHouseId: String(auctionHouseId)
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
      return (
        <NoResults href={PAGE_URL} title="No quantity manipulation found" />
      )
    }
    const { region, auctionHouseId } = results
    return (
      <ManipulationResults
        results={results}
        pageTitle={pageTitle}
        options={foreverGoblinResultsOptions((itemId) => (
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
            Analyzes day-to-day Forever regional quantity swings. 336 hours maps
            to about 14 daily samples. Auction house is only used for item-data
            links.
          </p>
          <InputWithLabel
            defaultValue={loaderData.historicPrice}
            labelTitle={inputMap.historicPrice}
            type="number"
            inputTag="Gold"
            name="historicPrice"
            min={0}
            step={0.0001}
            toolTip="Minimum TSM historic/avg sale price in gold (4dp copper precision)."
            onChange={(e) => {
              handleFormChange('historicPrice', e.target.value)
            }}
          />
          <InputWithLabel
            defaultValue={loaderData.salesPerDay}
            labelTitle={inputMap.salesPerDay}
            type="number"
            inputTag="Sales"
            name="salesPerDay"
            min={0}
            step={0.01}
            toolTip="Minimum TSM sold-per-day."
            onChange={(e) => {
              handleFormChange('salesPerDay', e.target.value)
            }}
          />
          <InputWithLabel
            defaultValue={loaderData.minQuantityChangePercent}
            type="number"
            labelTitle={inputMap.minQuantityChangePercent}
            inputTag="%"
            name="minQuantityChangePercent"
            min={0}
            toolTip="Minimum day-to-day quantity change as a percent of average quantity."
            onChange={(e) => {
              handleFormChange('minQuantityChangePercent', e.target.value)
            }}
          />
          <InputWithLabel
            defaultValue={loaderData.minQuantitySwings}
            type="number"
            labelTitle={inputMap.minQuantitySwings}
            inputTag="Swings"
            name="minQuantitySwings"
            min={0}
            toolTip="Minimum number of suspicious day-to-day quantity swings."
            onChange={(e) => {
              handleFormChange('minQuantitySwings', e.target.value)
            }}
          />
          <InputWithLabel
            defaultValue={loaderData.hoursToAnalyze}
            type="number"
            labelTitle={inputMap.hoursToAnalyze}
            inputTag="Hours"
            name="hoursToAnalyze"
            min={24}
            max={672}
            toolTip="Lookback window in hours; Forever maps this to whole UTC days (336 ≈ 14 days)."
            onChange={(e) => {
              handleFormChange('hoursToAnalyze', e.target.value)
            }}
          />
          <InputWithLabel
            defaultValue={loaderData.minPriceMultiplier}
            type="number"
            labelTitle={inputMap.minPriceMultiplier}
            inputTag="x"
            name="minPriceMultiplier"
            min={0}
            step={0.01}
            toolTip="Minimum multiplier between lowest and highest daily median price."
            onChange={(e) => {
              handleFormChange('minPriceMultiplier', e.target.value)
            }}
          />
          <ForeverCommodityToolSelects
            values={loaderData}
            onChange={handleFormChange}
          />
        </div>
      </SmallFormContainer>
    </PageWrapper>
  )
}

export default Index
