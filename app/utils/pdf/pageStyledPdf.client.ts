import {
  exportElementToPdf,
  type PdfExportLibraries
} from '~/utils/pdf/pageStyledPdf'

export const loadPdfExportLibraries = async (): Promise<PdfExportLibraries> => {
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
        setTextColor: (r, g, b) => doc.setTextColor(r, g, b),
        setFontSize: (size) => doc.setFontSize(size),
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
        text: (text, x, y, options) => doc.text(text, x, y, options),
        textWithLink: (text, x, y, options) =>
          doc.textWithLink(text, x, y, options),
        save: (filename) => doc.save(filename)
      }
    }
  }
}

export const downloadPageStyledPdf = async ({
  element,
  filename,
  sourceUrl,
  captureTimeoutMs,
  shouldCancel,
  doc
}: {
  element: HTMLElement
  filename: string
  sourceUrl?: string
  captureTimeoutMs?: number
  shouldCancel?: () => boolean
  doc?: Document
}): Promise<string | null> => {
  const exported = await exportElementToPdf({
    element,
    filename,
    loadLibraries: loadPdfExportLibraries,
    sourceUrl,
    captureTimeoutMs,
    shouldCancel,
    doc
  })

  return exported ? filename : null
}
