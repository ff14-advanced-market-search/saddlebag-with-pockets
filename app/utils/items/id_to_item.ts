import { ffxivItemsMap } from './ffxivItems'
import { wowItemsMap } from './wowItems'
import { wowForeverItemsMap } from './wowForeverItems'
import { wowPetsItemsMap } from './wowPetItems'
import { wowStackableItemsMap } from './wowStackableItems'
import { gw2ItemsMap } from './gw2Items'

import {
  parseItemsForDataListSelect,
  itemSelectOptionsWithUniqueLabels
} from './selectOptions'

export const ffxivItems = Object.entries(ffxivItemsMap)
export const wowItems = Object.entries(wowItemsMap)
export const wowForeverItems = Object.entries(wowForeverItemsMap)
export const wowPetsItems = Object.entries(wowPetsItemsMap)
export const wowStackableItems = Object.entries(wowStackableItemsMap)
export const gw2Items = Object.entries(gw2ItemsMap)

export {
  parseItemsForDataListSelect,
  itemSelectOptionsWithUniqueLabels
} from './selectOptions'

export const ffxivItemsList = ffxivItems.map(parseItemsForDataListSelect)
export const wowItemsList = wowItems.map(parseItemsForDataListSelect)
export const wowForeverItemsList =
  itemSelectOptionsWithUniqueLabels(wowForeverItems)
export const wowPetItemsList = wowPetsItems.map(parseItemsForDataListSelect)
export const wowStackableItemList = wowStackableItems.map(
  parseItemsForDataListSelect
)
export const gw2ItemsList = gw2Items.map(parseItemsForDataListSelect)
