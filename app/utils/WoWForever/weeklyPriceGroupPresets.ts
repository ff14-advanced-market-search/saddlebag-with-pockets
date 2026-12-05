import {
  DEFAULT_FOREVER_END_DAY,
  DEFAULT_FOREVER_END_MONTH,
  DEFAULT_FOREVER_END_YEAR,
  DEFAULT_FOREVER_START_DAY,
  DEFAULT_FOREVER_START_MONTH,
  DEFAULT_FOREVER_START_YEAR,
  type ForeverPriceGroup
} from './weeklyPriceGroupDelta'

export type ForeverPresetCategory = 'materials' | 'raid-consumables'

export interface ForeverWeeklyPriceGroupPreset {
  id: string
  name: string
  description: string
  category: ForeverPresetCategory
  config: {
    start_year: number
    start_month: number
    start_day: number
    end_year: number
    end_month: number
    end_day: number
    price_groups: ForeverPriceGroup[]
  }
}

const DEFAULT_DATE_WINDOW = {
  start_year: DEFAULT_FOREVER_START_YEAR,
  start_month: DEFAULT_FOREVER_START_MONTH,
  start_day: DEFAULT_FOREVER_START_DAY,
  end_year: DEFAULT_FOREVER_END_YEAR,
  end_month: DEFAULT_FOREVER_END_MONTH,
  end_day: DEFAULT_FOREVER_END_DAY
}

export const foreverTradeGoodsPresets: ForeverWeeklyPriceGroupPreset[] = [
  {
    id: 'classic-trade-goods',
    name: 'Classic Trade Goods Overview',
    description:
      'Compare weekly price changes across Classic Herbs, Metal & Stone, Cloth, Leather, Elemental, Enchanting, Cooking, and Engineering Parts.',
    category: 'materials',
    config: {
      ...DEFAULT_DATE_WINDOW,
      price_groups: [
        {
          name: 'Herbs',
          item_ids: [],
          categories: [
            {
              item_class: 7,
              item_subclass: 9,
              itemQuality: -1,
              ilvl: -1,
              required_level: -1
            }
          ]
        },
        {
          name: 'Metal and Stone',
          item_ids: [],
          categories: [
            {
              item_class: 7,
              item_subclass: 7,
              itemQuality: -1,
              ilvl: -1,
              required_level: -1
            }
          ]
        },
        {
          name: 'Cloth',
          item_ids: [],
          categories: [
            {
              item_class: 7,
              item_subclass: 5,
              itemQuality: -1,
              ilvl: -1,
              required_level: -1
            }
          ]
        },
        {
          name: 'Leather',
          item_ids: [],
          categories: [
            {
              item_class: 7,
              item_subclass: 6,
              itemQuality: -1,
              ilvl: -1,
              required_level: -1
            }
          ]
        },
        {
          name: 'Elemental',
          item_ids: [],
          categories: [
            {
              item_class: 7,
              item_subclass: 10,
              itemQuality: -1,
              ilvl: -1,
              required_level: -1
            }
          ]
        },
        {
          name: 'Enchanting',
          item_ids: [],
          categories: [
            {
              item_class: 7,
              item_subclass: 12,
              itemQuality: -1,
              ilvl: -1,
              required_level: -1
            }
          ]
        },
        {
          name: 'Cooking',
          item_ids: [],
          categories: [
            {
              item_class: 7,
              item_subclass: 8,
              itemQuality: -1,
              ilvl: -1,
              required_level: -1
            }
          ]
        },
        {
          name: 'Parts',
          item_ids: [],
          categories: [
            {
              item_class: 7,
              item_subclass: 1,
              itemQuality: -1,
              ilvl: -1,
              required_level: -1
            }
          ]
        }
      ]
    }
  },
  {
    id: 'classic-bars-leather-cloth',
    name: 'Classic Bars, Cloth, Leather & Raid Mats',
    description:
      'Track high-demand Vanilla crafting staples: Copper through Arcanite Bars, Runecloth & Mooncloth, Rugged & Devilsaur Leather, Essences, and Enchanting mats.',
    category: 'materials',
    config: {
      ...DEFAULT_DATE_WINDOW,
      price_groups: [
        {
          name: 'Classic Bars',
          item_ids: [2840, 3575, 3860, 6037, 12359, 12360, 11371, 12655],
          categories: []
        },
        {
          name: 'Endgame Cloth and Leather',
          item_ids: [4338, 14047, 14342, 8170, 15407, 15417],
          categories: []
        },
        {
          name: 'Elemental and Essences',
          item_ids: [7067, 7068, 7076, 7078, 7080, 7082, 12808],
          categories: []
        },
        {
          name: 'Enchanting and Raid Mats',
          item_ids: [12811, 14344, 16203, 16204],
          categories: []
        }
      ]
    }
  },
  {
    id: 'classic-endgame-herbs',
    name: 'Classic Herbs & Black Lotus',
    description:
      'Compare Black Lotus against high-volume Vanilla raid herbs (Dreamfoil, Mountain Silversage, Plaguebloom, Gromsblood, Blindweed, Fadeleaf) and the full Herb category.',
    category: 'materials',
    config: {
      ...DEFAULT_DATE_WINDOW,
      price_groups: [
        {
          name: 'Black Lotus',
          item_ids: [13468],
          categories: []
        },
        {
          name: 'Endgame Raid Herbs',
          item_ids: [13463, 13465, 13466, 8846, 8839, 3818],
          categories: []
        },
        {
          name: 'All Herbs',
          item_ids: [],
          categories: [
            {
              item_class: 7,
              item_subclass: 9,
              itemQuality: -1,
              ilvl: -1,
              required_level: -1
            }
          ]
        }
      ]
    }
  },
  {
    id: 'classic-boe-recipes-bags',
    name: 'Classic BoE Gear, Recipes & Bags',
    description:
      'Monitor weekly price movements for Rare/Epic BoE weapons and armor, profession recipes, and bags across WoW Forever.',
    category: 'materials',
    config: {
      ...DEFAULT_DATE_WINDOW,
      price_groups: [
        {
          name: 'Rare and Epic Weapons',
          item_ids: [],
          categories: [
            {
              item_class: 2,
              item_subclass: -1,
              itemQuality: 3,
              ilvl: -1,
              required_level: -1
            }
          ]
        },
        {
          name: 'Rare and Epic Armor',
          item_ids: [],
          categories: [
            {
              item_class: 4,
              item_subclass: -1,
              itemQuality: 3,
              ilvl: -1,
              required_level: -1
            }
          ]
        },
        {
          name: 'Recipes',
          item_ids: [],
          categories: [
            {
              item_class: 9,
              item_subclass: -1,
              itemQuality: 2,
              ilvl: -1,
              required_level: -1
            }
          ]
        },
        {
          name: 'Bags',
          item_ids: [],
          categories: [
            {
              item_class: 1,
              item_subclass: 0,
              itemQuality: -1,
              ilvl: -1,
              required_level: -1
            }
          ]
        }
      ]
    }
  }
]

