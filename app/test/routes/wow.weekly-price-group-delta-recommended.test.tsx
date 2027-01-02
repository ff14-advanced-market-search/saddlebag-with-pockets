import { renderToStaticMarkup } from 'react-dom/server'
import { expect, test, vi } from 'vitest'
import RecommendedWeeklyPriceGroupDelta from '~/routes/wow.weekly-price-group-delta-recommended'
import { patchCycleConfigs } from '~/components/recommended/WoW/WeeklyPriceGroup'

let mockedRegion: 'NA' | 'EU' = 'NA'

vi.mock('@remix-run/react', () => ({
  useLoaderData: () => ({ region: mockedRegion })
}))

vi.mock('~/sessions.server', () => ({
  getUserSessionData: vi.fn()
}))

test.each(['NA', 'EU'] as const)(
  'renders each recommended %s preset as a full-card POST button',
  (region) => {
    mockedRegion = region

    const html = renderToStaticMarkup(<RecommendedWeeklyPriceGroupDelta />)
    const forms = html.match(/<form\b[^>]*>[\s\S]*?<\/form>/g) ?? []
    expect(forms).toHaveLength(patchCycleConfigs.length)

    patchCycleConfigs.forEach((preset, index) => {
      const form = forms[index]
      expect(form).toContain('method="post"')
      expect(form).toContain('action="/wow/weekly-price-group-delta"')

      const fields = {
        region,
        startYear: preset.config.start_year,
        startMonth: preset.config.start_month,
        startDay: preset.config.start_day,
        endYear: preset.config.end_year,
        endMonth: preset.config.end_month,
        endDay: preset.config.end_day,
        priceGroups: JSON.stringify(preset.config.price_groups)
      }

      for (const [name, value] of Object.entries(fields)) {
        expect(form).toContain(
          renderToStaticMarkup(<input type="hidden" name={name} value={value} />)
        )
      }

      const buttons = form.match(/<button\b[^>]*>[\s\S]*?<\/button>/g) ?? []
      expect(buttons).toHaveLength(1)

      const button = buttons[0]
      expect(button).toContain('type="submit"')
      expect(button).toContain(
        renderToStaticMarkup(<>{preset.name}</>)
      )
      expect(button).toContain(
        renderToStaticMarkup(<>{preset.description}</>)
      )
      for (const group of preset.config.price_groups) {
        expect(button).toContain(renderToStaticMarkup(<>{group.name}</>))
      }
      expect(button).toContain(`Run ${region} Analysis →`)
    })
  }
)
