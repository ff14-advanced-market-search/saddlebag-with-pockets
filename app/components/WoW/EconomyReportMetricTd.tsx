import type { ReactNode } from 'react'

/** Shared right-aligned numeric cell for economy-report Top 10 tables. */
const EconomyReportMetricTd = ({ children }: { children: ReactNode }) => (
  <td className="whitespace-nowrap px-4 py-3 text-right font-medium text-gray-700 dark:text-gray-200 tabular-nums">
    {children}
  </td>
)

export default EconomyReportMetricTd
