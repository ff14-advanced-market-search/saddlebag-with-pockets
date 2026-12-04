import type { WoWForeverRegion, WoWForeverRuleset } from '~/utils/WoWForever'
import type { WoWForeverMarketFaction } from '~/utils/WoWForever/economyReports'
import { buildForeverEconomyReportPdfFilename } from '~/utils/WoWForever/economyReportPdf'
import { downloadPageStyledPdf } from '~/utils/pdf/pageStyledPdf.client'

export const downloadForeverEconomyReportPdf = async ({
  element,
  region,
  ruleset,
  faction,
  sourceUrl,
  date,
  shouldCancel,
  doc
}: {
  element: HTMLElement
  region: WoWForeverRegion
  ruleset: WoWForeverRuleset
  faction: WoWForeverMarketFaction
  sourceUrl?: string
  date?: Date
  shouldCancel?: () => boolean
  doc?: Document
}): Promise<string | null> => {
  const filename = buildForeverEconomyReportPdfFilename({
    region,
    ruleset,
    faction,
    date
  })

  return downloadPageStyledPdf({
    element,
    filename,
    sourceUrl,
    shouldCancel,
    doc
  })
}
