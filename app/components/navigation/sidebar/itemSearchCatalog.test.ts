import { describe, expect, it } from 'vitest'
import { resolveCatalogItemId } from '~/utils/items/resolveCatalogItemId'
import { loadItemSearchCatalog } from './itemSearchCatalog'

describe('loadItemSearchCatalog', () => {
  it.each([
    ['ffxiv', 'Copper Ore', '5106'],
    ['wow', 'Copper Ore', '2770'],
    ['gw2', 'Copper Ore', '19697'],
    ['forever', 'Alterac Swiss', '8932']
  ] as const)(
    'loads %s search suggestions and matching IDs',
    async (game, name, id) => {
      const catalog = await loadItemSearchCatalog(game)
      expect(catalog.options).toContainEqual({ label: name, value: id })
      expect(resolveCatalogItemId(name, catalog.entries)).toBe(id)
    }
  )

  it('keeps duplicate WoW Forever item names selectable by ID', async () => {
    const catalog = await loadItemSearchCatalog('forever')
    for (const id of ['5369', '282654']) {
      const label = `Gnawed Bone (${id})`
      expect(catalog.options).toContainEqual({ label, value: id })
      expect(resolveCatalogItemId(label, catalog.entries)).toBe(id)
    }
  })
})
