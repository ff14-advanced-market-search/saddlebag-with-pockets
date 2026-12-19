import type { ReactNode } from 'react'
import { useEffect, useRef, useState } from 'react'
import type {
  ActionFunction,
  LoaderFunction,
  MetaFunction
} from '@remix-run/cloudflare'
import { json } from '@remix-run/cloudflare'
import { useActionData, useLocation, useNavigation } from '@remix-run/react'
import type { ZodIssue, ZodTypeAny } from 'zod'
import type { ShortageResultsOptions } from '~/components/WoWResults/ShortagePredictor/Results'
import type { ManipulationResultsOptions } from '~/components/WoWResults/QuantityManipulation/Results'
import ExternalLink from '~/components/utilities/ExternalLink'
import { getUserSessionData } from '~/sessions.server'
import {
  getHomeForeverAuctionHouseId,
  isEnabledForeverAuctionHouseId,
  WOW_FOREVER_MARKETS,
  type WoWForeverFaction,
  type WoWForeverRegion,
  type WoWForeverRuleset
} from '~/utils/WoWForever'
import {
  getActionUrl,
  handleSearchParamChange
} from '~/utils/urlSeachParamsHelpers'
import { parseStringToNumber } from '~/utils/zodHelpers'
import { z } from 'zod'

export const FOREVER_REGION_OPTIONS = [
  { label: 'North America (NA Forever)', value: 'NA' },
  { label: 'Europe (EU Forever)', value: 'EU' }
]

export const FOREVER_AUCTION_HOUSE_OPTIONS = WOW_FOREVER_MARKETS.filter(
  ({ id }) => ![116, 117, 121, 125].includes(id)
).map(({ id, label }) => ({
  label: `${label} (${id})`,
  value: String(id)
}))

export const FOREVER_REGION_SCHEMA = z.union([z.literal('NA'), z.literal('EU')])

/** Shared Forever region/quality/category/AH zod fields for commodity tools. */
export const foreverCommoditySelectSchema = {
  itemQuality: parseStringToNumber,
  itemClass: parseStringToNumber,
  itemSubClass: parseStringToNumber,
  region: FOREVER_REGION_SCHEMA,
  auctionHouseId: parseStringToNumber.refine(
    (id) =>
      FOREVER_AUCTION_HOUSE_OPTIONS.some(
        (option) => Number(option.value) === id
      ),
    'Select an Alliance or Horde auction house'
  )
}

/** Parse a decimal string into a float (Sonar prefers Number.parseFloat). */
export const parseFloatString = z
  .string()
  .min(1)
  .transform((value) => Number.parseFloat(value))

export type ForeverItemLinkRenderer = (
  // eslint-disable-next-line @typescript-eslint/no-unused-vars, no-unused-vars -- type-position param
  itemId: number
) => ReactNode
export type ForeverFormChangeHandler = (
  // eslint-disable-next-line @typescript-eslint/no-unused-vars, no-unused-vars -- type-position param
  name: string,
  // eslint-disable-next-line @typescript-eslint/no-unused-vars, no-unused-vars -- type-position param
  value: string
) => void

export const normalizeForeverRegion = (
  value: string | null | undefined
): WoWForeverRegion => {
  if (!value) return 'NA'
  const upper = value.trim().toUpperCase()
  if (upper === 'EU') return 'EU'
  return 'NA'
}

export const resolveForeverAuctionHouseId = ({
  rawHouseId,
  faction,
  ruleset
}: {
  rawHouseId: string | null
  faction: WoWForeverFaction
  ruleset: WoWForeverRuleset
}): number => {
  const defaultHouseId = getHomeForeverAuctionHouseId(faction, ruleset)
  if (rawHouseId == null || rawHouseId.trim() === '') return defaultHouseId
  const parsedHouseId = Number.parseInt(rawHouseId, 10)
  if (
    !Number.isNaN(parsedHouseId) &&
    isEnabledForeverAuctionHouseId(parsedHouseId) &&
    ![116, 117, 121, 125].includes(parsedHouseId)
  ) {
    return parsedHouseId
  }
  return defaultHouseId
}

export const foreverItemDataPath = (
  itemId: number,
  region: WoWForeverRegion,
  auctionHouseId: number
) =>
  `/wow-forever/item-data/${itemId}?region=${region}&auctionHouseId=${auctionHouseId}`

