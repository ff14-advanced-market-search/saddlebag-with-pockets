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

  const handleRunAnalysis = (
    rec: (typeof patchCycleConfigs)[0] | (typeof specialEventConfigs)[0]
  ) => {
    const form = document.createElement('form')
    form.method = 'POST'
    form.action = '/wow/weekly-price-group-delta'

    const addField = (name: string, value: string) => {
      const input = document.createElement('input')
      input.type = 'hidden'
      input.name = name
      input.value = value
      form.appendChild(input)
    }

    addField('region', region)
    addField('startYear', rec.config.start_year.toString())
    addField('startMonth', rec.config.start_month.toString())
    addField('startDay', rec.config.start_day.toString())
    addField('endYear', rec.config.end_year.toString())
    addField('endMonth', rec.config.end_month.toString())
    addField('endDay', rec.config.end_day.toString())
    addField('priceGroups', JSON.stringify(rec.config.price_groups))

    document.body.appendChild(form)
    form.submit()
  }

  const displayedConfigs =
    activeTab === 'patch-cycles' ? patchCycleConfigs : specialEventConfigs

  return (
    <>
      <main className="flex-1">
        <Banner />
        <div className="py-6">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 md:px-8">
            <h1 className="text-2xl font-semibold text-blue-900 dark:text-gray-100">
              Recommended Weekly Price Group Delta Configurations
            </h1>
            <div className="text-center my-8 p-6 bg-gray-50 dark:bg-gray-800 rounded-xl shadow">
              <p className="text-lg text-gray-700 dark:text-gray-200 font-medium mb-3">
                Analyze World of Warcraft auction house data for multiple
                stackable commodities at once. Visualize price trends, market
                shifts, and economic patterns to inform your long-term
                investments and patch cycle strategies—all in one place.
              </p>
              <div className="flex flex-col items-center gap-2">
                <span className="inline-block text-base text-gray-600 dark:text-gray-300 font-semibold">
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
                <div className="flex flex-wrap justify-center gap-4">
                  <a
                    href="https://youtu.be/3wbwoDQ8Flk?si=8XzPhRRivnmdAInl"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-block mt-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded font-semibold shadow transition-colors duration-150">
                    📺 Watch the Video Guide
                  </a>
                  <a
                    href="https://github.com/ff14-advanced-market-search/saddlebag-with-pockets/wiki/How-to-Use-Price-Group-Deltas"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-block mt-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded font-semibold shadow transition-colors duration-150">
                    📚 Read the Written Wiki
                  </a>
                </div>
              </div>
            </div>
            <div className="text-center my-8 p-4 bg-gray-50 dark:bg-gray-800 rounded-lg">
              <p className="text-gray-600 dark:text-gray-300 mb-2">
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
            <div className="flex justify-center mb-8">
              <nav
                className="flex flex-wrap justify-center gap-4"
                aria-label="Tabs">
                <button
                  onClick={() => setActiveTab('patch-cycles')}
                  className={`
                    ${
                      activeTab === 'patch-cycles'
                        ? 'bg-blue-600 text-white shadow-lg'
                        : 'bg-gray-200 text-gray-700 hover:bg-gray-300 dark:bg-gray-700 dark:text-gray-300 dark:hover:bg-gray-600'
                    }
                    whitespace-nowrap py-3 px-6 rounded-lg font-semibold text-lg transition-all duration-150
                  `}
                  aria-current={
                    activeTab === 'patch-cycles' ? 'page' : undefined
                  }>
                  Patch Cycles
                </button>
                <button
                  onClick={() => setActiveTab('special-events')}
                  className={`
                    ${
                      activeTab === 'special-events'
                        ? 'bg-blue-600 text-white shadow-lg'
                        : 'bg-gray-200 text-gray-700 hover:bg-gray-300 dark:bg-gray-700 dark:text-gray-300 dark:hover:bg-gray-600'
                    }
                    whitespace-nowrap py-3 px-6 rounded-lg font-semibold text-lg transition-all duration-150
                  `}
                  aria-current={
                    activeTab === 'special-events' ? 'page' : undefined
                  }>
                  Special Economic Events
                </button>
              </nav>
            </div>

            {/* Tab Content */}
            <div className="not-prose my-12 grid grid-cols-1 gap-6 sm:grid-cols-2">
              {displayedConfigs.map((rec) => (
                <article
                  key={rec.name}
                  className="flex flex-col rounded-lg border border-gray-200 bg-white p-6 shadow-sm dark:border-gray-700 dark:bg-gray-800">
                  <h2 className="text-lg font-semibold text-gray-900 dark:text-gray-100">
                    {rec.name}
                  </h2>
                  <p className="mb-4 mt-2 text-sm text-gray-600 dark:text-gray-300">
                    {rec.description}
                  </p>
                  <ul
                    aria-label="Price groups"
                    className="mt-auto flex flex-wrap gap-1.5">
                    {rec.config.price_groups.map((group, index) => (
                      <li
                        key={`${group.name}-${index}`}
                        className="rounded bg-amber-100 px-2 py-0.5 text-xs font-medium text-amber-900 dark:bg-amber-900/40 dark:text-amber-200">
                        {group.name}
                      </li>
                    ))}
                  </ul>
                  <button
                    type="button"
                    aria-label={`Run ${region} analysis for ${rec.name}`}
                    onClick={() => handleRunAnalysis(rec)}
                    className="mt-4 self-start text-sm font-semibold text-blue-700 hover:underline dark:text-blue-400">
                    Run {region} Analysis →
                  </button>
                </article>
              ))}
            </div>
          </div>
        </div>
      </main>
    </>
  )
}
