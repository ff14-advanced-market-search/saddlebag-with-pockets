import type { ReactNode } from 'react'

/** Shared right-aligned numeric cell for economy-report Top 10 tables. */
const EconomyReportMetricTd = ({ children }: { children: ReactNode }) => (
  <td className="whitespace-nowrap px-4 py-3 text-right font-medium text-gray-700 dark:text-gray-200 tabular-nums">
    {children}
  </td>
)

/** Est. Sales/Day + TSM Sale Rate cells immediately after Price %. */
export const EconomyReportSalesMetricTds = ({
  salesPerDay,
  saleRate
}: {
  salesPerDay: ReactNode
  saleRate: ReactNode
}) => (
  <>
    <EconomyReportMetricTd>{salesPerDay}</EconomyReportMetricTd>
    <EconomyReportMetricTd>{saleRate}</EconomyReportMetricTd>
  </>
)

export default EconomyReportMetricTd
