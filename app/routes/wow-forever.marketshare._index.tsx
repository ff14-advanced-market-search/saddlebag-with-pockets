import type {
  ActionFunction,
  LoaderFunction,
  MetaFunction
} from '@remix-run/cloudflare'
import { json } from '@remix-run/cloudflare'
import {
  useActionData,
  useLoaderData,
  useLocation,
  useNavigation
} from '@remix-run/react'
import { useEffect, useState } from 'react'
import { z } from 'zod'
import { PageWrapper } from '~/components/Common'
import NoResults from '~/components/Common/NoResults'
import SmallFormContainer from '~/components/form/SmallFormContainer'
import { SubmitButton } from '~/components/form/SubmitButton'
import type { ForeverMarketshareFormValues } from '~/components/form/WoWForever/MarketshareForm'
import ForeverMarketshareForm from '~/components/form/WoWForever/MarketshareForm'
import type { WoWForeverMarketshareActionResults } from '~/components/WoWForever/MarketshareResults'
import ForeverMarketshareResults from '~/components/WoWForever/MarketshareResults'
import { useTypedSelector } from '~/redux/useTypedSelector'
import WoWForeverMarketshare from '~/requests/WoWForever/Marketshare'
import { getUserSessionData } from '~/sessions.server'
import {
  getActionUrl,
  handleSearchParamChange
} from '~/utils/urlSeachParamsHelpers'
import {
  foreverAuctionHouseLabel,
  getHomeForeverAuctionHouseId,
  isEnabledForeverAuctionHouseId,
  type WoWForeverRegion
} from '~/utils/WoWForever'
import {
  parseStringToNumber,
  parseZodErrorsToDisplayString
} from '~/utils/zodHelpers'

const PAGE_URL = '/wow-forever/marketshare'

export const buildForeverMarketshareShareUrl = (
  origin: string,
  params: ForeverMarketshareFormValues
): string => `${origin}${getActionUrl(PAGE_URL, params)}`

export const defaultFormValuesForeverMarketshare: ForeverMarketshareFormValues =
  {
    desiredAvgPrice: '0',
    desiredSalesPerDay: '0',
    region: 'NA',
    auctionHouseId: '111',
    itemClass: '-1',
    itemSubClass: '-1',
    itemQuality: '1',
    iLvl: '-1',
    requiredLevel: '-1'
  }

const inputMap: Record<keyof ForeverMarketshareFormValues, string> = {
  desiredAvgPrice: 'Minimum Desired Average Price',
  desiredSalesPerDay: 'Minimum Desired Sales Per Day',
  region: 'Region',
  auctionHouseId: 'Auction House',
  itemClass: 'Item Category',
  itemSubClass: 'Item Sub Category',
  itemQuality: 'Item Quality',
  iLvl: 'Minimum Item Level (iLevel)',
  requiredLevel: 'Minimum Required Level'
}

const normalizeRegion = (value: string | null): WoWForeverRegion | null => {
  if (!value) return null
  const upper = value.trim().toUpperCase()
  if (upper === 'NA' || upper === 'US') return 'NA'
  if (upper === 'EU') return 'EU'
  return null
}

const numericParamOrDefault = (
  value: string | null,
  fallback: string
): string => {
  if (value == null || value.trim() === '') return fallback
  return Number.isFinite(Number(value)) ? value.trim() : fallback
}

const integerParamOrDefault = (
  value: string | null,
  fallback: string
): string => {
  if (value == null || value.trim() === '') return fallback
  const parsed = Number.parseInt(value, 10)
  return Number.isNaN(parsed) ? fallback : String(parsed)
}

const nonNegativeNumberFromString = z
  .string()
  .min(1)
  .transform((value) => Number(value))
  .refine((value) => Number.isFinite(value) && value >= 0, {
    message: 'Must be a non-negative number'
  })

const validateFormData = z.object({
  desiredAvgPrice: nonNegativeNumberFromString.transform((value) =>
    Math.round(value * 10000)
  ),
  desiredSalesPerDay: nonNegativeNumberFromString,
  region: z
    .string()
    .transform((value) => normalizeRegion(value))
    .refine((value): value is WoWForeverRegion => value !== null, {
      message: 'Region must be NA or EU'
    }),
  auctionHouseId: parseStringToNumber.refine(
    (value) => isEnabledForeverAuctionHouseId(value),
    {
      message: 'Must be a valid Forever auction house id'
    }
  ),
  itemClass: parseStringToNumber,
  itemSubClass: parseStringToNumber,
  itemQuality: parseStringToNumber,
  iLvl: parseStringToNumber,
  requiredLevel: parseStringToNumber
})

