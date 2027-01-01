import { WOW_DISCORD_CONSENT } from '~/constants/wowDiscordConsent'
import { formatGoldText } from '~/utils/WoW/formatGold'
import type { WoWForeverRegion } from '~/utils/WoWForever'

export const MAX_FOREVER_PRICE_GROUPS = 49
export const MAX_FOREVER_GROUP_NAME_LENGTH = 64
export const FOREVER_GROUP_NAME_REGEX = /^[A-Za-z0-9\s\-_.,'()]+$/

export const DEFAULT_FOREVER_START_YEAR = 2026
export const DEFAULT_FOREVER_START_MONTH = 12
export const DEFAULT_FOREVER_START_DAY = 4
export const DEFAULT_FOREVER_START_DATE = '2026-12-04'

export const DEFAULT_FOREVER_END_YEAR = 2100
export const DEFAULT_FOREVER_END_MONTH = 1
export const DEFAULT_FOREVER_END_DAY = 1

export const FOREVER_ITEM_QUALITY_OPTIONS: Array<{
  name: string
  value: number
}> = [
  { name: 'All Qualities', value: -1 },
  { name: 'Poor', value: 0 },
  { name: 'Common', value: 1 },
  { name: 'Uncommon', value: 2 },
  { name: 'Rare', value: 3 },
  { name: 'Epic', value: 4 },
  { name: 'Legendary', value: 5 },
  { name: 'Artifact', value: 6 },
  { name: 'Heirloom', value: 7 }
]

export interface ForeverPriceGroupCategory {
  item_class: number
  item_subclass: number
  itemQuality?: number
  ilvl?: number
  required_level?: number
}

export interface NormalizedForeverPriceGroupCategory {
  item_class: number
  item_subclass: number
  itemQuality: number
  ilvl: number
  required_level: number
}

export interface ForeverPriceGroup {
  name: string
  item_ids: number[]
  categories: ForeverPriceGroupCategory[]
}

export interface NormalizedForeverPriceGroup {
  name: string
  item_ids: number[]
  categories: NormalizedForeverPriceGroupCategory[]
}

export interface ForeverWeeklyPriceGroupDeltaRequest {
  region: WoWForeverRegion
  start_year: number
  start_month: number
  start_day: number
  end_year?: number
  end_month?: number
  end_day?: number
  daily_data?: boolean
  price_groups: ForeverPriceGroup[]
}

export interface ForeverWeeklyPriceGroupDeltaPayload {
  discord_consent: string
  region: WoWForeverRegion
  start_year: number
  start_month: number
  start_day: number
  end_year: number
  end_month: number
  end_day: number
  daily_data?: boolean
  price_groups: NormalizedForeverPriceGroup[]
}

export interface ForeverWeeklyDataPoint {
  t: number
  p: number | null
  q: number | null
  delta: number | null
  tsmP?: number | null
  tsmQ?: number | null
  saleRate?: number | null
  marketValue?: number | null
  tsmMarketValue?: number | null
  priceDeltaPct?: number | null
  tsmPriceDeltaPct?: number | null
  quantityDeltaPct?: number | null
  salesDeltaPct?: number | null
  marketValueDeltaPct?: number | null
  quantityDays?: number | null
  tsmDays?: number | null
}

export interface ForeverDeltaItemData {
  itemID: number
  itemName: string
  item_class?: number | null
  item_subclass?: number | null
  itemQuality?: number | null
  ilvl?: number | null
  required_level?: number | null
  link?: string
  historicPrice: number | null
  salesPerDay: number | null
  saleRate?: number | null
  marketValue?: number | null
  tsmMarketValue?: number | null
  marketshare: number | null
  weekly_data: ForeverWeeklyDataPoint[]
}

export interface ForeverDeltaGroupData {
  deltas: Record<string, number | null>
  item_names: Record<string, string>
  item_data: Record<string, ForeverDeltaItemData>
}

export type ForeverWeeklyPriceGroupDeltaData = Record<
  string,
  ForeverDeltaGroupData
>

export type ForeverWeeklyPriceGroupDeltaResponse =
  | ForeverWeeklyPriceGroupDeltaData
  | { exception: string }

export interface DateParts {
  year: number
  month: number
  day: number
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value)

export const normalizeForeverRegion = (
  value: unknown
): WoWForeverRegion | null => {
  if (typeof value !== 'string') return null
  const upper = value.trim().toUpperCase()
  if (upper === 'NA' || upper === 'US') return 'NA'
  if (upper === 'EU') return 'EU'
  return null
}

export const getForeverQualityLabel = (quality?: number): string => {
  const effective = quality ?? -1
  const match = FOREVER_ITEM_QUALITY_OPTIONS.find((q) => q.value === effective)
  return match ? match.name : `Quality ${effective}`
}

export const isWildcardForeverCategory = (
  category: ForeverPriceGroupCategory
): boolean => {
  const itemQuality = category.itemQuality ?? -1
  const ilvl = category.ilvl ?? -1
  const requiredLevel = category.required_level ?? -1
  return (
    category.item_class === -1 &&
    category.item_subclass === -1 &&
    itemQuality === -1 &&
    ilvl === -1 &&
    requiredLevel === -1
  )
}

export const normalizeForeverCategory = (
  category: ForeverPriceGroupCategory
): NormalizedForeverPriceGroupCategory => ({
  item_class: category.item_class,
  item_subclass: category.item_subclass,
  itemQuality: category.itemQuality ?? -1,
  ilvl: category.ilvl ?? -1,
  required_level: category.required_level ?? -1
})

export const validateForeverCategory = (
  category: unknown,
  contextLabel = 'Category'
): string | null => {
  if (!isRecord(category)) {
    return `${contextLabel} must be an object`
  }

  const { item_class, item_subclass, itemQuality, ilvl, required_level } =
    category

  if (
    typeof item_class !== 'number' ||
    !Number.isInteger(item_class) ||
    item_class < -1
  ) {
    return `${contextLabel}: item_class must be an integer >= -1`
  }

  if (
    typeof item_subclass !== 'number' ||
    !Number.isInteger(item_subclass) ||
    item_subclass < -1
  ) {
    return `${contextLabel}: item_subclass must be an integer >= -1`
  }

  if (
    itemQuality !== undefined &&
    (typeof itemQuality !== 'number' ||
      !Number.isInteger(itemQuality) ||
      itemQuality < -1 ||
      itemQuality > 7)
  ) {
    return `${contextLabel}: itemQuality must be an integer between -1 and 7`
  }

  if (
    ilvl !== undefined &&
    (typeof ilvl !== 'number' || !Number.isInteger(ilvl) || ilvl < -1)
  ) {
    return `${contextLabel}: ilvl must be an integer >= -1`
  }

  if (
    required_level !== undefined &&
    (typeof required_level !== 'number' ||
      !Number.isInteger(required_level) ||
      required_level < -1)
  ) {
    return `${contextLabel}: required_level must be an integer >= -1`
  }

  const typedCategory: ForeverPriceGroupCategory = {
    item_class,
    item_subclass,
    itemQuality,
    ilvl,
    required_level
  }

  if (isWildcardForeverCategory(typedCategory)) {
    return `${contextLabel}: cannot match all items (at least one filter such as item class, quality, item level, or required level must be set)`
  }

  return null
}

export const validateForeverPriceGroup = (
  group: unknown,
  index?: number
): string | null => {
  const prefix =
    index !== undefined ? `Price group at index ${index}` : 'Price group'

  if (!isRecord(group)) {
    return `${prefix} must be an object`
  }

  if (typeof group.name !== 'string' || !group.name.trim()) {
    return `${prefix} name cannot be empty`
  }

  const trimmedName = group.name.trim()
  if (trimmedName.length > MAX_FOREVER_GROUP_NAME_LENGTH) {
    return `Price group "${trimmedName}" name must be ${MAX_FOREVER_GROUP_NAME_LENGTH} characters or fewer`
  }

  if (!FOREVER_GROUP_NAME_REGEX.test(trimmedName)) {
    return `Price group "${trimmedName}" name can only contain letters, numbers, spaces, hyphens, underscores, periods, commas, apostrophes, and parentheses`
  }

  const itemIds = group.item_ids ?? []
  const categories = group.categories ?? []

  if (!Array.isArray(itemIds)) {
    return `Item IDs in price group "${trimmedName}" must be an array`
  }

  if (!Array.isArray(categories)) {
    return `Categories in price group "${trimmedName}" must be an array`
  }

  if (itemIds.length === 0 && categories.length === 0) {
    return `Price group "${trimmedName}" must have at least one item or category`
  }

  const hasInvalidId = itemIds.some(
    (id) => typeof id !== 'number' || !Number.isInteger(id) || id <= 0
  )
  if (hasInvalidId) {
    return `Price group "${trimmedName}" contains invalid item IDs. All item IDs must be positive integers.`
  }

  for (let i = 0; i < categories.length; i++) {
    const catError = validateForeverCategory(
      categories[i],
      `Category ${i + 1} in price group "${trimmedName}"`
    )
    if (catError) return catError
  }

  return null
}

export const validateForeverPriceGroups = (groups: unknown): string | null => {
  if (!Array.isArray(groups)) {
    return 'Price groups must be an array'
  }

  if (groups.length === 0) {
    return 'Please add at least one price group'
  }

  if (groups.length > MAX_FOREVER_PRICE_GROUPS) {
    return `Maximum of ${MAX_FOREVER_PRICE_GROUPS} price groups allowed`
  }

  const seenNames = new Set<string>()
  for (let i = 0; i < groups.length; i++) {
    const groupError = validateForeverPriceGroup(groups[i], i)
    if (groupError) return groupError

    const name = (groups[i] as ForeverPriceGroup).name.trim()
    if (seenNames.has(name)) {
      return `Duplicate price group name "${name}". Each price group must have a unique name.`
    }
    seenNames.add(name)
  }

  return null
}

export const isValidDateParts = ({ year, month, day }: DateParts): boolean => {
  if (
    !Number.isInteger(year) ||
    !Number.isInteger(month) ||
    !Number.isInteger(day)
  ) {
    return false
  }
  if (year < 2000 || year > 2200 || month < 1 || month > 12 || day < 1) {
    return false
  }
  const date = new Date(Date.UTC(year, month - 1, day))
  return (
    date.getUTCFullYear() === year &&
    date.getUTCMonth() === month - 1 &&
    date.getUTCDate() === day
  )
}

export const parseIsoDateParts = (dateStr: string): DateParts | null => {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateStr.trim())
  if (!match) return null
  const parts: DateParts = {
    year: Number.parseInt(match[1], 10),
    month: Number.parseInt(match[2], 10),
    day: Number.parseInt(match[3], 10)
  }
  return isValidDateParts(parts) ? parts : null
}

