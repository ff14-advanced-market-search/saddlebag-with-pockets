import type { WoWForeverRegion, WoWForeverRuleset } from '~/utils/WoWForever'
import type { WoWForeverMarketFaction } from '~/utils/WoWForever/economyReports'

export const PDF_EXCLUDE_ATTRIBUTE = 'data-pdf-exclude'
export const PDF_LIGHT_BACKGROUND = '#f3f4f6'
export const PDF_DARK_BACKGROUND = '#1e293b'
export const PDF_PAGE_WIDTH_MM = 210
export const PDF_PAGE_HEIGHT_MM = 297
export const PDF_PAGE_MARGIN_MM = 8
export const PDF_EXPORT_ERROR_MESSAGE =
  'Could not generate the PDF in this browser. Please try again.'

const LIGHT_BACKGROUND_RGB: [number, number, number] = [243, 244, 246]
const DARK_BACKGROUND_RGB: [number, number, number] = [30, 41, 59]

export interface PdfPageSlice {
  sourceY: number
  sourceHeight: number
  renderHeightMm: number
}

export interface PdfPageLayout {
  renderWidthMm: number
  slices: Array<PdfPageSlice>
}

export interface PdfImageOptions {
  imageData: string
  format: string
  x: number
  y: number
  width: number
  height: number
  compression?: 'NONE' | 'FAST' | 'MEDIUM' | 'SLOW'
}

export interface PdfDocumentLike {
  addPage: () => unknown
  setFillColor: (r: number, g: number, b: number) => unknown
  rect: (x: number, y: number, w: number, h: number, style?: string) => unknown
  addImage: (options: PdfImageOptions) => unknown
  save: (filename: string) => unknown
}

export interface PdfCaptureOptions {
  backgroundColor?: string
  pixelRatio?: number
  skipFonts?: boolean
  cacheBust?: boolean
  filter?: (domNode: HTMLElement) => boolean
}

export interface PdfExportLibraries {
  toCanvas: (
    node: HTMLElement,
    options?: PdfCaptureOptions
  ) => Promise<HTMLCanvasElement>
  createPdf: () => PdfDocumentLike
}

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

export const shouldIncludeNodeInPdfCapture = (node: unknown): boolean => {
  if (!node || typeof node !== 'object') return true
  const maybeElement = node as {
    getAttribute?: (name: string) => string | null
  }
  if (typeof maybeElement.getAttribute !== 'function') return true
  return maybeElement.getAttribute(PDF_EXCLUDE_ATTRIBUTE) !== 'true'
}

export const getCaptureBackgroundColor = (
  doc: Pick<Document, 'documentElement'>
): { hex: string; rgb: [number, number, number] } => {
  const isDark = Boolean(doc.documentElement?.classList?.contains('dark'))
  if (isDark) {
    return { hex: PDF_DARK_BACKGROUND, rgb: DARK_BACKGROUND_RGB }
  }
  return { hex: PDF_LIGHT_BACKGROUND, rgb: LIGHT_BACKGROUND_RGB }
}

export const computePdfPageSlices = ({
  canvasWidth,
  canvasHeight,
  pageWidthMm = PDF_PAGE_WIDTH_MM,
  pageHeightMm = PDF_PAGE_HEIGHT_MM,
  marginMm = PDF_PAGE_MARGIN_MM
}: {
  canvasWidth: number
  canvasHeight: number
  pageWidthMm?: number
  pageHeightMm?: number
  marginMm?: number
}): PdfPageLayout => {
  const printableWidthMm = pageWidthMm - marginMm * 2
  const printableHeightMm = pageHeightMm - marginMm * 2

  if (
    !Number.isFinite(canvasWidth) ||
    !Number.isFinite(canvasHeight) ||
    canvasWidth <= 0 ||
    canvasHeight <= 0
  ) {
    throw new Error('Unable to capture report content for PDF export.')
  }

  if (
    !Number.isFinite(printableWidthMm) ||
    !Number.isFinite(printableHeightMm) ||
    printableWidthMm <= 0 ||
    printableHeightMm <= 0
  ) {
    throw new Error('Invalid PDF page dimensions.')
  }

  const scaleMmPerPx = printableWidthMm / canvasWidth
  const maxSliceHeightPx = Math.max(
    1,
    Math.floor(printableHeightMm / scaleMmPerPx)
  )
  const slices: Array<PdfPageSlice> = []

  let sourceY = 0
  while (sourceY < canvasHeight) {
    const sourceHeight = Math.min(maxSliceHeightPx, canvasHeight - sourceY)
    slices.push({
      sourceY,
      sourceHeight,
      renderHeightMm: sourceHeight * scaleMmPerPx
    })
    sourceY += sourceHeight
  }

  return {
    renderWidthMm: printableWidthMm,
    slices
  }
}