export const foreverItemDataLink = (
  itemId: number,
  region: WoWForeverRegion,
  auctionHouseId: number
) => (
  <ExternalLink
    link={foreverItemDataPath(itemId, region, auctionHouseId)}
    text="Item Data"
    tooltip={`Forever item ${itemId}`}
  />
)

export const foreverShortageResultsOptions = (
  renderItemLink: ForeverItemLinkRenderer
): ShortageResultsOptions => ({
  description:
    'Uses up to two weeks of hourly commodity quantity and minimum price history for the selected auction house. Junk items are excluded. Decline rates are measured per hour.',
  chartColumnHeader: 'Hourly History',
  declineRateHeader: 'Qty Decline Rate / Hour',
  csvFilename: 'saddlebag_wow_forever_shortagePredictor.csv',
  qualityColumnLast: true,
  sortingOrder: [{ id: 'hours_til_shortage', desc: false }],
  hideUndermine: true,
  sampleInterval: 'hourly',
  showAuctionHouse: false,
  qualityDisplay: 'item',
  mobileDefaultColumn: 'hours_til_shortage',
  renderItemLink
})

export const foreverGoblinResultsOptions = (
  renderItemLink: ForeverItemLinkRenderer
): ManipulationResultsOptions => ({
  description:
    'Uses up to 336 hours of commodity quantity and minimum price history for the selected auction house. Individual auctions and junk items are excluded.',
  chartColumnHeader: 'Hourly History',
  csvFilename: 'saddlebag_wow_forever_quantity_manipulation.csv',
  hideUndermine: true,
  hideRetailItemDataLink: true,
  sampleInterval: 'hourly',
  showAuctionHouse: false,
  renderItemLink
})

export const foreverToolMeta = ({
  browserTitle,
  description,
  path
}: {
  browserTitle: string
  description: string
  path: string
}): MetaFunction => {
  return () => [
    { charset: 'utf-8' },
    { title: browserTitle },
    { name: 'viewport', content: 'width=device-width,initial-scale=1' },
    { name: 'description', content: description },
    {
      tagName: 'link',
      rel: 'canonical',
      href: `https://saddlebagexchange.com${path}`
    }
  ]
}

export const loadForeverToolHome = async (request: Request) => {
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
  return { params, region, auctionHouseId }
}

export const paramOrDefault = (
  params: URLSearchParams,
  key: string,
  fallback: string
) => {
  const value = params.get(key)
  return value == null || value === '' ? fallback : value
}

export const formatZodMissingFields = (
  issues: ZodIssue[],
  inputMap: Record<string, string>
) =>
  `Missing: ${issues
    .map(({ path }) =>
      path.map((field) => inputMap[String(field)] ?? 'Unknown input error')
    )
    .join(', ')}`

export interface ForeverToolActionFailure {
  exception: string
  region?: WoWForeverRegion
  auctionHouseId?: number
}

export interface ForeverToolActionSuccess<TRow> {
  data: TRow[]
  region: WoWForeverRegion
  auctionHouseId: number
}

export type ForeverToolActionResponse<TRow> =
  | ForeverToolActionSuccess<TRow>
  | ForeverToolActionFailure

export const isForeverToolDataResult = <T extends { data: unknown[] }>(
  value: T | ForeverToolActionFailure
): value is T => 'data' in value && Array.isArray(value.data)

/**
 * Build a Forever commodity-tool loader from string defaults.
 * `region` / `auctionHouseId` come from session + query; other keys from query or defaults.
 */
export const createForeverToolLoader = <T extends Record<string, string>>(
  defaults: T
): LoaderFunction => {
  return async ({ request }) => {
    const { params, region, auctionHouseId } = await loadForeverToolHome(
      request
    )
    const entries = Object.entries(defaults).map(([key, fallback]) => {
      if (key === 'region') {
        return [key, region]
      }
      if (key === 'auctionHouseId') {
        return [key, String(auctionHouseId)]
      }
      const value = paramOrDefault(params, key, fallback)
      if (key === 'hoursToAnalyze') {
        const hours = Number(value)
        return [
          key,
          String(
            Number.isFinite(hours)
              ? Math.max(5, Math.min(336, Math.trunc(hours)))
              : 336
          )
        ]
      }
      return [key, value]
    })
    return Object.fromEntries(entries) as T
  }
}

interface ForeverToolValidatedFields {
  auctionHouseId: number
  region: WoWForeverRegion
  [key: string]: unknown
}

