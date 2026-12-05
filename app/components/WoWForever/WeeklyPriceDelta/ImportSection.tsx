import { useState } from 'react'
import type { WoWForeverRegion } from '~/utils/WoWForever'
import {
  DEFAULT_FOREVER_END_DAY,
  DEFAULT_FOREVER_END_MONTH,
  DEFAULT_FOREVER_END_YEAR,
  isStartAfterEnd,
  isValidDateParts,
  normalizeForeverCategory,
  normalizeForeverRegion,
  validateForeverPriceGroups,
  type ForeverPriceGroup
} from '~/utils/WoWForever/weeklyPriceGroupDelta'
import ForeverModal from './ForeverModal'

export interface ForeverImportData {
  region?: WoWForeverRegion
  start_year: number
  start_month: number
  start_day: number
  end_year?: number
  end_month?: number
  end_day?: number
  daily_data?: boolean
  price_groups: ForeverPriceGroup[]
}

interface ImportSectionProps {
  onImport: (data: ForeverImportData) => void
}

export const validateForeverImportJson = (
  input: string
):
  | { valid: true; data: ForeverImportData }
  | { valid: false; error: string } => {
  try {
    const parsed: unknown = JSON.parse(input)
    if (
      typeof parsed !== 'object' ||
      parsed === null ||
      Array.isArray(parsed)
    ) {
      return { valid: false, error: 'JSON root must be an object' }
    }

    const record = parsed as Record<string, unknown>

    let region: WoWForeverRegion | undefined
    if (record.region !== undefined) {
      const normalized = normalizeForeverRegion(record.region)
      if (!normalized) {
        return { valid: false, error: 'Region must be "NA" or "EU"' }
      }
      region = normalized
    }

    const startParts = {
      year: record.start_year as number,
      month: record.start_month as number,
      day: record.start_day as number
    }
    if (!isValidDateParts(startParts)) {
      return {
        valid: false,
        error:
          'start_year, start_month, and start_day must form a valid calendar date'
      }
    }

    const hasAnyEnd =
      record.end_year !== undefined ||
      record.end_month !== undefined ||
      record.end_day !== undefined
    let endYear: number | undefined
    let endMonth: number | undefined
    let endDay: number | undefined

    if (hasAnyEnd) {
      const endParts = {
        year: (record.end_year ?? DEFAULT_FOREVER_END_YEAR) as number,
        month: (record.end_month ?? DEFAULT_FOREVER_END_MONTH) as number,
        day: (record.end_day ?? DEFAULT_FOREVER_END_DAY) as number
      }
      if (!isValidDateParts(endParts)) {
        return {
          valid: false,
          error:
            'end_year, end_month, and end_day must form a valid calendar date'
        }
      }
      if (isStartAfterEnd(startParts, endParts)) {
        return {
          valid: false,
          error: 'Start date cannot be after end date'
        }
      }
      endYear = endParts.year
      endMonth = endParts.month
      endDay = endParts.day
    }

    if (
      record.daily_data !== undefined &&
      typeof record.daily_data !== 'boolean'
    ) {
      return { valid: false, error: 'daily_data must be a boolean' }
    }

    const groupsError = validateForeverPriceGroups(record.price_groups)
    if (groupsError) {
      return { valid: false, error: groupsError }
    }

    const normalizedGroups: ForeverPriceGroup[] = (
      record.price_groups as ForeverPriceGroup[]
    ).map((group) => ({
      name: group.name.trim(),
      item_ids: Array.isArray(group.item_ids) ? [...group.item_ids] : [],
      categories: Array.isArray(group.categories)
        ? group.categories.map(normalizeForeverCategory)
        : []
    }))

    return {
      valid: true,
      data: {
        region,
        start_year: startParts.year,
        start_month: startParts.month,
        start_day: startParts.day,
        end_year: endYear,
        end_month: endMonth,
        end_day: endDay,
        daily_data:
          typeof record.daily_data === 'boolean'
            ? record.daily_data
            : undefined,
        price_groups: normalizedGroups
      }
    }
  } catch {
    return { valid: false, error: 'Invalid JSON format' }
  }
}

export default function ImportSection({ onImport }: ImportSectionProps) {
  const [showImport, setShowImport] = useState(false)
  const [jsonInput, setJsonInput] = useState('')
  const [error, setError] = useState<string | undefined>()

  const handleImport = () => {
    const result = validateForeverImportJson(jsonInput)
    if (!result.valid) {
      setError(result.error)
      return
    }

    onImport(result.data)
    setShowImport(false)
    setJsonInput('')
    setError(undefined)
  }

  return (
    <>
      <div className="flex justify-end">
        <button
          type="button"
          onClick={() => setShowImport(true)}
          className="bg-blue-500 hover:bg-blue-600 text-white px-4 py-2 rounded-lg shadow-md transform transition-all duration-200 hover:scale-105 flex items-center gap-2">
          <svg
            xmlns="http://www.w3.org/2000/svg"
            className="h-5 w-5"
            viewBox="0 0 20 20"
            fill="currentColor"
            role="img"
            aria-label="Import configuration icon">
            <title>Import configuration</title>
            <path
              fillRule="evenodd"
              d="M3 17a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1zM6.293 6.707a1 1 0 010-1.414l3-3a1 1 0 011.414 0l3 3a1 1 0 01-1.414 1.414L11 5.414V13a1 1 0 11-2 0V5.414L7.707 6.707a1 1 0 01-1.414 0z"
              clipRule="evenodd"
            />
          </svg>
          Import Configuration
        </button>
      </div>

      {showImport && (
        <ForeverModal
          titleId="forever-import-modal-title"
          onClose={() => setShowImport(false)}>
          <div className="flex justify-between items-center mb-4">
            <h3
              id="forever-import-modal-title"
              className="text-lg font-medium text-gray-900 dark:text-gray-100">
              Import WoW Forever Configuration
            </h3>
            <button
              onClick={() => setShowImport(false)}
              type="button"
              aria-label="Close import modal"
              className="text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200">
              ✕
            </button>
          </div>

          <div className="space-y-4">
            <div>
              <label
                htmlFor="foreverJsonConfig"
                className="block text-sm font-medium text-gray-900 dark:text-gray-100 mb-2">
                Paste your WoW Forever JSON configuration:
              </label>
              <textarea
                id="foreverJsonConfig"
                className="w-full h-64 p-2 border rounded font-mono text-sm text-gray-900 dark:text-gray-100 bg-white dark:bg-gray-700 border-gray-300 dark:border-gray-600"
                value={jsonInput}
                onChange={(e) => {
                  setJsonInput(e.target.value)
                  setError(undefined)
                }}
                placeholder="Paste your JSON here..."
              />
            </div>

            {error && (
              <div className="text-red-500 dark:text-red-400 text-sm">
                {error}
              </div>
            )}

            <div className="flex justify-end space-x-3">
              <button
                type="button"
                onClick={() => setShowImport(false)}
                className="px-4 py-2 border border-gray-300 rounded-md text-gray-700 hover:bg-gray-50 dark:border-gray-600 dark:text-gray-300 dark:hover:bg-gray-700 dark:hover:text-gray-200">
                Cancel
              </button>
              <button
                type="button"
                onClick={handleImport}
                className="px-4 py-2 bg-blue-500 text-white rounded-md hover:bg-blue-600 dark:hover:bg-blue-700">
                Import
              </button>
            </div>
          </div>
        </ForeverModal>
      )}
    </>
  )
}
