import type { LoaderFunction, MetaFunction } from '@remix-run/cloudflare'
import { json } from '@remix-run/cloudflare'
import { Form, Link, useLoaderData, useNavigation } from '@remix-run/react'
import { useState } from 'react'
import Banner from '~/components/Common/Banner'
import { getUserSessionData } from '~/sessions.server'
import type { WoWForeverRegion } from '~/utils/WoWForever'
import {
  foreverRaidConsumablePresets,
  foreverTradeGoodsPresets,
  type ForeverWeeklyPriceGroupPreset
} from '~/utils/WoWForever/weeklyPriceGroupPresets'

export const meta: MetaFunction = () => {
  return [
    { charset: 'utf-8' },
    {
      title:
        'Saddlebag Exchange: WoW Forever Weekly Price Group Delta Recommended Configurations'
    },
    { name: 'viewport', content: 'width=device-width,initial-scale=1' },
    {
      name: 'description',
      content:
        'Pre-configured Classic WoW Forever weekly price group delta analyses for Herbs, Bars & Ore, Cloth & Leather, Raid Flasks & Potions, and Endgame Materials.'
    },
    {
      tagName: 'link',
      rel: 'canonical',
      href: 'https://saddlebagexchange.com/wow-forever/weekly-price-group-delta-recommended'
    }
  ]
}

export const loader: LoaderFunction = async ({ request }) => {
  const session = await getUserSessionData(request)
  const { region } = session.getWoWForeverSessionData()
  return json<{ region: WoWForeverRegion }>({ region })
}

type TabType = 'trade-goods' | 'raid-consumables'

