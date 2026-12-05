import type { ReactNode } from 'react'
import NoResults from '~/components/Common/NoResults'
import {
  foreverItemDataLink,
  type ForeverItemLinkRenderer,
  type ForeverToolActionSuccess
} from '~/utils/WoWForever/shortageTools'

interface ForeverToolResultsGateProps<TRow> {
  results: ForeverToolActionSuccess<TRow>
  pageUrl: string
  emptyTitle: string
  children: (
    // eslint-disable-next-line @typescript-eslint/no-unused-vars, no-unused-vars -- type-position param
    success: ForeverToolActionSuccess<TRow>,
    // eslint-disable-next-line @typescript-eslint/no-unused-vars, no-unused-vars -- type-position param
    renderItemLink: ForeverItemLinkRenderer
  ) => ReactNode
}

/**
 * Shared Forever tool results gate: empty → NoResults, else render with item-data link.
 */
export default function ForeverToolResultsGate<TRow>({
  results,
  pageUrl,
  emptyTitle,
  children
}: Readonly<ForeverToolResultsGateProps<TRow>>) {
  if (!results.data.length) {
    return <NoResults href={pageUrl} title={emptyTitle} />
  }

  const { region, auctionHouseId } = results
  const renderItemLink: ForeverItemLinkRenderer = (itemId) =>
    foreverItemDataLink(itemId, region, auctionHouseId)

  return <>{children(results, renderItemLink)}</>
}