export const prepareOffscreenCaptureSurface = (
  element: HTMLElement,
  backgroundColor: string,
  doc: Document
): { surface: HTMLDivElement; cleanup: () => void } => {
  const tables =
    typeof element.querySelectorAll === 'function'
      ? Array.from(element.querySelectorAll('table'))
      : []
  const maxTableWidth = tables.reduce(
    (max, table) => Math.max(max, (table.scrollWidth || 0) + 32),
    0
  )
  const baseWidth = element.clientWidth || element.scrollWidth || 1024
  const captureWidth = Math.max(baseWidth, maxTableWidth)

  const clone = element.cloneNode(true) as HTMLElement

  if (typeof clone.querySelectorAll === 'function') {
    const excludedNodes = Array.from(
      clone.querySelectorAll(`[${PDF_EXCLUDE_ATTRIBUTE}="true"]`)
    )
    excludedNodes.forEach((node) => node.remove())

    const overflowContainers = Array.from(
      clone.querySelectorAll('.overflow-x-auto')
    )
    overflowContainers.forEach((container) => {
      const htmlContainer = container as HTMLElement
      if (htmlContainer.style) {
        htmlContainer.style.overflowX = 'visible'
      }
    })
  }

  if (clone.style) {
    clone.style.margin = '0'
    clone.style.paddingBottom = '0'
    clone.style.maxWidth = 'none'
    clone.style.width = '100%'
  }

  const wrapper = doc.createElement('div')
  wrapper.setAttribute('aria-hidden', 'true')
  wrapper.style.position = 'fixed'
  wrapper.style.left = '-100000px'
  wrapper.style.top = '0'
  wrapper.style.pointerEvents = 'none'
  wrapper.style.zIndex = '-1'

  // Keep the captured surface statically positioned inside the offscreen wrapper
  // so html-to-image clones it at (0, 0) rather than inheriting the -100000px offset.
  const surface = doc.createElement('div')
  surface.style.position = 'static'
  surface.style.width = `${captureWidth + 32}px`
  surface.style.padding = '16px'
  surface.style.boxSizing = 'border-box'
  surface.style.backgroundColor = backgroundColor

  surface.appendChild(clone)
  wrapper.appendChild(surface)
  doc.body.appendChild(wrapper)

  return {
    surface,
    cleanup: () => {
      wrapper.remove()
    }
  }
}

const renderCanvasSliceToDataUrl = (
  canvas: HTMLCanvasElement,
  slice: PdfPageSlice,
  doc: Document
): string => {
  if (slice.sourceY === 0 && slice.sourceHeight === canvas.height) {
    return canvas.toDataURL('image/png')
  }

  const sliceCanvas = doc.createElement('canvas')
  sliceCanvas.width = canvas.width
  sliceCanvas.height = slice.sourceHeight
  const context = sliceCanvas.getContext('2d')
  if (!context) {
    throw new Error('Could not initialize canvas context for PDF export.')
  }

  context.drawImage(
    canvas,
    0,
    slice.sourceY,
    canvas.width,
    slice.sourceHeight,
    0,
    0,
    canvas.width,
    slice.sourceHeight
  )
  return sliceCanvas.toDataURL('image/png')
}

export const exportElementToPdf = async ({
  element,
  filename,
  loadLibraries,
  shouldCancel,
  doc = typeof document !== 'undefined' ? document : undefined,
  pixelRatio = 2,
  pageWidthMm = PDF_PAGE_WIDTH_MM,
  pageHeightMm = PDF_PAGE_HEIGHT_MM,
  marginMm = PDF_PAGE_MARGIN_MM
}: {
  element: HTMLElement
  filename: string
  loadLibraries: () => Promise<PdfExportLibraries>
  shouldCancel?: () => boolean
  doc?: Document
  pixelRatio?: number
  pageWidthMm?: number
  pageHeightMm?: number
  marginMm?: number
}): Promise<boolean> => {
  if (!doc?.body) {
    throw new Error('PDF export is only available in the browser.')
  }

  if (shouldCancel?.()) {
    return false
  }

  const { toCanvas, createPdf } = await loadLibraries()
  if (shouldCancel?.()) {
    return false
  }

  const themeBg = getCaptureBackgroundColor(doc)
  const { surface, cleanup } = prepareOffscreenCaptureSurface(
    element,
    themeBg.hex,
    doc
  )

  let canvas: HTMLCanvasElement
  try {
    canvas = await toCanvas(surface, {
      backgroundColor: themeBg.hex,
      pixelRatio,
      skipFonts: true,
      cacheBust: false,
      filter: shouldIncludeNodeInPdfCapture
    })
  } finally {
    cleanup()
  }

  if (shouldCancel?.()) {
    return false
  }

  const { renderWidthMm, slices } = computePdfPageSlices({
    canvasWidth: canvas.width,
    canvasHeight: canvas.height,
    pageWidthMm,
    pageHeightMm,
    marginMm
  })

  const pdf = createPdf()
  slices.forEach((slice, index) => {
    if (index > 0) {
      pdf.addPage()
    }
    pdf.setFillColor(themeBg.rgb[0], themeBg.rgb[1], themeBg.rgb[2])
    pdf.rect(0, 0, pageWidthMm, pageHeightMm, 'F')

    const sliceDataUrl = renderCanvasSliceToDataUrl(canvas, slice, doc)
    pdf.addImage({
      imageData: sliceDataUrl,
      format: 'PNG',
      x: marginMm,
      y: marginMm,
      width: renderWidthMm,
      height: slice.renderHeightMm,
      compression: 'FAST'
    })
  })

  pdf.save(filename)
  return true
}

export const runEconomyReportPdfExport = async ({
  hasReport,
  element,
  isExporting,
  setIsExporting,
  setPdfError,
  exportPdf,
  isCurrent = () => true
}: {
  hasReport: boolean
  element: HTMLElement | null
  isExporting: boolean
  setIsExporting: (next: boolean) => void
  setPdfError: (message: string | null) => void
  exportPdf: (element: HTMLElement) => Promise<unknown>
  isCurrent?: () => boolean
}): Promise<boolean> => {
  if (!hasReport || !element || isExporting) {
    return false
  }

  setIsExporting(true)
  setPdfError(null)

  try {
    await exportPdf(element)
    return isCurrent()
  } catch {
    if (isCurrent()) {
      setPdfError(PDF_EXPORT_ERROR_MESSAGE)
    }
    return false
  } finally {
    if (isCurrent()) {
      setIsExporting(false)
    }
  }
}