export const meta: MetaFunction = () => {
  return [
    { charset: 'utf-8' },
    { title: 'Saddlebag Exchange: WoW Forever Marketshare Overview' },
    { name: 'viewport', content: 'width=device-width,initial-scale=1' },
    {
      name: 'description',
      content:
        'Find what items and commodities make the most gold on your WoW Forever auction house!'
    },
    {
      tagName: 'link',
      rel: 'canonical',
      href: 'https://saddlebagexchange.com/wow-forever/marketshare'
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
  const defaultHouseId = String(getHomeForeverAuctionHouseId(faction, ruleset))

  const params = new URL(request.url).searchParams
  const urlRegion = normalizeRegion(params.get('region'))
  const rawHouseId = params.get('auctionHouseId')
  const parsedHouseId =
    rawHouseId != null && rawHouseId.trim() !== ''
      ? Number.parseInt(rawHouseId, 10)
      : Number.NaN
  const auctionHouseId =
    !Number.isNaN(parsedHouseId) &&
    isEnabledForeverAuctionHouseId(parsedHouseId)
      ? String(parsedHouseId)
      : defaultHouseId

  const responseData: ForeverMarketshareFormValues = {
    desiredAvgPrice: numericParamOrDefault(
      params.get('desiredAvgPrice'),
      defaultFormValuesForeverMarketshare.desiredAvgPrice
    ),
    desiredSalesPerDay: numericParamOrDefault(
      params.get('desiredSalesPerDay'),
      defaultFormValuesForeverMarketshare.desiredSalesPerDay
    ),
    region: urlRegion ?? sessionRegion,
    auctionHouseId,
    itemClass: integerParamOrDefault(
      params.get('itemClass'),
      defaultFormValuesForeverMarketshare.itemClass
    ),
    itemSubClass: integerParamOrDefault(
      params.get('itemSubClass'),
      defaultFormValuesForeverMarketshare.itemSubClass
    ),
    itemQuality: integerParamOrDefault(
      params.get('itemQuality'),
      defaultFormValuesForeverMarketshare.itemQuality
    ),
    iLvl: integerParamOrDefault(
      params.get('iLvl'),
      defaultFormValuesForeverMarketshare.iLvl
    ),
    requiredLevel: integerParamOrDefault(
      params.get('requiredLevel'),
      defaultFormValuesForeverMarketshare.requiredLevel
    )
  }

  return json(responseData)
}

export const action: ActionFunction = async ({ request }) => {
  const formData = await request.formData()
  const formPayload = Object.fromEntries(formData)

  const validInput = validateFormData.safeParse(formPayload)
  if (!validInput.success) {
    return json({
      exception: parseZodErrorsToDisplayString(validInput.error, inputMap)
    })
  }

  try {
    const result = await WoWForeverMarketshare(validInput.data)
    if ('exception' in result) {
      return json({ exception: result.exception })
    }

    return json({
      data: result.data,
      region: validInput.data.region,
      auctionHouseId: validInput.data.auctionHouseId,
      auctionHouseLabel: foreverAuctionHouseLabel(
        validInput.data.auctionHouseId
      )
    })
  } catch {
    return json({
      exception:
        'Failed to load Forever marketshare data. POST /api/wow/forever/marketshare may not be available yet.'
    })
  }
}

const Index = () => {
  const transition = useNavigation()
  const location = useLocation()
  const { darkmode } = useTypedSelector((state) => state.user)
  const loaderData = useLoaderData<ForeverMarketshareFormValues>()
  const [searchParams, setSearchParams] =
    useState<ForeverMarketshareFormValues>({
      ...loaderData
    })

  useEffect(() => {
    setSearchParams({ ...loaderData })
  }, [loaderData, location.key])

  const results = useActionData<
    WoWForeverMarketshareActionResults | { exception: string } | {}
  >()

  const onSubmit = (e: React.MouseEvent<HTMLButtonElement>) => {
    if (transition.state === 'submitting') {
      e.preventDefault()
    }
  }

  const handleFormChange = (
    name: keyof ForeverMarketshareFormValues,
    value: string
  ) => {
    handleSearchParamChange(name, value)
    setSearchParams((prev) => ({ ...prev, [name]: value }))
  }

  const handleShareSearch = async (e: React.MouseEvent<HTMLButtonElement>) => {
    e.preventDefault()
    if (typeof window === 'undefined') return
    if (!window.isSecureContext) {
      alert('Failed to copy address to clipboard.')
      return
    }
    const shareUrl = buildForeverMarketshareShareUrl(
      window.location.origin,
      searchParams
    )
    try {
      await navigator.clipboard.writeText(shareUrl)
      alert('Address copied to clipboard')
    } catch {
      alert('Failed to copy address to clipboard.')
    }
  }

  const pageTitle = 'WoW Forever Auction House Marketshare Overview'

  if (results && 'data' in results) {
    if (!results.data.length) {
      return (
        <PageWrapper>
          <NoResults href={PAGE_URL} />
        </PageWrapper>
      )
    }

    return (
      <ForeverMarketshareResults
        results={results}
        pageTitle={pageTitle}
        darkMode={darkmode}
      />
    )
  }

  const error =
    results && 'exception' in results ? results.exception : undefined

  return (
    <PageWrapper>
      <SmallFormContainer
        title={pageTitle}
        onClick={onSubmit}
        action={getActionUrl(PAGE_URL, searchParams)}
        loading={transition.state === 'submitting'}
        error={error}>
        <div className="pt-2">
          <div className="flex justify-end mb-2">
            <SubmitButton
              title="Share this search!"
              onClick={handleShareSearch}
              type="button"
            />
          </div>
        </div>
        <ForeverMarketshareForm
          key={location.key}
          loaderData={loaderData}
          inputMap={inputMap}
          handleFormChange={handleFormChange}
        />
      </SmallFormContainer>
    </PageWrapper>
  )
}

export default Index