export const foreverRaidConsumablePresets: ForeverWeeklyPriceGroupPreset[] = [
  {
    id: 'classic-consumables-categories',
    name: 'Classic Consumables Overview',
    description:
      'Compare Potions, Elixirs, Flasks, Food & Drink, and Bandages across Classic WoW Forever markets.',
    category: 'raid-consumables',
    config: {
      ...DEFAULT_DATE_WINDOW,
      price_groups: [
        {
          name: 'Potions',
          item_ids: [],
          categories: [
            {
              item_class: 0,
              item_subclass: 1,
              itemQuality: -1,
              ilvl: -1,
              required_level: -1
            }
          ]
        },
        {
          name: 'Elixirs',
          item_ids: [],
          categories: [
            {
              item_class: 0,
              item_subclass: 2,
              itemQuality: -1,
              ilvl: -1,
              required_level: -1
            }
          ]
        },
        {
          name: 'Flasks',
          item_ids: [],
          categories: [
            {
              item_class: 0,
              item_subclass: 3,
              itemQuality: -1,
              ilvl: -1,
              required_level: -1
            }
          ]
        },
        {
          name: 'Food and Drink',
          item_ids: [],
          categories: [
            {
              item_class: 0,
              item_subclass: 4,
              itemQuality: -1,
              ilvl: -1,
              required_level: -1
            }
          ]
        },
        {
          name: 'Bandages',
          item_ids: [],
          categories: [
            {
              item_class: 0,
              item_subclass: 6,
              itemQuality: -1,
              ilvl: -1,
              required_level: -1
            }
          ]
        }
      ]
    }
  },
  {
    id: 'classic-raid-consumables',
    name: 'Raid Consumables & Protection Potions',
    description:
      'Track core Vanilla raid night staples: Titans/Supreme Power/Distilled Wisdom Flasks, Greater Protection Potions, Mongoose, Major Mana/Healing, Dark Runes, and Firewater.',
    category: 'raid-consumables',
    config: {
      ...DEFAULT_DATE_WINDOW,
      price_groups: [
        {
          name: 'Raid Flasks',
          item_ids: [13510, 13511, 13512],
          categories: []
        },
        {
          name: 'Greater Protection Potions',
          item_ids: [13456, 13457, 13458, 13459, 13461],
          categories: []
        },
        {
          name: 'Combat Potions and Elixirs',
          item_ids: [13452, 13442, 13444, 13446, 3387, 5634],
          categories: []
        },
        {
          name: 'Raid Buffs and Food',
          item_ids: [12820, 20520, 20452, 13931],
          categories: []
        }
      ]
    }
  }
]

export const allForeverWeeklyPriceGroupPresets: ForeverWeeklyPriceGroupPreset[] =
  [...foreverTradeGoodsPresets, ...foreverRaidConsumablePresets]
