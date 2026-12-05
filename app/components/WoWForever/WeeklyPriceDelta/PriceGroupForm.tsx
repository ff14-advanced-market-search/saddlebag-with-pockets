import { useEffect, useRef, useState } from 'react'
import { InputWithLabel } from '~/components/form/InputWithLabel'
import DebouncedSelectInput from '~/components/Common/DebouncedSelectInput'
import { wowForeverItemsList } from '~/utils/items/id_to_item'
import { wowForeverItemsMap } from '~/utils/items/wowForeverItems'
import { itemClasses } from '~/utils/WoWFilters/itemClasses'
import {
  getForeverQualityLabel,
  type ForeverPriceGroup,
  type ForeverPriceGroupCategory
} from '~/utils/WoWForever/weeklyPriceGroupDelta'
import CategorySelectionPopup from './CategorySelectionPopup'

interface PriceGroupFormProps {
  groupId: string
  group: ForeverPriceGroup
  groupIndex: number
  onGroupNameChange: (newName: string) => void
  onItemSelect: (value: string) => boolean
  onRemoveItem: (itemId: number) => void
  onCategoriesChange: (newCategories: ForeverPriceGroupCategory[]) => void
  onRemoveGroup: () => void
  canRemove: boolean
}

const getClassAndSubclassNames = (itemClass: number, itemSubclass: number) => {
  if (itemClass === -1) {
    return {
      className: 'All',
      subclassName: itemSubclass === -1 ? 'All' : `Subclass ${itemSubclass}`
    }
  }
  const classInfo = itemClasses.find((c) => c.value === itemClass)
  if (!classInfo) {
    return {
      className: `Class ${itemClass}`,
      subclassName: itemSubclass === -1 ? 'All' : `Subclass ${itemSubclass}`
    }
  }
  const subclassInfo =
    itemSubclass === -1
      ? null
      : classInfo.subClasses.find((s) => s.value === itemSubclass)
  return {
    className: classInfo.name,
    subclassName: subclassInfo
      ? subclassInfo.name
      : itemSubclass === -1
      ? 'All'
      : `Subclass ${itemSubclass}`
  }
}

