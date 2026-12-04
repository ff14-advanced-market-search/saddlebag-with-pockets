import type { WoWForeverRegion, WoWForeverRuleset } from '~/utils/WoWForever'
import type { WoWForeverMarketFaction } from '~/utils/WoWForever/economyReports'

export {
  computePdfPageSlices,
  exportElementToPdf,
  extractPdfTextLayer,
  getCaptureBackgroundColor,
  PDF_CAPTURE_TIMEOUT_MS,
  PDF_DARK_BACKGROUND,
  PDF_EXCLUDE_ATTRIBUTE,
  PDF_EXPORT_ERROR_MESSAGE,
  PDF_FOOTER_HEIGHT_MM,
  PDF_LIGHT_BACKGROUND,
  PDF_PAGE_HEIGHT_MM,
  PDF_PAGE_MARGIN_MM,
  PDF_PAGE_WIDTH_MM,
  prepareOffscreenCaptureSurface,
  runEconomyReportPdfExport,
  sanitizePdfText,
  shouldIncludeNodeInPdfCapture,
  type PdfCapturedTextLayer,
  type PdfCaptureOptions,
  type PdfDocumentLike,
  type PdfExportLibraries,
  type PdfImageOptions,
  type PdfPageLayout,
  type PdfPageSlice,
  type PdfTextFragment,
  type PdfTextOptions
} from '~/utils/pdf/pageStyledPdf'

export const buildForeverEconomyReportPdfFilename = ({
  region,
  ruleset,
  faction,
  date = new Date()
}: {
  region: WoWForeverRegion
  ruleset: WoWForeverRuleset
  faction: WoWForeverMarketFaction
  date?: Date
}): string => {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  const safeRegion = region.toLowerCase()
  const safeRuleset = ruleset.toLowerCase().replace(/_/g, '-')
  const safeFaction = faction.toLowerCase()
  return `wow-forever-economy-report-${safeRegion}-${safeRuleset}-${safeFaction}-${year}-${month}-${day}.pdf`
}
