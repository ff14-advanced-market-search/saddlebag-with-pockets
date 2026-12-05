interface EconomyReportExceptionBannerProps {
  exception: string
}

const EconomyReportExceptionBanner = ({
  exception
}: EconomyReportExceptionBannerProps) => (
  <div
    role="alert"
    className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800 dark:border-red-900/70 dark:bg-red-950/50 dark:text-red-200">
    <p className="font-semibold">Unable to load economy report</p>
    <p className="mt-1">{exception}</p>
  </div>
)

export default EconomyReportExceptionBanner
