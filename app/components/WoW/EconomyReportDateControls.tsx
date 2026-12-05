import EconomyReportDateRangePicker from '~/components/WoW/EconomyReportDateRangePicker'
import EconomyReportExceptionBanner from '~/components/WoW/EconomyReportExceptionBanner'
import type { EconomyReportMode } from '~/utils/economyReportDateRange'

interface EconomyReportDateControlsProps {
  mode: EconomyReportMode
  reportDate?: string | null
  windowStartDate?: string | null
  livePath: string
  exception?: string | null
}

/** Shared report-date picker + optional load error for Retail/Forever views. */
const EconomyReportDateControls = ({
  mode,
  reportDate,
  windowStartDate,
  livePath,
  exception
}: EconomyReportDateControlsProps) => (
  <>
    <EconomyReportDateRangePicker
      key={reportDate ?? 'live'}
      mode={mode}
      reportDate={reportDate}
      windowStartDate={windowStartDate}
      livePath={livePath}
    />
    {exception ? <EconomyReportExceptionBanner exception={exception} /> : null}
  </>
)

export default EconomyReportDateControls