export default function RecommendedForeverWeeklyPriceGroupDelta() {
  const { region: initialRegion } = useLoaderData<{
    region: WoWForeverRegion
  }>()
  const navigation = useNavigation()
  const [activeTab, setActiveTab] = useState<TabType>('trade-goods')
  const [region, setRegion] = useState<WoWForeverRegion>(initialRegion)

  const displayedPresets: ForeverWeeklyPriceGroupPreset[] =
    activeTab === 'trade-goods'
      ? foreverTradeGoodsPresets
      : foreverRaidConsumablePresets

  const isSubmitting = navigation.state === 'submitting'

  return (
    <main className="flex-1">
      <Banner />
      <div className="py-6">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 md:px-8">
          <h1 className="text-2xl font-semibold text-blue-900 dark:text-gray-100">
            Recommended WoW Forever Weekly Price Group Delta Configurations
          </h1>

          <div className="text-center my-8 p-6 bg-gray-50 dark:bg-gray-800 rounded-xl shadow">
            <p className="text-lg text-gray-700 dark:text-gray-200 font-medium mb-3">
              Compare weekly price trends across Classic WoW Forever herbs,
              bars, leather, cloth, raid flasks, protection potions, and endgame
              crafting materials with full copper precision.
            </p>
            <div className="flex flex-col items-center gap-3">
              <p className="text-sm text-gray-600 dark:text-gray-300">
                <span className="font-semibold">Data Availability:</span>{' '}
                Tracking WoW Forever auction house snapshots starting{' '}
                <span className="font-semibold">November 2026</span> onward
                (Sunday 00:00 UTC weekly buckets).
              </p>

              <div className="flex items-center gap-2">
                <span className="text-sm font-medium text-gray-700 dark:text-gray-200">
                  Region:
                </span>
                {(['NA', 'EU'] as WoWForeverRegion[]).map((option) => (
                  <button
                    key={option}
                    type="button"
                    onClick={() => setRegion(option)}
                    className={`px-3 py-1 rounded-md text-sm font-medium transition-colors ${
                      region === option
                        ? 'bg-blue-600 text-white shadow'
                        : 'bg-white dark:bg-gray-700 text-gray-700 dark:text-gray-200 border border-gray-300 dark:border-gray-600 hover:bg-gray-100 dark:hover:bg-gray-600'
                    }`}>
                    {option === 'NA' ? 'North America (NA)' : 'Europe (EU)'}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="text-center my-6 p-4 bg-gray-50 dark:bg-gray-800 rounded-lg">
            <p className="text-gray-600 dark:text-gray-300">
              Want to build your own custom Classic item groups? Head over to
              the{' '}
              <Link
                to={`/wow-forever/weekly-price-group-delta?region=${region}`}
                className="text-blue-500 hover:text-blue-600 font-medium underline">
                WoW Forever Weekly Price Group Delta
              </Link>{' '}
              builder.
            </p>
          </div>

          <div className="flex justify-center mb-6">
            <div className="inline-flex rounded-lg border border-gray-200 dark:border-gray-700 bg-gray-100 dark:bg-gray-800 p-1">
              <button
                type="button"
                onClick={() => setActiveTab('trade-goods')}
                className={`px-6 py-2 rounded-md text-sm font-medium transition-colors duration-200 ${
                  activeTab === 'trade-goods'
                    ? 'bg-blue-600 text-white shadow-sm'
                    : 'text-gray-700 dark:text-gray-300 hover:text-gray-900 dark:hover:text-white'
                }`}>
                Trade Goods & Materials
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('raid-consumables')}
                className={`px-6 py-2 rounded-md text-sm font-medium transition-colors duration-200 ${
                  activeTab === 'raid-consumables'
                    ? 'bg-blue-600 text-white shadow-sm'
                    : 'text-gray-700 dark:text-gray-300 hover:text-gray-900 dark:hover:text-white'
                }`}>
                Raid & Consumables
              </button>
            </div>
          </div>

          <div className="not-prose my-8 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {displayedPresets.map((preset) => (
              <Form
                key={preset.id}
                method="post"
                action="/wow-forever/weekly-price-group-delta"
                className="h-full">
                <input type="hidden" name="region" value={region} />
                <input
                  type="hidden"
                  name="startYear"
                  value={preset.config.start_year}
                />
                <input
                  type="hidden"
                  name="startMonth"
                  value={preset.config.start_month}
                />
                <input
                  type="hidden"
                  name="startDay"
                  value={preset.config.start_day}
                />
                <input
                  type="hidden"
                  name="endYear"
                  value={preset.config.end_year ?? ''}
                />
                <input
                  type="hidden"
                  name="endMonth"
                  value={preset.config.end_month ?? ''}
                />
                <input
                  type="hidden"
                  name="endDay"
                  value={preset.config.end_day ?? ''}
                />
                <input
                  type="hidden"
                  name="priceGroups"
                  value={JSON.stringify(preset.config.price_groups)}
                />

                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="w-full h-full flex flex-col justify-between text-left bg-white dark:bg-gray-800 rounded-lg shadow-md p-6 hover:shadow-lg transition-shadow duration-200 border border-gray-200 dark:border-gray-700 disabled:opacity-60">
                  <div>
                    <h2 className="text-xl font-semibold text-gray-900 dark:text-gray-100 mb-2">
                      {preset.name}
                    </h2>
                    <p className="text-sm text-gray-600 dark:text-gray-300 mb-4">
                      {preset.description}
                    </p>
                  </div>

                  <div>
                    <div className="flex flex-wrap gap-1.5 mb-3">
                      {preset.config.price_groups.map((group) => (
                        <span
                          key={group.name}
                          className="inline-block px-2 py-0.5 text-xs rounded bg-amber-100 dark:bg-amber-900/40 text-amber-900 dark:text-amber-200">
                          {group.name}
                        </span>
                      ))}
                    </div>
                    <span className="text-xs font-medium text-blue-600 dark:text-blue-400">
                      Run {region} Analysis →
                    </span>
                  </div>
                </button>
              </Form>
            ))}
          </div>
        </div>
      </div>
    </main>
  )
}
