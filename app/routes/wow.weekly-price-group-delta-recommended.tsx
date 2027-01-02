import { useState } from 'react'
import {
  json,
  type LoaderFunctionArgs,
  type MetaFunction
} from '@remix-run/cloudflare'
import { useLoaderData } from '@remix-run/react'
import { getUserSessionData } from '~/sessions.server'
import WeeklyDeltaRegionToggle from '~/components/WoW/WeeklyDeltaRegionToggle'
import Banner from '~/components/Common/Banner'
import {
  patchCycleConfigs,
  specialEventConfigs
} from '~/components/recommended/WoW/WeeklyPriceGroup'

export const meta: MetaFunction = () => {
  return [
    { charset: 'utf-8' },
    {
      title:
        'Saddlebag Exchange: WoW Weekly Price Group Delta Recommended Configurations'
    },
    { name: 'viewport', content: 'width=device-width,initial-scale=1' },
    {
      name: 'description',
      content:
        'Pre-configured weekly price group delta analyses for WoW markets. Track price changes across different item categories and make informed investment decisions.'
    },
    {
      tagName: 'link',
      rel: 'canonical',
      href: 'https://saddlebagexchange.com/wow/weekly-price-group-delta/recommended'
    }
  ]
}

export const loader = async ({ request }: LoaderFunctionArgs) => {
  const session = await getUserSessionData(request)
  return json({ region: session.getWoWSessionData().region })
}

type TabType = 'patch-cycles' | 'special-events'

