import { renderToString } from 'react-dom/server'
import { describe, expect, it, vi } from 'vitest'
import { Results } from './Results'
import { foreverShortageResultsOptions } from '~/utils/WoWForever/shortageTools'
import type { Prediction } from '~/requests/WoW/ShortagePredictor'

vi.mock('~/redux/useTypedSelector', () => ({
  useTypedSelector: () => ({
    wowRealm: { server: { name: 'Stormrage' }, region: 'US' },
    darkmode: false
  })
}))

const row = (quality: unknown): Prediction => ({
  item_name: 'Test item',
  item_id: 42,
  quality: quality as number,
  current_price: 1,
  current_avg_price: 1,
  current_price_vs_avg_percent: 100,
  current_quantity: 10,
  avg_quantity: 10,
  current_quantity_vs_avg_percent: 100,
  hours_til_shortage: 1,
  quantity_decline_rate_per_hour: 1,
  tsm_avg_price: 1,
  tsm_avg_sale_rate_per_hour: 1,
  chart_p: [],
  chart_q: []
})

describe('shortage futures quality', () => {
  it('shows Forever item qualities on desktop and mobile', () => {
    const html = renderToString(
      <Results
        pageTitle="Forever"
        results={{
          data: [row(1), row('2'), row(3), row(4), row(0), row(null)]
        }}
        options={foreverShortageResultsOptions(() => null)}
      />
    )

    for (const label of [
      'Common',
      'Uncommon',
      'Rare',
      'Epic',
      'Poor',
      'Unknown'
    ]) {
      expect(html.match(new RegExp(`<span>${label}</span>`, 'g'))).toHaveLength(
        2
      )
    }
    expect(html).not.toContain('⭐')
    expect(html).not.toContain('No Quality')
  })

  it('keeps retail crafting stars and the no-quality sentinel', () => {
    const html = renderToString(
      <Results pageTitle="Retail" results={{ data: [row(2), row(4)] }} />
    )

    expect(html.match(/<span>⭐⭐<\/span>/g)).toHaveLength(2)
    expect(html.match(/<span>No Quality<\/span>/g)).toHaveLength(2)
  })
})
