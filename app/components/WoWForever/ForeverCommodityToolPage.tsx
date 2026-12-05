import type { ReactNode } from 'react'
import { useLoaderData } from '@remix-run/react'
import ForeverCommodityToolFormShell from '~/components/WoWForever/CommodityToolFormShell'
import ForeverToolResultsGate from '~/components/WoWForever/ForeverToolResultsGate'
import {
  isForeverToolDataResult,
  useForeverToolForm,
  type ForeverToolActionSuccess
} from '~/utils/WoWForever/shortageTools'
import { getActionUrl } from '~/utils/urlSeachParamsHelpers'

interface ForeverCommodityToolPageProps<
  TForm extends Record<string, string>,
  TRow
> {
  pageUrl: string
  pageTitle: string
  pageDescription: string
  tip: string
  emptyTitle: string
  renderResults: (
    _success: ForeverToolActionSuccess<TRow>,
    _renderItemLink: (_itemId: number) => ReactNode
  ) => ReactNode
  children: (
    _loaderData: TForm,
    _handleFormChange: (_name: string, _value: string) => void
  ) => ReactNode
}

/**
 * Shared Forever commodity-tool page: results gate or form shell + share tip.
 */
export default function ForeverCommodityToolPage<
  TForm extends Record<string, string>,
  TRow
>({
  pageUrl,
  pageTitle,
  pageDescription,
  tip,
  emptyTitle,
  renderResults,
  children
}: Readonly<ForeverCommodityToolPageProps<TForm, TRow>>) {
  const loaderData = useLoaderData<TForm>()
  const { searchParams, handleFormChange, results, loading } =
    useForeverToolForm<TForm, TRow>(loaderData)

  if (results && isForeverToolDataResult(results)) {
    return (
      <ForeverToolResultsGate
        results={results}
        pageUrl={pageUrl}
        emptyTitle={emptyTitle}>
        {renderResults}
      </ForeverToolResultsGate>
    )
  }

  return (
    <ForeverCommodityToolFormShell
      title={pageTitle}
      description={pageDescription}
      tip={tip}
      action={getActionUrl(pageUrl, searchParams)}
      loading={loading}
      error={results && 'exception' in results ? results.exception : undefined}>
      {children(loaderData, handleFormChange)}
    </ForeverCommodityToolFormShell>
  )
}
