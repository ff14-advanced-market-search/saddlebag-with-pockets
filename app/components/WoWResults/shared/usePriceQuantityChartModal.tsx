import { useState } from 'react'
import { useTypedSelector } from '~/redux/useTypedSelector'
import PriceQuantityLineChart, {
  type PriceQuantitySampleInterval
} from '../../Charts/PriceQuantityLineChart'
import Modal from '../../form/Modal'
/**
 * Generates a chart modal for price and quantity visualization.
 */
export const usePriceQuantityChartModal = (
  sampleInterval: PriceQuantitySampleInterval = 'hourly',
  title = 'Price & Quantity'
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
        title={title}
        onClose={() => {
          setChartData(null)
        }}>
        <div className="w-[min(800px,calc(100vw-4rem))]">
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
