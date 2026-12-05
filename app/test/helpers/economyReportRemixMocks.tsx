import type { ReactNode } from 'react'

export const MockEconomyReportForm = ({
  children,
  className,
  onSubmit
}: {
  children: ReactNode
  className?: string
  onSubmit?: (event: { preventDefault: () => void }) => void
}) => (
  <form
    className={className}
    onSubmit={(event) => {
      event.preventDefault()
      onSubmit?.(event)
    }}>
    {children}
  </form>
)

export const MockEconomyReportLink = ({
  to,
  children,
  className
}: {
  to: string
  children: ReactNode
  className?: string
}) => (
  <a href={to} className={className}>
    {children}
  </a>
)
