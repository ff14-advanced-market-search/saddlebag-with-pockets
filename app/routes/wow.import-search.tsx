import type {
  ActionFunctionArgs,
  LoaderFunctionArgs,
  MetaFunction
} from '@remix-run/cloudflare'
import { json } from '@remix-run/cloudflare'
import {
  Link,
  useActionData,
  useLoaderData,
  useNavigation
} from '@remix-run/react'
import { useState } from 'react'
import { z } from 'zod'
import { PageWrapper, Title } from '~/components/Common'
import {
  getDiscordSessionData,
  requireDiscordTier
} from '~/components/Common/DiscordSessionLoader.server'
import PremiumPaywall from '~/components/Common/PremiumPaywall'
import { InputWithLabel } from '~/components/form/InputWithLabel'
import Select from '~/components/form/select'
import SmallFormContainer from '~/components/form/SmallFormContainer'
import { RegionRadioGroup } from '~/components/form/WoW/RegionRadioGroup'
import type { ColumnList } from '~/components/types'
import SmallTable from '~/components/WoWResults/FullScan/SmallTable'
import { searchWoWImports } from '~/requests/WoW/ImportSearch.server'
import type { ImportItem } from '~/requests/WoW/ImportSearch.server'
import { getUserSessionData } from '~/sessions.server'
import { formatGoldText } from '~/utils/WoW/formatGold'
import { itemClasses } from '~/utils/WoWFilters/itemClasses'
import { findWoWServersIdByName } from '~/utils/WoWServers'

const description =
  'Find items to buy on other realms and resell on your home realm.'
const sortOptions = [
  { value: 'profitAmount', label: 'Estimated profit' },
  { value: 'profitROI', label: 'Return on investment' },
  { value: 'salesPerDay', label: 'Sales per day' },
  { value: 'lowestPrice', label: 'Lowest buy price' }
] as const

const numberFields = [
  {
    name: 'ROI',
    label: 'Minimum return on investment (%)',
    defaultValue: 25,
    max: 93
  },
  { name: 'profitAmount', label: 'Minimum profit (gold)', defaultValue: 1000 },
  {
    name: 'maxPurchasePrice',
    label: 'Maximum buy price (gold)',
    defaultValue: 200000
  },
  {
    name: 'salesPerDay',
    label: 'Minimum sales per day',
    defaultValue: 2,
    step: 'any'
  },
  {
    name: 'avgPrice',
    label: 'Minimum average TSM price (gold)',
    defaultValue: 1000
  }
]

const fieldLabels: Record<string, string> = {
  ...Object.fromEntries(numberFields.map(({ name, label }) => [name, label])),
  realm: 'Home realm',
  region: 'Region',
  sortBy: 'Sort results by',
  includeCategories: 'Included categories',
  excludeCategories: 'Excluded categories'
}

const numericInput = z
  .string()
  .trim()
  .min(1)
  .pipe(z.coerce.number().finite().min(0).max(1000000000))
const integerInput = numericInput.refine(
  Number.isInteger,
  'Must be a whole number'
)
const categoriesInput = z
  .array(
    z.coerce
      .number()
      .refine((value) =>
        itemClasses.some(({ value: category }) => value === category)
      )
  )
  .transform((values) => [...new Set(values)])

const validateInput = z.object({
  region: z.enum(['NA', 'EU']),
  realm: z.string().min(1),
  ROI: integerInput.refine((value) => value < 94, 'Must be at most 93'),
  profitAmount: integerInput,
  maxPurchasePrice: integerInput,
  salesPerDay: numericInput,
  avgPrice: integerInput,
  sortBy: z.enum(['profitAmount', 'profitROI', 'salesPerDay', 'lowestPrice']),
  includeCategories: categoriesInput,
  excludeCategories: categoriesInput,
  petsOnly: z.boolean()
})

const privateHeaders = { 'Cache-Control': 'private, no-store' }

export const meta: MetaFunction = () => [
  { title: 'Saddlebag Exchange: WoW Import Search' },
  { name: 'viewport', content: 'width=device-width,initial-scale=1' },
  { name: 'description', content: description },
  {
    tagName: 'link',
    rel: 'canonical',
    href: 'https://saddlebagexchange.com/wow/import-search'
  }
]

export const loader = async ({ request, context }: LoaderFunctionArgs) => {
  const session = await getUserSessionData(request)
  return json(
    {
      ...(await getDiscordSessionData(request, context)),
      ...session.getWoWSessionData()
    },
    { headers: privateHeaders }
  )
}

export const action = async ({ request, context }: ActionFunctionArgs) => {
  const access = await requireDiscordTier(request, context)
  if (access.needsRefresh) {
    return json(
      { error: 'Refresh your Discord roles to continue.' },
      { status: 403, headers: privateHeaders }
    )
  }

  const form = await request.formData()
  const input = validateInput.safeParse({
    ...Object.fromEntries(form),
    includeCategories: form.getAll('includeCategories'),
    excludeCategories: form.getAll('excludeCategories'),
    petsOnly: form.get('petsOnly') === 'on'
  })
  if (!input.success) {
    return json(
      {
        error: input.error.issues
          .map(({ path, message }) => `${fieldLabels[path[0]]}: ${message}`)
          .join('. ')
      },
      { status: 400, headers: privateHeaders }
    )
  }

  const { realm, ...filters } = input.data
  const homeRealm = findWoWServersIdByName(realm, filters.region).find(
    ({ name }) => name === realm
  )
  if (!homeRealm) {
    return json(
      { error: 'Choose a home realm in the selected region.' },
      { status: 400, headers: privateHeaders }
    )
  }

  try {
    const items = await searchWoWImports({
      ...filters,
      homeRealmID: homeRealm.id
    })
    return json(
      { items, sortBy: filters.sortBy, homeRealm: realm },
      { headers: privateHeaders }
    )
  } catch {
    return json(
      { error: 'The import search is unavailable. Please try again later.' },
      { status: 502, headers: privateHeaders }
    )
  }
}

