import { useState } from 'react'
import type { MetaFunction } from '@remix-run/cloudflare'
import { PageWrapper } from '~/components/Common'
import CodeBlock from '~/components/Common/CodeBlock'
import DebouncedSelectInput from '~/components/Common/DebouncedSelectInput'
import SmallFormContainer from '~/components/form/SmallFormContainer'
import {
  DEFAULT_WOW_FOREVER_SETTINGS,
  getHomeForeverAuctionHouseId,
  WOW_FOREVER_MARKETS
} from '~/utils/WoWForever'
import { wowForeverItemsList } from '~/utils/items/id_to_item'

export const meta: MetaFunction = () => [
  { title: 'WoW Forever Price Alerts | Saddlebag Exchange' },
  {
    name: 'description',
    content: 'Generate WoW Forever auction house price alerts for Discord.'
  }
]

type Alert = {
  itemID: number
  price: number
  desired_state: 'above' | 'below'
}

const fieldClass = 'block w-full rounded border-gray-300 dark:bg-gray-700'
const itemIds = new Map(
  wowForeverItemsList.map(({ label, value }) => [label, Number(value)])
)

export default function ForeverPriceAlerts() {
  const settings = DEFAULT_WOW_FOREVER_SETTINGS
  const [region, setRegion] = useState<string>(settings.region)
  const [auctionHouseId, setAuctionHouseId] = useState(
    getHomeForeverAuctionHouseId(settings.faction, settings.ruleset)
  )
  const [item, setItem] = useState('')
  const [gold, setGold] = useState('')
  const [direction, setDirection] = useState<Alert['desired_state']>('below')
  const [alerts, setAlerts] = useState<(Alert & { label: string })[]>([])
  const [error, setError] = useState('')

  const config = JSON.stringify({
    region,
    auctionHouseId,
    user_auctions: alerts.map(({ itemID, price, desired_state }) => ({
      itemID,
      price,
      desired_state
    }))
  })

  return (
    <PageWrapper>
      <SmallFormContainer
        title="WoW Forever Price Alerts"
        description="Choose an auction house and add the items you want to watch. Enter each threshold in gold, with up to four decimal places."
        error={error}
        buttonTitle="Add alert"
        onClick={(event) => {
          event.preventDefault()
          const itemID = itemIds.get(item)
          const [whole, fractional = ''] = gold.split('.')
          const price = Number(whole + fractional.padEnd(4, '0'))
          if (!itemID) {
            setError('Select a Forever item from the search results.')
            return
          }
          if (
            !/^(?:\d+(?:\.\d{0,4})?|\.\d{1,4})$/.test(gold) ||
            !Number.isSafeInteger(price) ||
            price <= 0
          ) {
            setError(
              'Enter a positive gold price with up to four decimal places.'
            )
            return
          }
          if (alerts.length >= 50) {
            setError('You can add up to 50 alerts.')
            return
          }
          setAlerts([
            ...alerts,
            { itemID, price, desired_state: direction, label: item }
          ])
          setError('')
        }}>
        <div className="space-y-4 px-4 py-2">
          <div className="grid gap-4 sm:grid-cols-2">
            <label>
              Region
              <select
                className={fieldClass}
                value={region}
                onChange={(event) => setRegion(event.target.value)}>
                <option value="NA">North America</option>
                <option value="EU">Europe</option>
              </select>
            </label>
            <label>
              Auction house
              <select
                className={fieldClass}
                value={auctionHouseId}
                onChange={(event) =>
                  setAuctionHouseId(Number(event.target.value))
                }>
                {WOW_FOREVER_MARKETS.map(({ id, label }) => (
                  <option key={id} value={id}>
                    {label}
                  </option>
                ))}
              </select>
            </label>
          </div>
          <DebouncedSelectInput
            id="forever-price-item"
            title="Item"
            placeholder="Search by item name"
            selectOptions={wowForeverItemsList}
            onSelect={setItem}
          />
          <div className="grid gap-4 sm:grid-cols-2">
            <label>
              Notify me when the price goes
              <select
                className={fieldClass}
                value={direction}
                onChange={(event) =>
                  setDirection(
                    event.target.value === 'above' ? 'above' : 'below'
                  )
                }>
                <option value="below">Below</option>
                <option value="above">Above</option>
              </select>
            </label>
            <label>
              Price (gold)
              <input
                className={fieldClass}
                inputMode="decimal"
                value={gold}
                onChange={(event) => setGold(event.target.value)}
              />
            </label>
          </div>
          {alerts.length > 0 && (
            <ul className="divide-y divide-gray-300 dark:divide-gray-600">
              {alerts.map(({ label, desired_state, price }, index) => (
                <li
                  key={index}
                  className="flex items-center justify-between gap-3 py-2">
                  <span>
                    {label} · {desired_state} {price / 10000}g
                  </span>
                  <button
                    type="button"
                    className="text-blue-700 underline dark:text-blue-300"
                    aria-label={`Remove ${label} alert`}
                    onClick={() => {
                      setAlerts(alerts.filter((_, i) => i !== index))
                      setError('')
                    }}>
                    Remove
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </SmallFormContainer>
      {alerts.length > 0 && (
        <CodeBlock
          codeString={config}
          title="Alert JSON"
          buttonTitle="Copy JSON">
          <p className="mb-3">
            In the{' '}
            <a
              className="underline"
              href="https://discord.gg/saddlebag-exchange-973380473281724476">
              Saddlebag Exchange Discord
            </a>
            , run <code>/wow forever-price-register</code> and paste this JSON.
            Run the same command to replace your alerts or{' '}
            <code>/wow forever-price-unregister</code> to stop them. For webhook
            delivery from your own computer, follow the{' '}
            <a
              className="underline"
              href="https://github.com/ff14-advanced-market-search/local-aetheryte#wow-forever-price-alerts">
              local script setup
            </a>
            .
          </p>
        </CodeBlock>
      )}
    </PageWrapper>
  )
}
