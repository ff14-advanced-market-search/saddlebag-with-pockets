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
    createPdf: () => {
      const doc = new jsPDF({
        orientation: 'portrait',
        unit: 'mm',
        format: 'a4',
        compress: true
      })
      return {
        addPage: () => doc.addPage(),
        setFillColor: (r, g, b) => doc.setFillColor(r, g, b),
        rect: (x, y, w, h, style) => doc.rect(x, y, w, h, style),
        addImage: ({ imageData, format, x, y, width, height, compression }) =>
          doc.addImage(
            imageData,
            format,
            x,
            y,
            width,
            height,
            undefined,
            compression
          ),
        save: (filename) => doc.save(filename)
      }
    }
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
