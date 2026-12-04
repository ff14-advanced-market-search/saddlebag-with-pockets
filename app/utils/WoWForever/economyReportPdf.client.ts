import type { WoWForeverRegion, WoWForeverRuleset } from '~/utils/WoWForever'
import type { WoWForeverMarketFaction } from '~/utils/WoWForever/economyReports'
import {
  buildForeverEconomyReportPdfFilename,
  exportElementToPdf,
  type PdfExportLibraries
} from '~/utils/WoWForever/economyReportPdf'

const loadPdfExportLibraries = async (): Promise<PdfExportLibraries> => {
  const [{ toCanvas }, { jsPDF }] = await Promise.all([
    import('html-to-image'),
    import('jspdf')
  ])

  return {
    toCanvas,
    createPdf: () =>
      new jsPDF({
        orientation: 'portrait',
        unit: 'mm',
        format: 'a4',
        compress: true
      })
  }
}

export const downloadForeverEconomyReportPdf = async ({
  element,
  region,
  ruleset,
  faction,
  date
}: {
  element: HTMLElement
  region: WoWForeverRegion
  ruleset: WoWForeverRuleset
  faction: WoWForeverMarketFaction
  date?: Date
}): Promise<string> => {
  const filename = buildForeverEconomyReportPdfFilename({
    region,
    ruleset,
    faction,
    date
  })

  await exportElementToPdf({
    element,
    filename,
    loadLibraries: loadPdfExportLibraries
  })

  return filename
}
