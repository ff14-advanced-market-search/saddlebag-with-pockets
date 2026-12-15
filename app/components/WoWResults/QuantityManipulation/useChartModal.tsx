import { useState } from 'react'
import { useTypedSelector } from '~/redux/useTypedSelector'
import PriceQuantityLineChart, {
  type PriceQuantitySampleInterval
} from '../../Charts/PriceQuantityLineChart'
import Modal from '../../form/Modal'

/**
 * Generates a chart modal for price and quantity visualization.
 */
export const useChartModal = (
  sampleInterval: PriceQuantitySampleInterval = 'hourly'
) => {
  const [chartData, setChartData] = useState<{
    p: Array<number>
    q: Array<number>
    title: string
    t?: number[]
  } | null>(null)
  const { darkmode } = useTypedSelector((state) => state.user)

  const ChartModal = () => {
    return chartData ? (
      <Modal
        title={
          sampleInterval === 'daily'
            ? 'Daily Price & Quantity'
            : 'Weekly Price & Quantity'
        }
        onClose={() => {
          setChartData(null)
        }}>
        <div className="min-w-72 sm:min-w-96 md:min-w-[640px] lg:min-w-[800px]">
          <PriceQuantityLineChart
            itemName={chartData.title}
            prices={chartData.p}
            quantities={chartData.q}
            darkMode={darkmode}
            sampleInterval={sampleInterval}
            timestamps={chartData.t}
          />
        </div>
      </Modal>
    ) : null
  }

  return { ChartModal, setChartData }
}
