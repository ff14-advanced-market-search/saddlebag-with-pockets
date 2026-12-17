import type { SearchGame } from '~/utils/WoWForever/itemNames'
import {
  itemSelectOptionsWithUniqueLabels,
  parseItemsForDataListSelect
} from '~/utils/items/selectOptions'

const loadItemMaps = {
  ffxiv: () =>
    import('~/utils/items/ffxivItems').then((module) => module.ffxivItemsMap),
  wow: () =>
    import('~/utils/items/wowItems').then((module) => module.wowItemsMap),
  forever: () =>
    import('~/utils/items/wowForeverItems').then(
      (module) => module.wowForeverItemsMap
    ),
  gw2: () =>
    import('~/utils/items/gw2Items').then((module) => module.gw2ItemsMap)
} satisfies Record<SearchGame, () => Promise<Record<string, string>>>

export async function loadItemSearchCatalog(game: SearchGame) {
  const entries = Object.entries(await loadItemMaps[game]())
  const options =
    game === 'forever'
      ? itemSelectOptionsWithUniqueLabels(entries)
      : entries.map(parseItemsForDataListSelect)
  return { entries, options }
}
