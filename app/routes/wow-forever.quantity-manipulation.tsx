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
  ForeverQuantityManipulationProps,
  ManipulationResponse,
  ErrorResponse
} from '~/requests/WoWForever/QuantityManipulation'
import WoWForeverQuantityManipulation from '~/requests/WoWForever/QuantityManipulation'
import NoResults from '~/components/Common/NoResults'
import { ForeverQuantityManipulationResults } from '~/components/WoWForever/QuantityManipulationResults'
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

const PAGE_URL = '/wow-forever/quantity-manipulation'

const REGION_OPTIONS = [
  { label: 'North America (NA Forever)', value: 'NA' },
  { label: 'Europe (EU Forever)', value: 'EU' }
]

const AUCTION_HOUSE_OPTIONS = WOW_FOREVER_MARKETS.map(({ id, label }) => ({
  label: `${label} (${id})`,
  value: String(id)
}))

const defaultFormValues = {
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

const inputMap: Record<string, string> = {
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
    const errorData = data as ErrorResponse
    return json({
      exception: JSON.stringify(errorData, null, 2),
      region,
      auctionHouseId
    })
  }

  return json({
    ...(data as ManipulationResponse),
    region,
    auctionHouseId
  })
}

type ActionResponse =
  | (ManipulationResponse & {
      region: WoWForeverRegion
      auctionHouseId: number
    })
  | { exception: string; region?: WoWForeverRegion; auctionHouseId?: number }
  | {}

export const meta: MetaFunction = () => {
  return [
    { charset: 'utf-8' },
    { title: 'Saddlebag Exchange: WoW Forever Big Goblin Tracker' },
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
    historicPrice:
      params.get('historicPrice') || defaultFormValues.historicPrice,
    salesPerDay: params.get('salesPerDay') || defaultFormValues.salesPerDay,
    minQuantityChangePercent:
      params.get('minQuantityChangePercent') ||
      defaultFormValues.minQuantityChangePercent,
    minQuantitySwings:
      params.get('minQuantitySwings') || defaultFormValues.minQuantitySwings,
    hoursToAnalyze:
      params.get('hoursToAnalyze') || defaultFormValues.hoursToAnalyze,
    minPriceMultiplier:
      params.get('minPriceMultiplier') || defaultFormValues.minPriceMultiplier,
    itemQuality: params.get('itemQuality') || defaultFormValues.itemQuality,
    itemClass: params.get('itemClass') || defaultFormValues.itemClass,
    itemSubClass: params.get('itemSubClass') || defaultFormValues.itemSubClass,
    region,
    auctionHouseId: String(auctionHouseId)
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
        return (
          <NoResults href={PAGE_URL} title="No quantity manipulation found" />
        )
      }
      return (
        <ForeverQuantityManipulationResults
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
            onChange={(e) => handleFormChange('historicPrice', e.target.value)}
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
            onChange={(e) => handleFormChange('salesPerDay', e.target.value)}
          />
          <InputWithLabel
            defaultValue={loaderData.minQuantityChangePercent}
            type="number"
            labelTitle={inputMap.minQuantityChangePercent}
            inputTag="%"
            name="minQuantityChangePercent"
            min={0}
            toolTip="Minimum day-to-day quantity change as a percent of average quantity."
            onChange={(e) =>
              handleFormChange('minQuantityChangePercent', e.target.value)
            }
          />
          <InputWithLabel
            defaultValue={loaderData.minQuantitySwings}
            type="number"
            labelTitle={inputMap.minQuantitySwings}
            inputTag="Swings"
            name="minQuantitySwings"
            min={0}
            toolTip="Minimum number of suspicious day-to-day quantity swings."
            onChange={(e) =>
              handleFormChange('minQuantitySwings', e.target.value)
            }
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
            onChange={(e) => handleFormChange('hoursToAnalyze', e.target.value)}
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
            onChange={(e) =>
              handleFormChange('minPriceMultiplier', e.target.value)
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
        </div>
      </SmallFormContainer>
    </PageWrapper>
  )
}

export default Index