const goldColumn = (
  columnId: 'lowestPrice' | 'minPrice' | 'avgPriceTSM' | 'profitAmount',
  header: string
): ColumnList<ImportItem> => ({
  columnId,
  header,
  accessor: ({ row }) => <span>{formatGoldText(row[columnId])}</span>
})

const columns: ColumnList<ImportItem>[] = [
  {
    columnId: 'itemName',
    header: 'Item',
    accessor: ({ row }) => (
      <Link
        to={row.link.slice('https://saddlebagexchange.com'.length)}
        className="text-blue-700 underline dark:text-blue-300">
        {row.itemName}
      </Link>
    )
  },
  { columnId: 'lowestPriceRealmName', header: 'Buy realm' },
  goldColumn('lowestPrice', 'Buy price'),
  goldColumn('minPrice', 'Home realm price'),
  goldColumn('avgPriceTSM', 'Average TSM price'),
  goldColumn('profitAmount', 'Estimated profit'),
  {
    columnId: 'ROI',
    header: 'ROI',
    accessor: ({ row }) => <span>{row.ROI}%</span>
  },
  { columnId: 'salesPerDay', header: 'Sales per day' }
]

export default function WoWImportSearch() {
  const loaderData = useLoaderData<typeof loader>()
  const [region, setRegion] = useState(loaderData.region)
  const result = useActionData<typeof action>()
  const isSearching = useNavigation().state !== 'idle'
  const realms = findWoWServersIdByName('', region).map(({ name }) => ({
    label: name,
    value: name
  }))
  const defaultRealm =
    region === loaderData.region ? loaderData.server.name : realms[0]?.value

  return (
    <PageWrapper>
      <Title title="WoW Import Search" className="mx-auto max-w-4xl px-4" />
      <p className="mx-auto max-w-4xl px-4 pb-3 dark:text-gray-300">
        {description}
      </p>
      <PremiumPaywall loaderData={loaderData}>
        <SmallFormContainer
          onClick={(event) => {
            if (isSearching) event.preventDefault()
          }}
          error={result && 'error' in result ? result.error : undefined}
          loading={isSearching}
          disabled={isSearching}>
          <div className="grid gap-x-6 pt-3 md:grid-cols-2">
            <div>
              <RegionRadioGroup defaultChecked={region} onChange={setRegion} />
              <Select
                key={region}
                id="import-home-realm"
                name="realm"
                title="Home realm"
                defaultValue={defaultRealm}
                options={realms}
              />
              <Select
                id="import-sort"
                name="sortBy"
                title="Sort results by"
                options={[...sortOptions]}
              />
              <label className="flex items-center gap-2 py-2 dark:text-gray-100">
                <input name="petsOnly" type="checkbox" /> Battle pets only
              </label>
            </div>
            <div>
              {numberFields.map(({ name, label, defaultValue, max, step }) => (
                <InputWithLabel
                  key={name}
                  name={name}
                  labelTitle={label}
                  type="number"
                  defaultValue={defaultValue}
                  min={0}
                  max={max}
                  step={step}
                  required
                />
              ))}
            </div>
          </div>
          <details className="mt-4 dark:text-gray-100">
            <summary className="cursor-pointer">Item categories</summary>
            <div className="grid gap-4 py-2 sm:grid-cols-2">
              {[
                {
                  name: 'includeCategories',
                  label: 'Include only selected categories'
                },
                {
                  name: 'excludeCategories',
                  label: 'Exclude selected categories'
                }
              ].map(({ name, label }) => (
                <fieldset key={name}>
                  <legend className="font-medium">{label}</legend>
                  {itemClasses.map(({ name: category, value }) => (
                    <label key={value} className="flex items-center gap-2 py-1">
                      <input name={name} type="checkbox" value={value} />{' '}
                      {category}
                    </label>
                  ))}
                </fieldset>
              ))}
            </div>
          </details>
        </SmallFormContainer>
        {!isSearching &&
          result &&
          'items' in result &&
          (result.items.length ? (
            <ImportResults
              items={result.items}
              homeRealm={result.homeRealm}
              sortBy={result.sortBy}
            />
          ) : (
            <p
              role="status"
              className="mx-auto max-w-4xl p-4 dark:text-gray-100">
              No import opportunities matched these filters.
            </p>
          ))}
      </PremiumPaywall>
    </PageWrapper>
  )
}

function ImportResults({
  items,
  homeRealm,
  sortBy
}: {
  items: ImportItem[]
  homeRealm: string
  sortBy: 'profitAmount' | 'profitROI' | 'salesPerDay' | 'lowestPrice'
}) {
  const sortColumnId = sortBy === 'profitROI' ? 'ROI' : sortBy
  const sortColumn = columns.find(({ columnId }) => columnId === sortColumnId)

  return (
    <SmallTable
      data={items}
      title={`Import opportunities for ${homeRealm}`}
      columnList={columns}
      mobileColumnList={[...columns.slice(0, 2), sortColumn ?? columns[2]]}
      columnSelectOptions={columns.slice(2).map(({ columnId }) => columnId)}
      sortingOrder={[{ id: sortColumnId, desc: sortBy !== 'lowestPrice' }]}
    />
  )
}
