export const PDF_EXCLUDE_ATTRIBUTE = 'data-pdf-exclude'
export const PDF_LIGHT_BACKGROUND = '#f3f4f6'
export const PDF_DARK_BACKGROUND = '#1e293b'
export const PDF_PAGE_WIDTH_MM = 210
export const PDF_PAGE_HEIGHT_MM = 297
export const PDF_PAGE_MARGIN_MM = 8
export const PDF_FOOTER_HEIGHT_MM = 6
export const PDF_CAPTURE_TIMEOUT_MS = 30000
export const PDF_EXPORT_ERROR_MESSAGE =
  'Could not generate the PDF in this browser. Please try again.'

const LIGHT_BACKGROUND_RGB: [number, number, number] = [243, 244, 246]
const DARK_BACKGROUND_RGB: [number, number, number] = [30, 41, 59]
const LIGHT_FOOTER_RGB: [number, number, number] = [100, 116, 139]
const DARK_FOOTER_RGB: [number, number, number] = [148, 163, 184]
const SHOW_TEXT_NODE_FILTER = 4
const POINTS_PER_MM = 2.83465
const SKIPPED_TEXT_TAGS = new Set(['SCRIPT', 'STYLE', 'NOSCRIPT'])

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

export interface PdfTextOptions {
  align?: 'left' | 'center' | 'right'
  baseline?:
    | 'alphabetic'
    | 'ideographic'
    | 'bottom'
    | 'top'
    | 'middle'
    | 'hanging'
  maxWidth?: number
  renderingMode?:
    | 'fill'
    | 'stroke'
    | 'fillThenStroke'
    | 'invisible'
    | 'fillAndAddForClipping'
    | 'strokeAndAddPathForClipping'
    | 'fillThenStrokeAndAddToPathForClipping'
    | 'addToPathForClipping'
}

export interface PdfDocumentLike {
  addPage: () => unknown
  setFillColor: (r: number, g: number, b: number) => unknown
  setTextColor?: (r: number, g: number, b: number) => unknown
  setFontSize?: (size: number) => unknown
  rect: (x: number, y: number, w: number, h: number, style?: string) => unknown
  addImage: (options: PdfImageOptions) => unknown
  text?: (
    text: string | Array<string>,
    x: number,
    y: number,
    options?: PdfTextOptions
  ) => unknown
  textWithLink?: (
    text: string,
    x: number,
    y: number,
    options: { url: string }
  ) => unknown
  save: (filename: string) => unknown
}

export interface PdfTextFragment {
  text: string
  xPx: number
  yPx: number
  widthPx: number
  heightPx: number
  fontSizePx: number
}

