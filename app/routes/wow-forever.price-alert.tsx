import { useLoaderData } from '@remix-run/react'
import { PageWrapper } from '~/components/Common'
import SmallFormContainer from '~/components/form/SmallFormContainer'
import type { LoaderFunction, MetaFunction } from '@remix-run/cloudflare'
import { json } from '@remix-run/cloudflare'
import { useState } from 'react'
import { InputWithLabel } from '~/components/form/InputWithLabel'
import Label from '~/components/form/Label'
import CodeBlock from '~/components/Common/CodeBlock'
import { getUserSessionData } from '~/sessions.server'
import DebouncedSelectInput from '~/components/Common/DebouncedSelectInput'
import { wowForeverItemsList } from '~/utils/items/id_to_item'
import {
  getHomeForeverAuctionHouseId,
  WOW_FOREVER_MARKETS,
  type WoWForeverRegion
} from '~/utils/WoWForever'

interface Auction {
  itemID: number
  price: number
  desired_state: 'above' | 'below'
}

const getInputString = (
  region: WoWForeverRegion,
  auctionHouseId: number,
  auctions: Auction[]
) =>
  `{\n  "region": "${region}",\n  "auctionHouseId": ${auctionHouseId},\n  "user_auctions": [${auctions
    .map((auction) => `\n    ${JSON.stringify(auction)}`)
    .join(',')}\n  ]\n}`

// Overwrite default meta in the root.tsx
export const meta: MetaFunction = () => {
  return [
    { charset: 'utf-8' },
    { title: 'Saddlebag Exchange: WoW Forever Price Sniper' },
    { name: 'viewport', content: 'width=device-width,initial-scale=1' },
    {
      name: 'description',
      content:
        'Generate data for Saddlebag Exchange discord bot WoW Forever price sniper alerts'
    },
    {
      tagName: 'link',
      rel: 'canonical',
      href: 'https://saddlebagexchange.com/wow-forever/price-alert'
    }
  ]
}

export const loader: LoaderFunction = async ({ request }) => {
  const { getWoWForeverSessionData } = await getUserSessionData(request)
  const { region, faction, ruleset } = getWoWForeverSessionData()
  return json({
    region,
    auctionHouseId: getHomeForeverAuctionHouseId(faction, ruleset)
  })
}

type LoaderData = { region: WoWForeverRegion; auctionHouseId: number }

const Index = () => {
  const defaults = useLoaderData<LoaderData>()
  const [region, setRegion] = useState(defaults.region)
  const [auctionHouseId, setAuctionHouseId] = useState(defaults.auctionHouseId)
  const [auctions, setAuctions] = useState<Auction[]>([])
  const [formState, setFormState] = useState<Auction | null>(null)
  const [error, setError] = useState<string>()

  const handleInputChange = (name: string) => {
    setError(undefined)
    const item = wowForeverItemsList.find(({ label }) => label === name)
    setFormState(
      item
        ? { itemID: Number(item.value), price: 1000, desired_state: 'below' }
        : null
    )
  }

  return (
    <PageWrapper>
      <>
        <SmallFormContainer
          title="WoW Forever price alert input generator"
          description={
            <>
              <span className="dark:text-gray-200">
                Pick a list of your favorite World of Warcraft items for price
                alerts. Then join the{' '}
                <a
                  href="https://discord.gg/saddlebag-exchange-973380473281724476"
                  target="_blank"
                  rel="noreferrer"
                  className="text-blue-500 dark:text-blue-300 hover:underline">
                  Saddlebag Exchange Discord Server
                </a>{' '}
                to use this list in for our{' '}
                <a
                  href="https://github.com/ff14-advanced-market-search/saddlebag-with-pockets/wiki/WoW-discord-price-sniper-and-spike-alerts"
                  target="_blank"
                  rel="noreferrer"
                  className="text-blue-500 dark:text-blue-300 hover:underline">
                  Price Sniper and Price Spike Discord Alerts.
                </a>{' '}
              </span>
            </>
          }
          error={error}
          onClick={(e) => {
            e.preventDefault()
            if (!formState) {
              setError('No item selected')
              return
            }

            const price = Math.round(formState.price * 10000)
            if (!Number.isSafeInteger(price) || price <= 0) {
              setError('Enter a positive gold price')
              return
            }
            if (auctions.length >= 50) {
              setError('You can add up to 50 alerts')
              return
            }

            setAuctions([...auctions, { ...formState, price }])
            setFormState(null)
            setError(undefined)
          }}
          buttonTitle="Add">
          <>
            <div className="px-4">
              <DebouncedSelectInput
                id="wow-item-search"
                title="Search for item by name"
                tooltip="Select items to generate an alert for"
                placeholder="Search for items..."
                label="Item"
                selectOptions={wowForeverItemsList}
                onSelect={handleInputChange}
              />
            </div>
            {formState && (
              <div className="sm:px-4">
                <InputWithLabel
                  labelTitle="Price to alert on"
                  type="number"
                  inputTag="Gold"
                  min={0.0001}
                  step={0.0001}
                  value={Number.isNaN(formState.price) ? '' : formState.price}
                  onChange={(event) => {
                    setFormState({
                      ...formState,
                      price: parseFloat(event.target.value)
                    })
                  }}
                />
                <fieldset className="my-2">
                  <legend>Alert when price is:</legend>
                  {(['below', 'above'] as const).map((direction) => (
                    <Label key={direction} htmlFor={`radio-${direction}`}>
                      <input
                        id={`radio-${direction}`}
                        type="radio"
                        value={direction}
                        name="alertOn"
                        checked={formState.desired_state === direction}
                        onChange={() =>
                          setFormState({
                            ...formState,
                            desired_state: direction
                          })
                        }
                      />{' '}
                      {direction === 'below' ? 'Below' : 'Above'}{' '}
                      {formState.price.toLocaleString(undefined, {
                        maximumFractionDigits: 4
                      })}{' '}
                      Gold
                    </Label>
                  ))}
                </fieldset>
              </div>
            )}
          </>
        </SmallFormContainer>
        <div className="max-w-4xl mx-auto px-4">
          <CodeBlock
            title="Input for price alerts"
            buttonTitle="Copy"
            codeString={getInputString(region, auctionHouseId, auctions)}
            onClick={() => alert('Copied to clipboard!')}>
            <div className="mb-1">
              <p className="italic text-sm text-blue-900 py-2 dark:text-gray-100">
                For the discord bot, use the command{' '}
                <b>'/wow forever-price-register'</b>! To stop alerts, use{' '}
                <b>'/wow forever-price-unregister'</b>.
              </p>
              <div className="flex flex-wrap gap-4">
                <Label>
                  Region{' '}
                  <select
                    className="rounded border-gray-300 dark:bg-gray-700"
                    value={region}
                    onChange={(event) =>
                      setRegion(event.target.value === 'EU' ? 'EU' : 'NA')
                    }>
                    <option value="NA">North America</option>
                    <option value="EU">Europe</option>
                  </select>
                </Label>
                <Label>
                  Auction house{' '}
                  <select
                    className="rounded border-gray-300 dark:bg-gray-700"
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
                </Label>
              </div>
            </div>
          </CodeBlock>
        </div>
      </>
    </PageWrapper>
  )
}

export default Index
