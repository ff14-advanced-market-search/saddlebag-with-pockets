import type { ReactNode } from 'react'
import NoResults from '~/components/Common/NoResults'
import {
  foreverItemDataLink,
  type ForeverToolActionSuccess
} from '~/utils/WoWForever/shortageTools'

interface ForeverToolResultsGateProps<TRow> {
  results: ForeverToolActionSuccess<TRow>
  pageUrl: string
  emptyTitle: string
  children: (
    _success: ForeverToolActionSuccess<TRow>,
    _renderItemLink: (_itemId: number) => ReactNode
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
  const renderItemLink = (itemId: number) =>
    foreverItemDataLink(itemId, region, auctionHouseId)

  return <>{children(results, renderItemLink)}</>
}