export default function RecommendedWeeklyPriceGroupDelta() {
  const defaults = useLoaderData<typeof loader>()
  const [region, setRegion] = useState(defaults.region)
  const [activeTab, setActiveTab] = useState<TabType>('patch-cycles')

  const displayedConfigs =
    activeTab === 'patch-cycles' ? patchCycleConfigs : specialEventConfigs

  return (
    <>
      <main className="min-w-0 flex-1">
        <Banner />
        <div className="py-3 sm:py-6">
          <div className="mx-auto w-full max-w-7xl px-3 sm:px-6 lg:px-8">
            <h1 className="text-xl font-semibold leading-tight text-blue-900 dark:text-gray-100 sm:text-2xl">
              Recommended Weekly Price Group Delta Configurations
            </h1>
            <div className="my-4 rounded-xl bg-gray-50 p-3 text-center shadow dark:bg-gray-800 sm:my-8 sm:p-6">
              <p className="mb-3 text-sm leading-relaxed text-gray-700 dark:text-gray-200 sm:text-lg sm:font-medium">
                Analyze World of Warcraft auction house data for multiple
                stackable commodities at once. Visualize price trends, market
                shifts, and economic patterns to inform your long-term
                investments and patch cycle strategies—all in one place.
              </p>
              <div className="flex flex-col items-center gap-3">
                <span className="text-sm text-gray-600 dark:text-gray-300 sm:text-base">
                  <span className="mr-1" role="img" aria-label="database">
                    📊
                  </span>
                  <span className="font-bold">Data Availability:</span> All
                  stackable commodities from{' '}
                  <span className="font-semibold">August 2024</span> onward.
                  Dragonflight stackable commodities from{' '}
                  <span className="font-semibold">January 2023</span> onward.
                </span>
                <WeeklyDeltaRegionToggle region={region} onChange={setRegion} />
                <div className="grid w-full grid-cols-2 gap-2 sm:flex sm:w-auto sm:flex-wrap sm:justify-center sm:gap-4">
                  <a
                    href="https://youtu.be/3wbwoDQ8Flk?si=8XzPhRRivnmdAInl"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex min-h-11 min-w-0 items-center justify-center rounded bg-blue-600 px-2 py-2 text-sm font-semibold text-white shadow transition-colors duration-150 hover:bg-blue-700 sm:px-4 sm:text-base">
                    📺 Watch the Video Guide
                  </a>
                  <a
                    href="https://github.com/ff14-advanced-market-search/saddlebag-with-pockets/wiki/How-to-Use-Price-Group-Deltas"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex min-h-11 min-w-0 items-center justify-center rounded bg-blue-600 px-2 py-2 text-sm font-semibold text-white shadow transition-colors duration-150 hover:bg-blue-700 sm:px-4 sm:text-base">
                    📚 Read the Written Wiki
                  </a>
                </div>
              </div>
            </div>
            <div className="my-4 rounded-lg bg-gray-50 p-3 text-center dark:bg-gray-800 sm:my-8 sm:p-4">
              <p className="text-sm text-gray-600 dark:text-gray-300 sm:text-base">
                Want to create your own custom analysis? Head over to our{' '}
                <a
                  href="/wow/weekly-price-group-delta"
                  className="text-blue-500 hover:text-blue-600 font-medium">
                  Weekly Price Group Delta
                </a>{' '}
                page to start your analysis from scratch.
              </p>
            </div>

            {/* Tab Navigation */}
            <div className="mb-4 flex justify-center sm:mb-8">
              <nav
                className="grid w-full grid-cols-2 gap-2 sm:flex sm:w-auto sm:flex-wrap sm:justify-center sm:gap-4"
                aria-label="Tabs">
                <button
                  type="button"
                  onClick={() => setActiveTab('patch-cycles')}
                  className={`
                    ${
                      activeTab === 'patch-cycles'
                        ? 'bg-blue-600 text-white shadow-lg'
                        : 'bg-gray-200 text-gray-700 hover:bg-gray-300 dark:bg-gray-700 dark:text-gray-300 dark:hover:bg-gray-600'
                    }
                    min-h-11 min-w-0 rounded-lg px-2 py-2 text-sm font-semibold transition-all duration-150 sm:whitespace-nowrap sm:px-6 sm:py-3 sm:text-lg
                  `}
                  aria-current={
                    activeTab === 'patch-cycles' ? 'page' : undefined
                  }>
                  Patch Cycles
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('special-events')}
                  className={`
                    ${
                      activeTab === 'special-events'
                        ? 'bg-blue-600 text-white shadow-lg'
                        : 'bg-gray-200 text-gray-700 hover:bg-gray-300 dark:bg-gray-700 dark:text-gray-300 dark:hover:bg-gray-600'
                    }
                    min-h-11 min-w-0 rounded-lg px-2 py-2 text-sm font-semibold transition-all duration-150 sm:whitespace-nowrap sm:px-6 sm:py-3 sm:text-lg
                  `}
                  aria-current={
                    activeTab === 'special-events' ? 'page' : undefined
                  }>
                  Special Economic Events
                </button>
              </nav>
            </div>

            {/* Tab Content */}
            <div className="not-prose my-4 grid grid-cols-1 gap-3 sm:my-12 sm:grid-cols-2 sm:gap-6 md:grid-cols-1 lg:grid-cols-2">
              {displayedConfigs.map((rec, cardIndex) => (
                <form
                  key={rec.name}
                  method="post"
                  action="/wow/weekly-price-group-delta"
                  className="min-w-0">
                  <input type="hidden" name="region" value={region} />
                  <input
                    type="hidden"
                    name="startYear"
                    value={rec.config.start_year}
                  />
                  <input
                    type="hidden"
                    name="startMonth"
                    value={rec.config.start_month}
                  />
                  <input
                    type="hidden"
                    name="startDay"
                    value={rec.config.start_day}
                  />
                  <input
                    type="hidden"
                    name="endYear"
                    value={rec.config.end_year}
                  />
                  <input
                    type="hidden"
                    name="endMonth"
                    value={rec.config.end_month}
                  />
                  <input
                    type="hidden"
                    name="endDay"
                    value={rec.config.end_day}
                  />
                  <input
                    type="hidden"
                    name="priceGroups"
                    value={JSON.stringify(rec.config.price_groups)}
                  />
                  <button
                    type="submit"
                    aria-label={`Run ${region} analysis for ${rec.name}`}
                    aria-describedby={`delta-preset-description-${cardIndex} delta-preset-groups-${cardIndex}`}
                    className="group flex h-full w-full min-w-0 cursor-pointer flex-col rounded-lg border border-gray-200 bg-white p-4 text-left shadow-sm transition-shadow hover:border-blue-500 hover:shadow-md focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-500 dark:border-gray-700 dark:bg-gray-800 dark:hover:border-blue-400 sm:p-6">
                    <span className="break-words text-base font-semibold text-gray-900 dark:text-gray-100 sm:text-lg">
                      {rec.name}
                    </span>
                    <span
                      id={`delta-preset-description-${cardIndex}`}
                      className="mb-4 mt-2 text-sm text-gray-600 dark:text-gray-300">
                      {rec.description}
                    </span>
                    <span
                      id={`delta-preset-groups-${cardIndex}`}
                      className="mt-auto flex flex-wrap gap-1.5">
                      {rec.config.price_groups.map((group, index) => (
                        <span
                          key={`${group.name}-${index}`}
                          className="max-w-full break-words rounded bg-amber-100 px-2 py-0.5 text-xs font-medium text-amber-900 dark:bg-amber-900/40 dark:text-amber-200">
                          {group.name}
                        </span>
                      ))}
                    </span>
                    <span className="mt-4 self-start text-sm font-semibold text-blue-700 group-hover:underline dark:text-blue-400">
                      Run {region} Analysis →
                    </span>
                  </button>
                </form>
              ))}
            </div>
          </div>
        </div>
      </main>
    </>
  )
}
