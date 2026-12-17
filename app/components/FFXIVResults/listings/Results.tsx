import type { ListingResponseType } from '~/requests/FFXIV/GetListing'
import { Differences } from './Differences'
import ListingTable from './ListingTable'
import { lazy } from 'react'
import { useChartTime } from '../useChartTime'
import ViewportChart from '../ViewportChart'
import { useTypedSelector } from '~/redux/useTypedSelector'
import { ContentContainer } from '~/components/Common'

const CombinedPriceQuantityChart = lazy(
  () => import('./CombinedPriceQuantityChart')
)

/**
 * Renders price and time differences as well as a listing table based on the data provided.
 * @example
 * renderDifferences({ data: listingResponse })
 * // Returns a JSX element displaying price differences and listing table
 * @param {Object} data - An object containing listing and difference data.
 * @returns {JSX.Element} JSX to display the information.
 * @description
 *   - Displays the average and median price differences with conditional styling based on their values.
 *   - Only the 'listing_price_diff' and 'min_price' are currently rendered; time differences are commented out.
 *   - The class names used for styling are based on the price difference values.
 */
const Results = ({ data }: { data: ListingResponseType }) => {
  const { darkmode } = useTypedSelector((state) => state.user)
  const chartTime = useChartTime(data)
  const totalHours = 168

  return (
    <>
      {data.priceTimeData.length > 0 &&
        data.quantityTimeData.length > 0 &&
        data.priceTimeData.some((val) => val !== 0) &&
        data.quantityTimeData.some((val) => val !== 0) && (
          <ContentContainer>
            <ViewportChart>
              <CombinedPriceQuantityChart
                chartTitle="Min Price & Total Quantity"
                darkMode={darkmode}
                chartTime={chartTime}
                priceData={data.priceTimeData.slice(-totalHours)}
                quantityData={data.quantityTimeData.slice(-totalHours)}
                categoryCount={data.priceTimeData.length}
              />
            </ViewportChart>
          </ContentContainer>
        )}

      {data.priceTimeDataHQ.length > 0 &&
        data.quantityTimeDataHQ.length > 0 &&
        data.priceTimeDataHQ.some((val) => val !== 0) &&
        data.quantityTimeDataHQ.some((val) => val !== 0) && (
          <ContentContainer>
            <ViewportChart>
              <CombinedPriceQuantityChart
                chartTitle="HQ Min Price & Total Quantity"
                darkMode={darkmode}
                chartTime={chartTime}
                priceData={data.priceTimeDataHQ.slice(-totalHours)}
                quantityData={data.quantityTimeDataHQ.slice(-totalHours)}
                categoryCount={data.priceTimeData.length}
              />
            </ViewportChart>
          </ContentContainer>
        )}
      <div className="flex flex-col justify-around mx-3 my-1 sm:flex-row">
        {'listing_price_diff' in data && (
          <Differences
            diffTitle="Avg Price Difference"
            diffAmount={`${data.listing_price_diff.avg_price_diff.toLocaleString()} gil`}
            className={
              data.listing_price_diff.avg_price_diff >= 10000
                ? 'bg-red-100 font-semibold text-red-600 dark:bg-red-600 dark:text-gray-100'
                : 'bg-green-100 font-semibold text-green-600 dark:bg-green-600 dark:text-gray-100'
            }
          />
        )}
        {'listing_price_diff' in data && (
          <Differences
            diffTitle="Median Price Difference"
            diffAmount={`${data.listing_price_diff.median_price_diff.toLocaleString()} gil`}
            className={
              data.listing_price_diff.median_price_diff >= 10000
                ? 'bg-red-100 font-semibold text-red-600 dark:bg-red-600 dark:text-gray-100'
                : 'bg-green-100 font-semibold text-green-600 dark:bg-green-600 dark:text-gray-100'
            }
          />
        )}
        {/* doesnt work anymore but leave it here for reference */}
        {/* {'listing_time_diff' in data && (
          <Differences
            diffTitle="Avg Time Difference"
            diffAmount={`${data.listing_time_diff.avg_time_diff.toLocaleString()} minutes`}
            className={
              data.listing_time_diff.avg_time_diff >= 30
                ? 'bg-green-100 font-semibold text-green-600 dark:bg-green-600 dark:text-gray-100'
                : 'bg-red-100 font-semibold text-red-600 dark:bg-red-600 dark:text-gray-100'
            }
          />
        )}
        {'listing_time_diff' in data && (
          <Differences
            diffTitle="Median Time Difference"
            diffAmount={`${data.listing_time_diff.median_time_diff.toLocaleString()} minutes`}
            className={
              data.listing_time_diff.median_time_diff >= 30
                ? 'bg-green-100 font-semibold text-green-600 dark:bg-green-600 dark:text-gray-100'
                : 'bg-red-100 font-semibold text-red-600 dark:bg-red-600 dark:text-gray-100'
            }
          />
        )} */}
        {'min_price' in data && (
          <Differences
            diffTitle="Minimum Price"
            diffAmount={`${data.min_price.toLocaleString()} gil`}
            className={
              'bg-blue-100 font-semibold text-blue-600  dark:bg-blue-600 dark:text-gray-100'
            }
          />
        )}
        {data.current_price_vs_median_percent > 0 && (
          <Differences
            diffTitle="Min Price vs Median"
            diffAmount={`${data.current_price_vs_median_percent.toFixed(1)}%`}
            className={
              data.current_price_vs_median_percent < 70
                ? 'bg-red-100 font-semibold text-red-600 dark:bg-red-600 dark:text-gray-100'
                : data.current_price_vs_median_percent <= 130
                ? 'bg-yellow-100 font-semibold text-yellow-600 dark:bg-yellow-600 dark:text-gray-100'
                : 'bg-green-100 font-semibold text-green-600 dark:bg-green-600 dark:text-gray-100'
            }
          />
        )}
        {data.current_quantity_vs_median_percent > 0 && (
          <Differences
            diffTitle="Total Quantity vs Median"
            diffAmount={`${data.current_quantity_vs_median_percent.toFixed(
              1
            )}%`}
            className={
              data.current_quantity_vs_median_percent > 130
                ? 'bg-red-100 font-semibold text-red-600 dark:bg-red-600 dark:text-gray-100'
                : data.current_quantity_vs_median_percent >= 70
                ? 'bg-yellow-100 font-semibold text-yellow-600 dark:bg-yellow-600 dark:text-gray-100'
                : 'bg-green-100 font-semibold text-green-600 dark:bg-green-600 dark:text-gray-100'
            }
          />
        )}
        {data.current_hq_price_vs_median_percent > 0 && (
          <Differences
            diffTitle="HQ Min Price vs Median"
            diffAmount={`${data.current_hq_price_vs_median_percent.toFixed(
              1
            )}%`}
            className={
              data.current_hq_price_vs_median_percent < 70
                ? 'bg-red-100 font-semibold text-red-600 dark:bg-red-600 dark:text-gray-100'
                : data.current_hq_price_vs_median_percent <= 130
                ? 'bg-yellow-100 font-semibold text-yellow-600 dark:bg-yellow-600 dark:text-gray-100'
                : 'bg-green-100 font-semibold text-green-600 dark:bg-green-600 dark:text-gray-100'
            }
          />
        )}
        {data.current_hq_quantity_vs_median_percent > 0 && (
          <Differences
            diffTitle="HQ Total Quantity vs Median"
            diffAmount={`${data.current_hq_quantity_vs_median_percent.toFixed(
              1
            )}%`}
            className={
              data.current_hq_quantity_vs_median_percent > 130
                ? 'bg-red-100 font-semibold text-red-600 dark:bg-red-600 dark:text-gray-100'
                : data.current_hq_quantity_vs_median_percent >= 70
                ? 'bg-yellow-100 font-semibold text-yellow-600 dark:bg-yellow-600 dark:text-gray-100'
                : 'bg-green-100 font-semibold text-green-600 dark:bg-green-600 dark:text-gray-100'
            }
          />
        )}
      </div>

      <ListingTable data={data} />
    </>
  )
}

export default Results
