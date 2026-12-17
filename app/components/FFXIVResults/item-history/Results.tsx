import { lazy, Suspense, useEffect, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import { ContentContainer, TitleH2 } from '~/components/Common'
import type { HistoryResponse } from '~/requests/FFXIV/GetHistory'
import { Differences } from '../listings/Differences'
import SaleHistoryTable from './SaleHistoryTable'
import SuspiciousSaleTable from './SuspiciousSalesTable'

const PriceHistoryChart = lazy(() => import('./PriceHistoryChart'))
const SalesByHourChart = lazy(() => import('./SalesByHourChart'))
const ServerDistributionChart = lazy(() => import('./ServerDistributionChart'))

function HistoryChart({ children }: { children: ReactNode }) {
  const container = useRef<HTMLDivElement>(null)
  const [visible, setVisible] = useState(false)

  useEffect(() => {
    if (!container.current) return

    if (typeof IntersectionObserver === 'undefined') {
      setVisible(true)
      return
    }

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setVisible(true)
          observer.disconnect()
        }
      },
      { rootMargin: '300px 0px' }
    )
    observer.observe(container.current)
    return () => observer.disconnect()
  }, [])

  const placeholder = (
    <div className="flex h-[400px] items-center justify-center" role="status">
      Loading chart…
    </div>
  )

  return (
    <div ref={container} className="min-h-[400px]">
      {visible ? (
        <Suspense fallback={placeholder}>{children}</Suspense>
      ) : (
        placeholder
      )}
    </div>
  )
}

/**
 * Renders a visual summary of pricing and sales data for a region in FFXIV.
 * @example
 * Results({data, darkMode})
 * <div>...</div>
 * @param {Object} data - An object containing various historical data about sales and pricing in the region.
 * @param {boolean} darkMode - A boolean flag indicating if dark mode is enabled, affecting component styling.
 * @returns {JSX.Element} A DIV element structure presenting several charts and tables encapsulating region-wide sales data.
 * @description
 *   - Utilizes multiple sub-components like TitleH2, Differences, PriceHistoryChart, ServerDistributionChart, SaleHistoryTable, SalesByHourChart, SuspiciousSaleTable to display diverse data aspects.
 *   - Applies different styling based on the darkMode boolean.
 *   - Displays placeholder text in italic if no data is available to show in certain charts or tables.
 */
const Results = ({
  data,
  darkMode
}: {
  data: HistoryResponse
  darkMode: boolean
}) => (
  <div className="max-w-4xl mx-auto px-4">
    <TitleH2 title="Region Wide Pricing and Sales" />
    <div className="flex flex-col justify-around mx-3 my-6 md:flex-row">
      <div className="flex flex-col max-w-full">
        <Differences
          diffTitle="Median Price Per Unit Sold"
          diffAmount={data.median_ppu}
          className="bg-blue-100 text-blue-900 font-semibold dark:bg-blue-600 dark:text-gray-100"
        />
        <Differences
          diffTitle="Average Price Per Unit Sold"
          diffAmount={data.average_ppu}
          className="bg-blue-100 text-blue-900 font-semibold dark:bg-blue-600 dark:text-gray-100"
        />
      </div>
      <div className="flex flex-col max-w-full">
        <Differences
          diffTitle="Average Purchases per day"
          diffAmount={data.average_sales_per_day}
          className="bg-blue-100 text-blue-900 font-semibold dark:bg-blue-600 dark:text-gray-100"
        />
        <Differences
          diffTitle="Total Purchases per week"
          diffAmount={data.total_purchase_amount}
          className="bg-blue-100 text-blue-900 font-semibold dark:bg-blue-600 dark:text-gray-100"
        />
      </div>
      <div className="flex flex-col max-w-full">
        <Differences
          diffTitle="Average Quantity Sold per day"
          diffAmount={data.average_quantity_sold_per_day}
          className="bg-blue-100 text-blue-900 font-semibold dark:bg-blue-600 dark:text-gray-100"
        />
        <Differences
          diffTitle="Total Quantity Sold per week"
          diffAmount={data.total_quantity_sold}
          className="bg-blue-100 text-blue-900 font-semibold dark:bg-blue-600 dark:text-gray-100"
        />
      </div>
    </div>

    {data.total_purchase_amount === 7000 && (
      <div className="mb-6 p-4 bg-yellow-50 border border-yellow-200 rounded-md dark:bg-yellow-900/20 dark:border-yellow-700">
        <p className="text-sm text-yellow-800 dark:text-yellow-200">
          Note: We only pull 7,000 sales per week from Universalis. Actual
          region-wide sales per week may be higher.
        </p>
      </div>
    )}

    <ContentContainer>
      <>
        <TitleH2 title="Region Price History" />
        <HistoryChart>
          <PriceHistoryChart data={data.price_history} darkMode={darkMode} />
        </HistoryChart>
      </>
    </ContentContainer>

    <ContentContainer>
      <>
        <TitleH2 title="Region Wide Server Sales Distribution" />
        {Object.keys(data.server_distribution).length ? (
          <HistoryChart>
            <ServerDistributionChart
              data={data.server_distribution}
              darkMode={darkMode}
            />
          </HistoryChart>
        ) : (
          <p className="italic text-sm text-grey-500 px-3 dark:text-gray-200">
            No sales found
          </p>
        )}
      </>
    </ContentContainer>

    <SaleHistoryTable data={data.stack_chance} />

    {data.dirty_sales.length > 0 && (
      <ContentContainer>
        <>
          <TitleH2 title="Region Wide Suspicious Sales" />
          <SuspiciousSaleTable data={data.dirty_sales} />
        </>
      </ContentContainer>
    )}

    {data.total_purchase_amount === 7000 && (
      <div className="mb-6 p-4 bg-yellow-50 border border-yellow-200 rounded-md dark:bg-yellow-900/20 dark:border-yellow-700">
        <p className="text-sm text-yellow-800 dark:text-yellow-200">
          Note: We only pull 7,000 sales per week from Universalis. If the left
          side of the chart is empty, then there may be more sales on your home
          server we did not pull from Universalis.
        </p>
      </div>
    )}

    <ContentContainer>
      <>
        <TitleH2 title="Home Server Sales per Hour" />
        <ContentContainer>
          <HistoryChart>
            <SalesByHourChart
              data={data.home_server_sales_by_hour_chart}
              darkMode={darkMode}
            />
          </HistoryChart>
        </ContentContainer>
      </>
    </ContentContainer>
  </div>
)

export default Results
