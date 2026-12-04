import type { WoWServerRegion } from '~/requests/WoW/types'
import {
  buildRetailEconomyReportPath,
  buildRetailEconomyReportPdfFilename
} from '~/utils/WoW/economyReports'
import { downloadPageStyledPdf } from '~/utils/pdf/pageStyledPdf.client'

export interface RetailEconomyReportPdfOptions {
  element: HTMLElement
  region: WoWServerRegion
  sourceUrl?: string
  generatedAt?: Date
  shouldCancel?: () => boolean
  doc?: Document
}

export const downloadRetailEconomyReportPdf = async ({
  element,
  region,
  sourceUrl,
  generatedAt,
  shouldCancel,
  doc
}: RetailEconomyReportPdfOptions): Promise<string | null> => {
  const filename = buildRetailEconomyReportPdfFilename(region, generatedAt)
  const canonicalSourceUrl =
    sourceUrl?.trim() ||
    `https://saddlebagexchange.com${buildRetailEconomyReportPath(region)}`

  return downloadPageStyledPdf({
    element,
    filename,
    sourceUrl: canonicalSourceUrl,
    shouldCancel,
    doc
  })
}