export const formatDatePartsToIso = ({ year, month, day }: DateParts): string =>
  `${String(year).padStart(4, '0')}-${String(month).padStart(2, '0')}-${String(
    day
  ).padStart(2, '0')}`

export const isStartAfterEnd = (start: DateParts, end: DateParts): boolean =>
  Date.UTC(start.year, start.month - 1, start.day) >
  Date.UTC(end.year, end.month - 1, end.day)

export const isDefaultEndDate = (parts: DateParts): boolean =>
  parts.year === DEFAULT_FOREVER_END_YEAR &&
  parts.month === DEFAULT_FOREVER_END_MONTH &&
  parts.day === DEFAULT_FOREVER_END_DAY

export const buildForeverDeltaRequestBody = (
  props: ForeverWeeklyPriceGroupDeltaRequest
): ForeverWeeklyPriceGroupDeltaPayload => ({
  discord_consent: WOW_DISCORD_CONSENT,
  region: props.region,
  start_year: props.start_year,
  start_month: props.start_month,
  start_day: props.start_day,
  end_year: props.end_year ?? DEFAULT_FOREVER_END_YEAR,
  end_month: props.end_month ?? DEFAULT_FOREVER_END_MONTH,
  end_day: props.end_day ?? DEFAULT_FOREVER_END_DAY,
  ...(props.daily_data ? { daily_data: true } : {}),
  price_groups: props.price_groups.map((group) => ({
    name: group.name.trim(),
    item_ids: [...group.item_ids],
    categories: group.categories.map(normalizeForeverCategory)
  }))
})

