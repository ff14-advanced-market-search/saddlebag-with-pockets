import { useState } from 'react'
import { ItemClassSelect } from '~/components/form/WoW/WoWScanForm'
import { InputWithLabel } from '~/components/form/InputWithLabel'
import Label from '~/components/form/Label'
import {
  FOREVER_ITEM_QUALITY_OPTIONS,
  validateForeverCategory,
  type NormalizedForeverPriceGroupCategory
} from '~/utils/WoWForever/weeklyPriceGroupDelta'

interface CategorySelectionPopupProps {
  onClose: () => void
  onAdd: (category: NormalizedForeverPriceGroupCategory) => void
}

const CategorySelectionPopup = ({
  onClose,
  onAdd
}: CategorySelectionPopupProps) => {
  const [itemClass, setItemClass] = useState(-1)
  const [itemSubClass, setItemSubClass] = useState(-1)
  const [itemQuality, setItemQuality] = useState(-1)
  const [ilvl, setIlvl] = useState('-1')
  const [requiredLevel, setRequiredLevel] = useState('-1')
  const [error, setError] = useState<string | null>(null)

  const handleCategoryChange = (
    newItemClass: number,
    newItemSubClass: number
  ) => {
    setItemClass(newItemClass)
    setItemSubClass(newItemSubClass)
    setError(null)
  }

  const handleAdd = () => {
    const parsedIlvl = Number.parseInt(ilvl, 10)
    const parsedReqLevel = Number.parseInt(requiredLevel, 10)

    const candidate = {
      item_class: itemClass,
      item_subclass: itemSubClass,
      itemQuality,
      ilvl: Number.isNaN(parsedIlvl) ? Number.NaN : parsedIlvl,
      required_level: Number.isNaN(parsedReqLevel) ? Number.NaN : parsedReqLevel
    }

    const validationError = validateForeverCategory(candidate)
    if (validationError) {
      setError(validationError)
      return
    }

    onAdd(candidate)
    onClose()
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="forever-category-modal-title"
      className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white dark:bg-gray-800 rounded-lg p-6 max-w-2xl w-full mx-4 max-h-[90vh] overflow-y-auto">
        <div className="flex justify-between items-center mb-4">
          <h3
            id="forever-category-modal-title"
            className="text-lg font-medium text-gray-900 dark:text-gray-100">
            Add WoW Forever Category
          </h3>
          <button
            onClick={onClose}
            type="button"
            aria-label="Close category modal"
            className="text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200">
            ✕
          </button>
        </div>

        <p className="text-sm text-gray-600 dark:text-gray-300 mb-4">
          Filter by Classic item class/subclass, quality, item level, or
          required level. At least one filter must be narrower than All (-1).
        </p>

        <div className="space-y-4">
          <div className="text-gray-900 dark:text-gray-100">
            <ItemClassSelect
              itemClass={itemClass}
              itemSubClass={itemSubClass}
              onChange={handleCategoryChange}
            />
          </div>

          <div className="w-full">
            <Label htmlFor="forever-item-quality">Item Quality</Label>
            <select
              id="forever-item-quality"
              value={itemQuality}
              onChange={(e) => {
                setItemQuality(Number.parseInt(e.target.value, 10))
                setError(null)
              }}
              className="mt-1 block w-full px-3 py-2 rounded-md focus:ring-blue-500 focus:border-blue-500 shadow-sm sm:text-sm border-gray-300 dark:border-gray-400 dark:text-gray-100 dark:bg-gray-600">
              {FOREVER_ITEM_QUALITY_OPTIONS.map(({ name, value }) => (
                <option key={value} value={value}>
                  {name}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <InputWithLabel
              labelTitle="Minimum Item Level (ilvl)"
              name="foreverCategoryIlvl"
              type="number"
              inputTag="Level"
              min={-1}
              value={ilvl}
              onChange={(e) => {
                setIlvl(e.target.value)
                setError(null)
              }}
              toolTip="Use -1 for any item level."
            />
            <InputWithLabel
              labelTitle="Minimum Required Level"
              name="foreverCategoryRequiredLevel"
              type="number"
              inputTag="Level"
              min={-1}
              max={70}
              value={requiredLevel}
              onChange={(e) => {
                setRequiredLevel(e.target.value)
                setError(null)
              }}
              toolTip="Use -1 for any required character level."
            />
          </div>

          {error && (
            <div className="text-red-500 dark:text-red-400 text-sm mt-2">
              {error}
            </div>
          )}

          <div className="flex justify-end space-x-3 mt-6">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 border border-gray-300 rounded-md text-gray-700 hover:bg-gray-50 dark:border-gray-600 dark:text-gray-300 dark:hover:bg-gray-700 dark:hover:text-gray-200">
              Cancel
            </button>
            <button
              type="button"
              onClick={handleAdd}
              className="px-4 py-2 bg-blue-500 text-white rounded-md hover:bg-blue-600 dark:hover:bg-blue-700">
              Add Category
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}

export default CategorySelectionPopup
