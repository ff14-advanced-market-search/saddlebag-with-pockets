import { useState } from 'react'
import { SubmitButton } from '../form/SubmitButton'
import { Dialog, DialogBackdrop, DialogPanel } from '@headlessui/react'

export interface AAAListProps<DataType> {
  data: Array<DataType>
  pricePrecision?: number
}

/**
 * Creates a button that allows users to configure and copy a list of discounted prices based on specific criteria.
 * @example
 * AAAListButton({ data: itemsArray })
 * No explicit return; performs clipboard operation.
 * @param {AAAListProps<DataType extends { itemID: number }>} { data } - The data to be processed, where each item has an itemID.
 * @returns {void} No return value; the function triggers side-effects such as setting local state and writing to the clipboard.
 * @description
 *   - Utilizes a modal dialog to collect user input for filtering and computing discounted prices.
 *   - Parses and validates numeric input values for minimum market value, price, and discount percentage.
 *   - Writes a JSON string of filtered and processed data to the clipboard.
 *   - Uses state to manage the dialog visibility and stores user input values.
 */
export const formatAAAListData = <DataType extends { itemID: number }>(
  data: Array<DataType>,
  minValue: string,
  minPrice: string,
  discount: string,
  pricePrecision = 2
): Record<number, number> => {
  const minMarketValue = parseFloat(minValue) || 0
  const minPriceValue = parseFloat(minPrice) || 0
  const discountPercent = parseFloat(discount) || 0
  const precisionScale = 10 ** pricePrecision

  return data.reduce((acc, item) => {
    const marketValue =
      'estimatedRegionMarketValue' in item
        ? (item as any).estimatedRegionMarketValue
        : (item as any).historicMarketValue

    const price =
      'avgTSMPrice' in item
        ? (item as any).avgTSMPrice
        : (item as any).historicPrice

    if (marketValue < minMarketValue || price < minPriceValue) return acc

    const discountedPrice =
      Math.round(price * (discountPercent / 100) * precisionScale) /
      precisionScale

    return {
      ...acc,
      [item.itemID]: discountedPrice
    }
  }, {} as Record<number, number>)
}

export default function AAAListButton<DataType extends { itemID: number }>({
  data,
  pricePrecision = 2
}: AAAListProps<DataType>) {
  const [isOpen, setIsOpen] = useState(false)
  const [minValue, setMinValue] = useState('10000')
  const [minPrice, setMinPrice] = useState('1000')
  const [discount, setDiscount] = useState('30')

  const handleCopy = () => {
    const formattedData = formatAAAListData(
      data,
      minValue,
      minPrice,
      discount,
      pricePrecision
    )

    navigator.clipboard.writeText(JSON.stringify(formattedData, null, 2))
    setIsOpen(false)
  }

  return (
    <>
      <SubmitButton
        type="button"
        title="Copy AAA List"
        onClick={() => setIsOpen(true)}
      />

      <Dialog
        open={isOpen}
        onClose={() => setIsOpen(false)}
        className="fixed inset-0 flex items-center justify-center p-4">
        <DialogBackdrop className="fixed inset-0 bg-black/50" />
        <DialogPanel className="relative bg-white rounded-lg p-6 max-w-sm w-full">
          <h3 className="text-lg font-bold mb-4">AAA List Settings</h3>

          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700">
                Minimum Market Value
              </label>
              <input
                type="number"
                step="any"
                value={minValue}
                onChange={(e) => setMinValue(e.target.value)}
                className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700">
                Minimum Average Price
              </label>
              <input
                type="number"
                step="any"
                value={minPrice}
                onChange={(e) => setMinPrice(e.target.value)}
                className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700">
                Discount Percentage
              </label>
              <input
                type="number"
                value={discount}
                onChange={(e) => setDiscount(e.target.value)}
                className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500"
              />
            </div>

            <div className="flex justify-end gap-2">
              <button
                onClick={() => setIsOpen(false)}
                className="px-4 py-2 text-sm font-medium text-gray-700 bg-gray-100 rounded-md hover:bg-gray-200">
                Cancel
              </button>
              <button
                onClick={handleCopy}
                className="px-4 py-2 text-sm font-medium text-white bg-blue-600 rounded-md hover:bg-blue-700">
                Copy
              </button>
            </div>
          </div>
        </DialogPanel>
      </Dialog>
    </>
  )
}