export interface PdfCapturedTextLayer {
  surfaceWidthPx: number
  surfaceHeightPx: number
  fragments: Array<PdfTextFragment>
  fallbackLines: Array<string>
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

export const sanitizePdfText = (value: string): string =>
  value
    .replaceAll('\u2019', "'")
    .replaceAll('\u2018', "'")
    .replaceAll('\u201C', '"')
    .replaceAll('\u201D', '"')
    .replaceAll('\u2192', '->')
    .replaceAll('\u2265', '>=')
    .replaceAll('\u2264', '<=')
    .replaceAll('\u2014', '-')
    .replaceAll('\u2013', '-')
    .replaceAll('\u2022', '|')
    .replaceAll('\u00d7', 'x')
    .replace(/[^\x20-\x7E\xA0-\xFF]/g, '')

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
  marginMm = PDF_PAGE_MARGIN_MM,
  footerHeightMm = 0
}: {
  canvasWidth: number
  canvasHeight: number
  pageWidthMm?: number
  pageHeightMm?: number
  marginMm?: number
  footerHeightMm?: number
}): PdfPageLayout => {
  const printableWidthMm = pageWidthMm - marginMm * 2
  const printableHeightMm = pageHeightMm - marginMm * 2 - footerHeightMm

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

    const fadedContainers = Array.from(clone.querySelectorAll('.opacity-60'))
    fadedContainers.forEach((container) => {
      const htmlContainer = container as HTMLElement
      htmlContainer.classList?.remove('opacity-60')
      if (htmlContainer.style) {
        htmlContainer.style.opacity = '1'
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
  wrapper.setAttribute('inert', '')
  if ('inert' in wrapper) {
    const inertWrapper = wrapper as HTMLDivElement & { inert: boolean }
    inertWrapper.inert = true
  }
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

const captureCanvasWithTimeout = (
  capturePromise: Promise<HTMLCanvasElement>,
  timeoutMs: number
): Promise<HTMLCanvasElement> =>
  new Promise<HTMLCanvasElement>((resolve, reject) => {
    const timer = setTimeout(() => {
      reject(new Error('PDF capture timed out.'))
    }, timeoutMs)

    capturePromise.then(
      (canvas) => {
        clearTimeout(timer)
        resolve(canvas)
      },
      (error) => {
        clearTimeout(timer)
        reject(error)
      }
    )
  })

const resolveFragmentFontSizePx = (
  computedFontSize: number,
  firstLineHeight: number | undefined,
  fallbackHeight: number
): number => {
  if (Number.isFinite(computedFontSize) && computedFontSize > 0) {
    return computedFontSize
  }
  if (firstLineHeight && firstLineHeight > 0) {
    return firstLineHeight
  }
  return fallbackHeight
}

const measureTextNodeFragment = ({
  textNode,
  text,
  surfaceRect,
  doc
}: {
  textNode: Node
  text: string
  surfaceRect: DOMRect | null
  doc: Document
}): PdfTextFragment | null => {
  if (
    !surfaceRect ||
    surfaceRect.width <= 0 ||
    surfaceRect.height <= 0 ||
    typeof doc.createRange !== 'function'
  ) {
    return null
  }

  const range = doc.createRange()
  range.selectNodeContents(textNode)
  const rect = range.getBoundingClientRect()
  if (rect.width <= 0 || rect.height <= 0) {
    return null
  }

  const parentElement = (textNode as { parentElement?: Element | null })
    .parentElement
  const computedFontSize =
    parentElement && typeof doc.defaultView?.getComputedStyle === 'function'
      ? Number.parseFloat(
          doc.defaultView.getComputedStyle(parentElement).fontSize
        )
      : Number.NaN
  const firstLineHeight =
    typeof range.getClientRects === 'function'
      ? range.getClientRects()[0]?.height
      : undefined
  const fontSizePx = resolveFragmentFontSizePx(
    computedFontSize,
    firstLineHeight,
    rect.height
  )

  return {
    text,
    xPx: Math.max(0, rect.left - surfaceRect.left),
    yPx: Math.max(0, rect.top - surfaceRect.top),
    widthPx: rect.width,
    heightPx: rect.height,
    fontSizePx
  }
}

const readVisibleNodeText = (node: Node): string | null => {
  const parentTag = (
    node as { parentElement?: { tagName?: string } | null }
  ).parentElement?.tagName?.toUpperCase()
  if (parentTag && SKIPPED_TEXT_TAGS.has(parentTag)) {
    return null
  }
  const text = sanitizePdfText(node.nodeValue ?? '')
    .replace(/\s+/g, ' ')
    .trim()
  return text || null
}

const collectWalkerTextLayer = (
  surface: HTMLElement,
  surfaceRect: DOMRect | null,
  doc: Document
): { fragments: Array<PdfTextFragment>; fallbackLines: Array<string> } => {
  const fragments: Array<PdfTextFragment> = []
  const fallbackLines: Array<string> = []
  const walker = doc.createTreeWalker(surface, SHOW_TEXT_NODE_FILTER)

  let current = walker.nextNode()
  while (current) {
    const text = readVisibleNodeText(current)
    if (text) {
      fallbackLines.push(text)
      const fragment = measureTextNodeFragment({
        textNode: current,
        text,
        surfaceRect,
        doc
      })
      if (fragment) {
        fragments.push(fragment)
      }
    }
    current = walker.nextNode()
  }

  return { fragments, fallbackLines }
}

export const extractPdfTextLayer = (
  surface: HTMLElement,
  doc: Document
): PdfCapturedTextLayer => {
  const surfaceRect =
    typeof surface.getBoundingClientRect === 'function'
      ? surface.getBoundingClientRect()
      : null

  if (typeof doc.createTreeWalker === 'function') {
    const { fragments, fallbackLines } = collectWalkerTextLayer(
      surface,
      surfaceRect,
      doc
    )
    return {
      surfaceWidthPx: surfaceRect?.width ?? 0,
      surfaceHeightPx: surfaceRect?.height ?? 0,
      fragments,
      fallbackLines
    }
  }

  const fallbackLines = (surface.textContent ?? '')
    .split(/\r?\n/)
    .map((line) => sanitizePdfText(line).replace(/\s+/g, ' ').trim())
    .filter(Boolean)

  return {
    surfaceWidthPx: surfaceRect?.width ?? 0,
    surfaceHeightPx: surfaceRect?.height ?? 0,
    fragments: [],
    fallbackLines
  }
}

const renderSliceTextLayer = ({
  pdf,
  textLayer,
  slice,
  sliceIndex,
  totalSlices,
  canvasWidth,
  canvasHeight,
  renderWidthMm,
  marginMm
}: {
  pdf: PdfDocumentLike
  textLayer: PdfCapturedTextLayer
  slice: PdfPageSlice
  sliceIndex: number
  totalSlices: number
  canvasWidth: number
  canvasHeight: number
  renderWidthMm: number
  marginMm: number
}) => {
  if (typeof pdf.text !== 'function') {
    return
  }

  if (
    textLayer.fragments.length === 0 ||
    textLayer.surfaceWidthPx <= 0 ||
    textLayer.surfaceHeightPx <= 0
  ) {
    if (sliceIndex === 0 && textLayer.fallbackLines.length > 0) {
      pdf.setFontSize?.(8)
      pdf.text(textLayer.fallbackLines, marginMm, marginMm, {
        baseline: 'top',
        renderingMode: 'invisible',
        maxWidth: renderWidthMm
      })
    }
    return
  }

  const scaleYToCanvas = canvasHeight / textLayer.surfaceHeightPx
  const mmPerCanvasPx = renderWidthMm / canvasWidth
  const mmPerSurfaceX = renderWidthMm / textLayer.surfaceWidthPx
  const mmPerSurfaceY = scaleYToCanvas * mmPerCanvasPx
  const sliceEndY = slice.sourceY + slice.sourceHeight
  const isLastSlice = sliceIndex === totalSlices - 1

  textLayer.fragments.forEach((fragment) => {
    const canvasY = fragment.yPx * scaleYToCanvas
    if (canvasY < slice.sourceY || (!isLastSlice && canvasY >= sliceEndY)) {
      return
    }
    const xMm =
      marginMm +
      Math.min(renderWidthMm, Math.max(0, fragment.xPx * mmPerSurfaceX))
    const yMm =
      marginMm + Math.max(0, (canvasY - slice.sourceY) * mmPerCanvasPx)
    const availableWidthMm = Math.max(8, renderWidthMm - (xMm - marginMm))
    const maxWidth = Math.min(
      availableWidthMm,
      Math.max(8, fragment.widthPx * mmPerSurfaceX * 1.15)
    )
    const fontSizePt = Math.max(
      5,
      Math.min(24, fragment.fontSizePx * mmPerSurfaceY * POINTS_PER_MM)
    )
    pdf.setFontSize?.(fontSizePt)
    pdf.text?.(fragment.text, xMm, yMm, {
      baseline: 'top',
      renderingMode: 'invisible',
      maxWidth
    })
  })
}

const isSafeHttpUrl = (url: string): boolean =>
  url.startsWith('https://') || url.startsWith('http://')

const renderPageSourceFooter = ({
  pdf,
  sourceUrl,
  isDark,
  marginMm,
  pageHeightMm,
  renderWidthMm
}: {
  pdf: PdfDocumentLike
  sourceUrl: string
  isDark: boolean
  marginMm: number
  pageHeightMm: number
  renderWidthMm: number
}) => {
  const safeLabel = sanitizePdfText(`Source: ${sourceUrl}`)
  const footerRgb = isDark ? DARK_FOOTER_RGB : LIGHT_FOOTER_RGB
  const footerY = pageHeightMm - marginMm - 1.5

  pdf.setFontSize?.(7.5)
  pdf.setTextColor?.(footerRgb[0], footerRgb[1], footerRgb[2])

  if (isSafeHttpUrl(sourceUrl) && typeof pdf.textWithLink === 'function') {
    pdf.textWithLink(safeLabel, marginMm, footerY, { url: sourceUrl })
    return
  }

  pdf.text?.(safeLabel, marginMm, footerY, {
    renderingMode: 'fill',
    maxWidth: renderWidthMm
  })
}

export const exportElementToPdf = async ({
  element,
  filename,
  loadLibraries,
  shouldCancel,
  sourceUrl,
  captureTimeoutMs = PDF_CAPTURE_TIMEOUT_MS,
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
  sourceUrl?: string
  captureTimeoutMs?: number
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
  const isDark = themeBg.hex === PDF_DARK_BACKGROUND
  const { surface, cleanup } = prepareOffscreenCaptureSurface(
    element,
    themeBg.hex,
    doc
  )

  let canvas: HTMLCanvasElement
  let textLayer: PdfCapturedTextLayer
  try {
    canvas = await captureCanvasWithTimeout(
      toCanvas(surface, {
        backgroundColor: themeBg.hex,
        pixelRatio,
        skipFonts: true,
        cacheBust: false,
        filter: shouldIncludeNodeInPdfCapture
      }),
      captureTimeoutMs
    )
    if (shouldCancel?.()) {
      return false
    }
    textLayer = extractPdfTextLayer(surface, doc)
  } finally {
    cleanup()
  }

  const normalizedSourceUrl = sourceUrl?.trim() || undefined
  const footerHeightMm = normalizedSourceUrl ? PDF_FOOTER_HEIGHT_MM : 0
  const { renderWidthMm, slices } = computePdfPageSlices({
    canvasWidth: canvas.width,
    canvasHeight: canvas.height,
    pageWidthMm,
    pageHeightMm,
    marginMm,
    footerHeightMm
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

    renderSliceTextLayer({
      pdf,
      textLayer,
      slice,
      sliceIndex: index,
      totalSlices: slices.length,
      canvasWidth: canvas.width,
      canvasHeight: canvas.height,
      renderWidthMm,
      marginMm
    })

    if (normalizedSourceUrl) {
      renderPageSourceFooter({
        pdf,
        sourceUrl: normalizedSourceUrl,
        isDark,
        marginMm,
        pageHeightMm,
        renderWidthMm
      })
    }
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
