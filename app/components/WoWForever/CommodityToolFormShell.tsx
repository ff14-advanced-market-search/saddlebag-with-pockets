import type { ReactNode } from 'react'
import { PageWrapper } from '~/components/Common'
import SmallFormContainer from '~/components/form/SmallFormContainer'
import { SubmitButton } from '~/components/form/SubmitButton'
import { handleCopyButton } from '~/utils/urlSeachParamsHelpers'

interface ForeverCommodityToolFormShellProps {
  title: string
  description: string
  tip: string
  action: string
  loading: boolean
  error?: string
  children: ReactNode
}

/**
 * Shared Forever commodity-tool form chrome: share button + tip + fields.
 */
export default function ForeverCommodityToolFormShell({
  title,
  description,
  tip,
  action,
  loading,
  error,
  children
}: Readonly<ForeverCommodityToolFormShellProps>) {
  return (
    <PageWrapper>
      <SmallFormContainer
        title={title}
        description={description}
        onClick={(e) => {
          if (loading) e.preventDefault()
        }}
        error={error}
        loading={loading}
        action={action}>
        <div className="pt-2">
          <div className="flex justify-end mb-2">
            <SubmitButton
              title="Share this search!"
              onClick={handleCopyButton}
              type="button"
            />
          </div>
        </div>
        <div className="pt-2 md:pt-4">
          <p className="mb-3 text-sm text-gray-600 dark:text-gray-300">{tip}</p>
          {children}
        </div>
      </SmallFormContainer>
    </PageWrapper>
  )
}