/** Format UTC snapshot timestamp `YYYYMMDD00` (or `YYYYMMDD`) as `YYYY-MM-DD`. */
export const formatForeverTimestamp = (timestamp: string | number): string => {
  const raw = String(timestamp ?? '').trim()
  if (!raw || !/^\d{8,}$/.test(raw)) {
    return ''
  }
  const year = raw.slice(0, 4)
  const month = raw.slice(4, 6)
  const day = raw.slice(6, 8)
  const parts: DateParts = {
    year: Number.parseInt(year, 10),
    month: Number.parseInt(month, 10),
    day: Number.parseInt(day, 10)
  }
  if (!isValidDateParts(parts)) {
    return ''
  }
  return `${year}-${month}-${day}`
}

export const formatForeverPercent = (
  value: number | null | undefined
): string =>
  value != null && Number.isFinite(value) ? `${value.toFixed(2)}%` : 'N/A'

export const formatForeverCount = (value: number | null | undefined): string =>
  value != null && Number.isFinite(value) ? value.toLocaleString() : 'N/A'

export const formatForeverRate = (value: number | null | undefined): string =>
  value != null && Number.isFinite(value) ? value.toFixed(2) : 'N/A'

export const formatForeverMoneyText = (
  value: number | null | undefined
): string =>
  value != null && Number.isFinite(value) ? formatGoldText(value) : 'N/A'

