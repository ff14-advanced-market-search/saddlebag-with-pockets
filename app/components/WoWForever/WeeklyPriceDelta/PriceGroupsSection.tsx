import { useState } from 'react'
import ErrorPopup from '~/components/Common/ErrorPopup'
import { wowForeverItems } from '~/utils/items/id_to_item'
import { resolveItemIDBySearch } from '~/utils/items'
import {
  MAX_FOREVER_PRICE_GROUPS,
  validateForeverPriceGroups,
  type ForeverPriceGroup,
  type ForeverPriceGroupCategory
} from '~/utils/WoWForever/weeklyPriceGroupDelta'
import PriceGroupForm from './PriceGroupForm'

interface PriceGroupsSectionProps {
  priceGroups: ForeverPriceGroup[]
  onPriceGroupsChange: (groups: ForeverPriceGroup[]) => void
  onError: (error: string | undefined) => void
  isSubmitting: boolean
  onBeforeSubmit?: () => string | null
}

export default function PriceGroupsSection({
  priceGroups,
  onPriceGroupsChange,
  onError,
  isSubmitting,
  onBeforeSubmit
}: PriceGroupsSectionProps) {
  const [validationError, setValidationError] = useState<string | undefined>(
    undefined
  )
  const [showErrorPopup, setShowErrorPopup] = useState(false)
  const [currentItemNames, setCurrentItemNames] = useState<
    Record<number, string>
  >({})

  const handleAddPriceGroup = () => {
    if (priceGroups.length >= MAX_FOREVER_PRICE_GROUPS) {
      onError(`Maximum of ${MAX_FOREVER_PRICE_GROUPS} price groups allowed`)
      return
    }

    onPriceGroupsChange([
      ...priceGroups,
      {
        name: '',
        item_ids: [],
        categories: []
      }
    ])
  }

  const handleItemSelect = (value: string, groupIndex: number) => {
    const trimmed = value.trim()
    if (!trimmed) return

    let resolvedId = resolveItemIDBySearch(trimmed, wowForeverItems)
    if (!resolvedId && /^\d+$/.test(trimmed)) {
      const numeric = Number.parseInt(trimmed, 10)
      if (numeric > 0) {
        resolvedId = String(numeric)
      }
    }

    if (resolvedId) {
      const numericItemId = Number.parseInt(resolvedId, 10)
      const newGroups = priceGroups.map((group, idx) =>
        idx === groupIndex && !group.item_ids.includes(numericItemId)
          ? { ...group, item_ids: [...group.item_ids, numericItemId] }
          : group
      )
      onPriceGroupsChange(newGroups)
      setCurrentItemNames((prev) => ({ ...prev, [groupIndex]: '' }))
      onError(undefined)
    }
  }

  const handleRemoveItem = (groupIndex: number, itemId: number) => {
    const newGroups = priceGroups.map((group, idx) =>
      idx === groupIndex
        ? {
            ...group,
            item_ids: group.item_ids.filter((id) => id !== itemId)
          }
        : group
    )
    onPriceGroupsChange(newGroups)
  }

  const handleRemoveGroup = (index: number) => {
    const newGroups = priceGroups.filter((_, i) => i !== index)
    onPriceGroupsChange(newGroups)
    setCurrentItemNames((prev) => {
      const next: Record<number, string> = {}
      Object.entries(prev).forEach(([key, val]) => {
        const idx = Number.parseInt(key, 10)
        if (idx < index) next[idx] = val
        else if (idx > index) next[idx - 1] = val
      })
      return next
    })
  }

  const handleGroupNameChange = (index: number, newName: string) => {
    const newGroups = priceGroups.map((group, idx) =>
      idx === index ? { ...group, name: newName } : group
    )
    onPriceGroupsChange(newGroups)
    onError(undefined)
  }

  const handleCategoriesChange = (
    index: number,
    newCategories: ForeverPriceGroupCategory[]
  ) => {
    const newGroups = priceGroups.map((group, idx) =>
      idx === index ? { ...group, categories: newCategories } : group
    )
    onPriceGroupsChange(newGroups)
    onError(undefined)
  }

  const handleSubmit = (e: React.MouseEvent<HTMLButtonElement>) => {
    if (isSubmitting) {
      e.preventDefault()
      return
    }

    const extraError = onBeforeSubmit?.()
    if (extraError) {
      e.preventDefault()
      setValidationError(extraError)
      setShowErrorPopup(true)
      onError(extraError)
      return
    }

    const groupError = validateForeverPriceGroups(priceGroups)
    if (groupError) {
      e.preventDefault()
      setValidationError(groupError)
      setShowErrorPopup(true)
      onError(groupError)
      return
    }

    setValidationError(undefined)
    setShowErrorPopup(false)
    onError(undefined)
  }

  return (
    <div className="space-y-4">
      {validationError && showErrorPopup && (
        <ErrorPopup
          error={validationError}
          onClose={() => setShowErrorPopup(false)}
        />
      )}

      <h3 className="text-lg font-medium text-gray-900 dark:text-gray-100">
        Price Groups
      </h3>

      {priceGroups.length > 0 ? (
        <div className="flex justify-center my-6">
          <button
            type="submit"
            onClick={handleSubmit}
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

      {priceGroups.map((group, index) => (
        <PriceGroupForm
          key={index}
          group={group}
          groupIndex={index}
          currentItemName={currentItemNames[index] || ''}
          onGroupNameChange={(newName) => handleGroupNameChange(index, newName)}
          onItemSelect={(value) => handleItemSelect(value, index)}
          onRemoveItem={(itemId) => handleRemoveItem(index, itemId)}
          onCategoriesChange={(newCategories) =>
            handleCategoriesChange(index, newCategories)
          }
          onRemoveGroup={() => handleRemoveGroup(index)}
          canRemove={priceGroups.length > 1}
        />
      ))}

      <button
        type="button"
        onClick={handleAddPriceGroup}
        disabled={priceGroups.length >= MAX_FOREVER_PRICE_GROUPS}
        className="px-4 py-2 bg-blue-500 text-white rounded hover:bg-blue-600 disabled:opacity-50 disabled:cursor-not-allowed">
        Add Price Group
      </button>
    </div>
  )
}
