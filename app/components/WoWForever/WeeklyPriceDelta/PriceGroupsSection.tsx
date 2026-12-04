import { wowForeverItems } from '~/utils/items/id_to_item'
import { resolveItemIDBySearch } from '~/utils/items'
import {
  MAX_FOREVER_PRICE_GROUPS,
  type ForeverPriceGroup,
  type ForeverPriceGroupCategory
} from '~/utils/WoWForever/weeklyPriceGroupDelta'
import PriceGroupForm from './PriceGroupForm'

export interface ForeverPriceGroupEntry {
  id: string
  group: ForeverPriceGroup
}

let nextForeverGroupId = 1

export const createForeverPriceGroupEntry = (
  group: ForeverPriceGroup
): ForeverPriceGroupEntry => ({
  id: `forever-group-${nextForeverGroupId++}`,
  group
})

interface PriceGroupsSectionProps {
  groupEntries: ForeverPriceGroupEntry[]
  onGroupEntriesChange: (entries: ForeverPriceGroupEntry[]) => void
  onError: (error: string | undefined) => void
  isSubmitting: boolean
}

export default function PriceGroupsSection({
  groupEntries,
  onGroupEntriesChange,
  onError,
  isSubmitting
}: PriceGroupsSectionProps) {
  const handleAddPriceGroup = () => {
    if (groupEntries.length >= MAX_FOREVER_PRICE_GROUPS) {
      onError(`Maximum of ${MAX_FOREVER_PRICE_GROUPS} price groups allowed`)
      return
    }

    onGroupEntriesChange([
      ...groupEntries,
      createForeverPriceGroupEntry({
        name: '',
        item_ids: [],
        categories: []
      })
    ])
  }

  const handleItemSelect = (value: string, groupId: string): boolean => {
    const trimmed = value.trim()
    if (!trimmed) return false

    let resolvedId = resolveItemIDBySearch(trimmed, wowForeverItems)
    if (!resolvedId && /^\d+$/.test(trimmed)) {
      const numeric = Number.parseInt(trimmed, 10)
      if (numeric > 0) {
        resolvedId = String(numeric)
      }
    }

    if (!resolvedId) {
      return false
    }

    const numericItemId = Number.parseInt(resolvedId, 10)
    const newEntries = groupEntries.map((entry) =>
      entry.id === groupId && !entry.group.item_ids.includes(numericItemId)
        ? {
            ...entry,
            group: {
              ...entry.group,
              item_ids: [...entry.group.item_ids, numericItemId]
            }
          }
        : entry
    )
    onGroupEntriesChange(newEntries)
    onError(undefined)
    return true
  }

  const handleRemoveItem = (groupId: string, itemId: number) => {
    const newEntries = groupEntries.map((entry) =>
      entry.id === groupId
        ? {
            ...entry,
            group: {
              ...entry.group,
              item_ids: entry.group.item_ids.filter((id) => id !== itemId)
            }
          }
        : entry
    )
    onGroupEntriesChange(newEntries)
  }

  const handleRemoveGroup = (groupId: string) => {
    onGroupEntriesChange(groupEntries.filter((entry) => entry.id !== groupId))
  }

  const handleGroupNameChange = (groupId: string, newName: string) => {
    const newEntries = groupEntries.map((entry) =>
      entry.id === groupId
        ? { ...entry, group: { ...entry.group, name: newName } }
        : entry
    )
    onGroupEntriesChange(newEntries)
    onError(undefined)
  }

  const handleCategoriesChange = (
    groupId: string,
    newCategories: ForeverPriceGroupCategory[]
  ) => {
    const newEntries = groupEntries.map((entry) =>
      entry.id === groupId
        ? { ...entry, group: { ...entry.group, categories: newCategories } }
        : entry
    )
    onGroupEntriesChange(newEntries)
    onError(undefined)
  }

  return (
    <div className="space-y-4">
      <h3 className="text-lg font-medium text-gray-900 dark:text-gray-100">
        Price Groups
      </h3>

      {groupEntries.length > 0 ? (
        <div className="flex justify-center my-6">
          <button
            type="submit"
            disabled={isSubmitting}
            className="bg-blue-500 hover:bg-blue-600 text-white text-lg font-semibold px-8 py-4 rounded-lg shadow-lg transform transition-all duration-200 hover:scale-105 pulse disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:scale-100">
            {isSubmitting ? 'Searching...' : 'Search Price Groups'}
          </button>
        </div>
      ) : (
        <div className="text-center my-6 p-4 bg-gray-50 dark:bg-gray-800 rounded-lg">
          <p className="text-gray-600 dark:text-gray-300 mb-2">
            No price groups added yet. Add a price group to begin your WoW
            Forever analysis.
          </p>
          <button
            type="button"
            onClick={handleAddPriceGroup}
            className="text-blue-500 hover:text-blue-600 font-medium">
            Add your first price group →
          </button>
        </div>
      )}

      {groupEntries.map((entry, index) => (
        <PriceGroupForm
          key={entry.id}
          groupId={entry.id}
          group={entry.group}
          groupIndex={index}
          onGroupNameChange={(newName) =>
            handleGroupNameChange(entry.id, newName)
          }
          onItemSelect={(value) => handleItemSelect(value, entry.id)}
          onRemoveItem={(itemId) => handleRemoveItem(entry.id, itemId)}
          onCategoriesChange={(newCategories) =>
            handleCategoriesChange(entry.id, newCategories)
          }
          onRemoveGroup={() => handleRemoveGroup(entry.id)}
          canRemove={groupEntries.length > 1}
        />
      ))}

      <button
        type="button"
        onClick={handleAddPriceGroup}
        disabled={groupEntries.length >= MAX_FOREVER_PRICE_GROUPS}
        className="px-4 py-2 bg-blue-500 text-white rounded hover:bg-blue-600 disabled:opacity-50 disabled:cursor-not-allowed">
        Add Price Group
      </button>
    </div>
  )
}