/** Preserve full 4dp copper precision in CSV exports without rounding to whole gold. */
export const formatForeverCsvGold = (
  value: number | null | undefined
): number | '' =>
  value != null && Number.isFinite(value) ? Number(value.toFixed(4)) : ''

export const extractSortedTimestamps = (
  data: ForeverWeeklyPriceGroupDeltaData
): string[] => {
  const timestampSet = new Set<string>()
  Object.values(data).forEach((groupData) => {
    Object.keys(groupData.deltas || {}).forEach((ts) => {
      if (ts) timestampSet.add(ts)
    })
    Object.values(groupData.item_data || {}).forEach((item) => {
      const weeklyData = item.weekly_data || []
      weeklyData.forEach((point) => {
        if (point && point.t != null) {
          timestampSet.add(String(point.t))
        }
      })
    })
  })
  return Array.from(timestampSet).sort((a, b) => a.localeCompare(b))
}

export const filterForeverWeeklyDataByRange = (
  weeklyData: ForeverWeeklyDataPoint[],
  startDate: string,
  endDate: string,
  allTimestamps: string[]
): ForeverWeeklyDataPoint[] => {
  if (
    allTimestamps.length === 0 ||
    (!startDate && !endDate) ||
    (startDate === allTimestamps[0] &&
      endDate === allTimestamps[allTimestamps.length - 1])
  ) {
    return weeklyData
  }
  return weeklyData.filter((point) => {
    const ts = String(point.t)
    return ts >= startDate && ts <= endDate
  })
}

export const getForeverWeekDataForTimestamp = (
  item: ForeverDeltaItemData,
  timestamp: string
): ForeverWeeklyDataPoint | undefined => {
  if (!timestamp || !Array.isArray(item.weekly_data)) return undefined
  return item.weekly_data.find((point) => String(point.t) === timestamp)
}

export const getForeverDatedMarketshare = (
  point: ForeverWeeklyDataPoint | undefined
): number | undefined => {
  if (point?.p == null || point.tsmQ == null) return undefined
  const value = point.p * point.tsmQ
  return Number.isFinite(value) ? value : undefined
}

const isNullableNumber = (value: unknown): value is number | null | undefined =>
  value === undefined ||
  value === null ||
  (typeof value === 'number' && Number.isFinite(value))

const isForeverWeeklyDataPoint = (
  value: unknown
): value is ForeverWeeklyDataPoint => {
  if (!isRecord(value)) return false
  return (
    typeof value.t === 'number' &&
    isNullableNumber(value.p) &&
    isNullableNumber(value.q) &&
    isNullableNumber(value.delta) &&
    isNullableNumber(value.tsmP) &&
    isNullableNumber(value.tsmQ) &&
    isNullableNumber(value.saleRate) &&
    isNullableNumber(value.marketValue) &&
    isNullableNumber(value.tsmMarketValue)
  )
}

const isForeverDeltaItemData = (
  value: unknown
): value is ForeverDeltaItemData => {
  if (!isRecord(value)) return false
  return (
    typeof value.itemID === 'number' &&
    typeof value.itemName === 'string' &&
    isNullableNumber(value.historicPrice) &&
    isNullableNumber(value.salesPerDay) &&
    isNullableNumber(value.saleRate) &&
    isNullableNumber(value.marketValue) &&
    isNullableNumber(value.tsmMarketValue) &&
    isNullableNumber(value.marketshare) &&
    Array.isArray(value.weekly_data) &&
    value.weekly_data.every(isForeverWeeklyDataPoint)
  )
}

const isForeverDeltaGroupData = (
  value: unknown
): value is ForeverDeltaGroupData => {
  if (!isRecord(value)) return false
  if (
    !isRecord(value.deltas) ||
    !isRecord(value.item_names) ||
    !isRecord(value.item_data)
  ) {
    return false
  }
  const deltasValid = Object.values(value.deltas).every(isNullableNumber)
  const namesValid = Object.values(value.item_names).every(
    (name) => typeof name === 'string'
  )
  const itemsValid = Object.values(value.item_data).every(
    isForeverDeltaItemData
  )
  return deltasValid && namesValid && itemsValid
}

export const isForeverWeeklyPriceGroupDeltaResponse = (
  body: unknown
): body is ForeverWeeklyPriceGroupDeltaResponse => {
  if (!isRecord(body)) return false
  if (typeof body.exception === 'string') {
    return true
  }
  const entries = Object.values(body)
  if (entries.length === 0) return false
  return entries.every(isForeverDeltaGroupData)
}

export const isForeverDeltaExceptionResponse = (
  response: ForeverWeeklyPriceGroupDeltaResponse
): response is { exception: string } =>
  typeof (response as Record<string, unknown>).exception === 'string'