type ForeverToolApiCaller = (
  // eslint-disable-next-line @typescript-eslint/no-unused-vars, no-unused-vars -- type-position param
  fields: ForeverToolValidatedFields
) => Promise<Response>

/**
 * Shared Forever commodity-tool action: zod parse → API call → typed JSON result.
 */
export const createForeverToolAction = <TRow,>({
  schema,
  inputMap,
  callApi
}: {
  schema: ZodTypeAny
  inputMap: Record<string, string>
  callApi: ForeverToolApiCaller
}): ActionFunction => {
  return async ({ request }) => {
    const formPayload = Object.fromEntries(await request.formData())
    const validInput = schema.safeParse(formPayload)

    if (!validInput.success) {
      return json<ForeverToolActionFailure>({
        exception: formatZodMissingFields(validInput.error.issues, inputMap)
      })
    }

    const fields = validInput.data as ForeverToolValidatedFields
    const { auctionHouseId, region } = fields

    try {
      const response = await callApi(fields)
      let payload: unknown
      try {
        payload = await response.json()
      } catch {
        return json<ForeverToolActionFailure>({
          exception: `Upstream returned non-JSON response (HTTP ${response.status}).`,
          region,
          auctionHouseId
        })
      }

      if (!response.ok) {
        return json<ForeverToolActionFailure>({
          exception: JSON.stringify(payload, null, 2),
          region,
          auctionHouseId
        })
      }

      return json<ForeverToolActionSuccess<TRow>>({
        data: (payload as { data: TRow[] }).data.filter(
          (row) =>
            (row as { auctionHouseID?: number }).auctionHouseID ===
            auctionHouseId
        ),
        region,
        auctionHouseId
      })
    } catch (error) {
      const message =
        error instanceof Error ? error.message : 'Unexpected Forever API error'
      return json<ForeverToolActionFailure>({
        exception: message,
        region,
        auctionHouseId
      })
    }
  }
}

export const foreverLoaderQueryKey = (loaderData: Record<string, string>) =>
  JSON.stringify(
    Object.entries(loaderData).sort(([left], [right]) =>
      left.localeCompare(right)
    )
  )

/**
 * Shared search-param form state + action result for Forever commodity tools.
 * Follows a changed loader query (back/forward / Search again). Keeps pending
 * edits when revalidation returns the same query after a failed submit.
 * `formKey` remounts uncontrolled selects when the loader query changes.
 */
export const useForeverToolForm = <TForm extends Record<string, string>, TRow>(
  loaderData: TForm,
  pageUrl: string
) => {
  const transition = useNavigation()
  const location = useLocation()
  const loaderQueryKey = foreverLoaderQueryKey(loaderData)
  const [searchParams, setSearchParams] = useState<TForm>({ ...loaderData })
  const [formKey, setFormKey] = useState(loaderQueryKey)
  const syncedUrlLoaderQueryKey = useRef<string | null>(null)
  const syncedUrlLocationKey = useRef<string | null>(null)
  const results = useActionData<ForeverToolActionResponse<TRow>>()
  const loading = transition.state === 'submitting'

  if (loaderQueryKey !== formKey) {
    setFormKey(loaderQueryKey)
    setSearchParams({ ...loaderData })
  }

  useEffect(() => {
    if (typeof window === 'undefined') {
      return
    }

    const loaderQueryChanged =
      syncedUrlLoaderQueryKey.current !== loaderQueryKey
    const locationChanged = syncedUrlLocationKey.current !== location.key

    syncedUrlLoaderQueryKey.current = loaderQueryKey
    syncedUrlLocationKey.current = location.key

    // Unchanged-query revalidation: neither key moves → leave URL/edits alone.
    if (!loaderQueryChanged && !locationChanged) {
      return
    }

    // Semantic loader change (settings sync / back-forward with new values /
    // first load): canonical loaderData (e.g. region=us → NA).
    // location.key-only change (submit finish or non-canonical nav that
    // normalizes to the same query): keep the form-shown searchParams so
    // edits made while submit was pending are not clobbered.
    const urlParams = loaderQueryChanged ? loaderData : searchParams
    window.history.replaceState(
      window.history.state,
      '',
      getActionUrl(pageUrl, urlParams)
    )
  }, [loaderQueryKey, location.key, pageUrl, loaderData, searchParams])

  const handleFormChange = (name: string, value: string) => {
    handleSearchParamChange(name, value)
    setSearchParams((prev) => ({ ...prev, [name]: value }))
  }

  return { searchParams, handleFormChange, results, loading, formKey }
}
