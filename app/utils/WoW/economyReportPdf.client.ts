import type { WoWServerRegion } from '~/requests/WoW/types'
import { buildRetailEconomyReportPdfFilename } from '~/utils/WoW/economyReports'
import { downloadPageStyledPdf } from '~/utils/pdf/pageStyledPdf.client'

export interface RetailEconomyReportPdfOptions {
  element: HTMLElement
  region: WoWServerRegion
  generatedAt?: Date
  shouldCancel?: () => boolean
  doc?: Document
}

export const downloadRetailEconomyReportPdf = async ({
  element,
  region,
  generatedAt,
  shouldCancel,
  doc
}: RetailEconomyReportPdfOptions): Promise<string | null> => {
  const filename = buildRetailEconomyReportPdfFilename(region, generatedAt)

  return downloadPageStyledPdf({
    element,
    filename,
    shouldCancel,
    doc
  })
}