const PriceGroupForm = ({
  groupId,
  group,
  groupIndex,
  onGroupNameChange,
  onItemSelect,
  onRemoveItem,
  onCategoriesChange,
  onRemoveGroup,
  canRemove
}: PriceGroupFormProps) => {
  const [showCategoryPopup, setShowCategoryPopup] = useState(false)
  const [itemSearchError, setItemSearchError] = useState<string | null>(null)
  const itemInputRef = useRef<HTMLInputElement>(null)

  const commitItem = () => {
    const input = itemInputRef.current
    const rawValue = input?.value.trim() ?? ''
    if (!rawValue) return

    const resolved = onItemSelect(rawValue)
    if (resolved) {
      if (input) {
        input.value = ''
      }
      setItemSearchError(null)
    } else {
      setItemSearchError(
        'Item not found. Select a Classic item name or enter a positive numeric item ID.'
      )
    }
  }

  const commitItemRef = useRef(commitItem)
  commitItemRef.current = commitItem

  useEffect(() => {
    const input = itemInputRef.current
    if (!input) return
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Enter') {
        event.preventDefault()
        commitItemRef.current()
      }
    }
    input.addEventListener('keydown', handleKeyDown)
    return () => input.removeEventListener('keydown', handleKeyDown)
  }, [])

  return (
    <div className="border rounded-md p-4 mb-4 dark:border-gray-600">
      <div className="flex justify-between items-center mb-4">
        <h3 className="text-lg font-medium text-gray-900 dark:text-gray-100">
          Price Group {groupIndex + 1}
        </h3>
        {canRemove && (
          <button
            onClick={onRemoveGroup}
            className="text-red-500 hover:text-red-700"
            type="button">
            Remove
          </button>
        )}
      </div>

      <InputWithLabel
        labelTitle="Group Name"
        name={`groupName-${groupId}`}
        type="text"
        value={group.name}
        onChange={(e) => onGroupNameChange(e.target.value)}
        placeholder="e.g., Bars, Endgame Herbs, Raid Flasks"
        toolTip="Unique name (1-64 chars: letters, numbers, spaces, - _ . , ' ( ))"
      />

      <div className="mt-4">
        <div className="flex flex-col sm:flex-row sm:items-end gap-2">
          <div className="flex-1">
            <DebouncedSelectInput
              ref={itemInputRef}
              title="Add WoW Forever item by name or numeric item ID"
              label="Item"
              id={`forever-item-select-${groupId}`}
              selectOptions={wowForeverItemsList}
              onSelect={() => {
                if (itemSearchError) {
                  setItemSearchError(null)
                }
              }}
              placeholder="Search WoW Forever items (e.g., Copper Bar, Black Lotus)..."
            />
          </div>
          <button
            type="button"
            onClick={commitItem}
            className="px-4 py-2 bg-blue-500 hover:bg-blue-600 text-white text-sm font-medium rounded-md whitespace-nowrap">
            Add Item
          </button>
        </div>
        {itemSearchError && (
          <p className="mt-1 text-xs text-red-500 dark:text-red-400">
            {itemSearchError}
          </p>
        )}
      </div>

      {group.item_ids.length > 0 && (
        <div className="mt-4">
          <h4 className="text-sm font-medium text-gray-900 dark:text-gray-100 mb-2">
            Selected Items ({group.item_ids.length}):
          </h4>
          <div className="space-y-2">
            {group.item_ids.map((id) => {
              const itemName = wowForeverItemsMap[id.toString()] ?? `Item ${id}`
              return (
                <div
                  key={id}
                  className="flex items-center justify-between bg-gray-50 dark:bg-gray-700 p-2 rounded">
                  <div className="flex-1 text-sm text-gray-900 dark:text-gray-100">
                    {itemName}{' '}
                    <span className="text-xs text-gray-500 dark:text-gray-400">
                      ({id})
                    </span>
                  </div>
                  <button
                    type="button"
                    className="text-red-500 hover:text-red-700 text-sm"
                    onClick={() => onRemoveItem(id)}>
                    Remove
                  </button>
                </div>
              )
            })}
          </div>
        </div>
      )}

      <div className="mt-4">
        <div className="flex justify-between items-center mb-2">
          <h4 className="text-sm font-medium text-gray-900 dark:text-gray-100">
            Categories
          </h4>
          <button
            type="button"
            onClick={() => setShowCategoryPopup(true)}
            className="text-blue-500 hover:text-blue-600 text-sm font-medium">
            + Add Category
          </button>
        </div>

        {group.categories.length > 0 && (
          <div className="space-y-2">
            {group.categories.map((cat, index) => {
              const { className, subclassName } = getClassAndSubclassNames(
                cat.item_class,
                cat.item_subclass
              )
              const ilvlDisplay =
                cat.ilvl != null && cat.ilvl >= 0 ? `>= ${cat.ilvl}` : 'Any'
              const reqLevelDisplay =
                cat.required_level != null && cat.required_level >= 0
                  ? `>= ${cat.required_level}`
                  : 'Any'
              return (
                <div
                  key={`${cat.item_class}-${cat.item_subclass}-${
                    cat.itemQuality ?? -1
                  }-${cat.ilvl ?? -1}-${cat.required_level ?? -1}-${index}`}
                  className="flex items-center justify-between bg-gray-50 dark:bg-gray-700 p-2 rounded">
                  <div className="flex-1 text-sm text-gray-900 dark:text-gray-100">
                    <div>
                      Class: {className}, Subclass: {subclassName}
                    </div>
                    <div className="text-xs text-gray-500 dark:text-gray-300">
                      Quality: {getForeverQualityLabel(cat.itemQuality)}, iLvl:{' '}
                      {ilvlDisplay}, Req Level: {reqLevelDisplay}
                    </div>
                  </div>
                  <button
                    type="button"
                    className="text-red-500 hover:text-red-700 text-sm"
                    onClick={() => {
                      const updatedCategories = group.categories.filter(
                        (_, i) => i !== index
                      )
                      onCategoriesChange(updatedCategories)
                    }}>
                    Remove
                  </button>
                </div>
              )
            })}
          </div>
        )}
      </div>

      {showCategoryPopup && (
        <CategorySelectionPopup
          onClose={() => setShowCategoryPopup(false)}
          onAdd={(newCategory) => {
            onCategoriesChange([...group.categories, newCategory])
            setShowCategoryPopup(false)
          }}
        />
      )}
    </div>
  )
}

export default PriceGroupForm
