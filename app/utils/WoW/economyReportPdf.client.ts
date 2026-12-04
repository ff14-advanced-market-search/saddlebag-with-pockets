import type { WoWServerRegion } from '~/requests/WoW/types'
import {
  buildRetailEconomyReportPdfFilename,
  formatRetailGold,
  formatRetailPercentChange,
  formatRetailSalesPerDay,
  getRetailRegionLabel,
  MIN_RETAIL_MOVER_DAILY_VOLUME_GOLD,
  MIN_RETAIL_MOVER_HISTORIC_PRICE_GOLD,
  RETAIL_ECONOMY_REPORT_MIN_SALES_PER_DAY,
  type RetailEconomyReport,
  type RetailEconomyReportItem
} from './economyReports'

export type RgbColor = readonly [number, number, number]

export interface PdfThemePalette {
  pageBg: RgbColor
  cardBg: RgbColor
  cardBorder: RgbColor
  divider: RgbColor
  headingText: RgbColor
  bodyText: RgbColor
  mutedText: RgbColor
  linkText: RgbColor
  goldText: RgbColor
  headerAccentBar: RgbColor
  regionPillBg: RgbColor
  regionPillText: RgbColor
  spikingHeaderBg: RgbColor
  spikingHeaderBorder: RgbColor
  spikingBadgeBg: RgbColor
  spikingBadgeText: RgbColor
  crashingHeaderBg: RgbColor
  crashingHeaderBorder: RgbColor
  crashingBadgeBg: RgbColor
  crashingBadgeText: RgbColor
  neutralBadgeBg: RgbColor
  neutralBadgeText: RgbColor
  marketsHeaderBg: RgbColor
  marketsHeaderBorder: RgbColor
  tableHeadBg: RgbColor
  tableHeadText: RgbColor
  tableRowAltBg: RgbColor
  commodityChipBg: RgbColor
  commodityChipText: RgbColor
  footerBg: RgbColor
}

export interface PdfDocLike {
  internal: {
    pageSize: {
      getWidth: () => number
      getHeight: () => number
    }
  }
  setFillColor: (r: number, g: number, b: number) => unknown
  setDrawColor: (r: number, g: number, b: number) => unknown
  setTextColor: (r: number, g: number, b: number) => unknown
  setLineWidth: (width: number) => unknown
  setFont: (fontName: string, fontStyle?: string) => unknown
  setFontSize: (size: number) => unknown
  rect: (x: number, y: number, w: number, h: number, style?: string) => unknown
  roundedRect: (
    x: number,
    y: number,
    w: number,
    h: number,
    rx: number,
    ry: number,
    style?: string
  ) => unknown
  line: (x1: number, y1: number, x2: number, y2: number) => unknown
  text: (
    text: string | string[],
    x: number,
    y: number,
    options?: { align?: 'left' | 'center' | 'right' }
  ) => unknown
  getTextWidth: (text: string) => number
  splitTextToSize: (text: string, maxWidth: number) => string[]
  addPage: () => unknown
  getNumberOfPages: () => number
  setPage: (pageNumber: number) => unknown
  save: (filename: string) => unknown
}

export interface RetailEconomyReportPdfOptions {
  region: WoWServerRegion
  report: RetailEconomyReport
  totalItemsEvaluated: number
  shareUrl: string
  darkMode?: boolean
  generatedAt?: Date
}

const PALETTE_PAIRS: Record<
  keyof PdfThemePalette,
  readonly [RgbColor, RgbColor]
> = {
  pageBg: [
    [248, 250, 252],
    [15, 23, 42]
  ],
  cardBg: [
    [255, 255, 255],
    [30, 41, 59]
  ],
  cardBorder: [
    [226, 232, 240],
    [51, 65, 85]
  ],
  divider: [
    [241, 245, 249],
    [51, 65, 85]
  ],
  headingText: [
    [15, 23, 42],
    [248, 250, 252]
  ],
  bodyText: [
    [51, 65, 85],
    [203, 213, 225]
  ],
  mutedText: [
    [100, 116, 139],
    [148, 163, 184]
  ],
  linkText: [
    [29, 78, 216],
    [96, 165, 250]
  ],
  goldText: [
    [180, 83, 9],
    [251, 191, 36]
  ],
  headerAccentBar: [
    [37, 99, 235],
    [59, 130, 246]
  ],
  regionPillBg: [
    [219, 234, 254],
    [30, 58, 138]
  ],
  regionPillText: [
    [30, 64, 175],
    [191, 219, 254]
  ],
  spikingHeaderBg: [
    [236, 253, 245],
    [6, 78, 59]
  ],
  spikingHeaderBorder: [
    [167, 243, 208],
    [6, 95, 70]
  ],
  spikingBadgeBg: [
    [209, 250, 229],
    [6, 78, 59]
  ],
  spikingBadgeText: [
    [6, 95, 70],
    [110, 231, 183]
  ],
  crashingHeaderBg: [
    [254, 242, 242],
    [69, 10, 10]
  ],
  crashingHeaderBorder: [
    [254, 202, 202],
    [127, 29, 29]
  ],
  crashingBadgeBg: [
    [254, 226, 226],
    [69, 10, 10]
  ],
  crashingBadgeText: [
    [153, 27, 27],
    [252, 165, 165]
  ],
  neutralBadgeBg: [
    [241, 245, 249],
    [51, 65, 85]
  ],
  neutralBadgeText: [
    [51, 65, 85],
    [226, 232, 240]
  ],
  marketsHeaderBg: [
    [239, 246, 255],
    [23, 37, 84]
  ],
  marketsHeaderBorder: [
    [191, 219, 254],
    [30, 64, 175]
  ],
  tableHeadBg: [
    [248, 250, 252],
    [15, 23, 42]
  ],
  tableHeadText: [
    [71, 85, 105],
    [148, 163, 184]
  ],
  tableRowAltBg: [
    [248, 250, 252],
    [23, 33, 50]
  ],
  commodityChipBg: [
    [241, 245, 249],
    [51, 65, 85]
  ],
  commodityChipText: [
    [71, 85, 105],
    [203, 213, 225]
  ],
  footerBg: [
    [241, 245, 249],
    [30, 41, 59]
  ]
}

const buildThemePalette = (index: 0 | 1): PdfThemePalette =>
  Object.fromEntries(
    Object.entries(PALETTE_PAIRS).map(([key, pair]) => [key, pair[index]])
  ) as unknown as PdfThemePalette

export const LIGHT_PDF_PALETTE: PdfThemePalette = buildThemePalette(0)
export const DARK_PDF_PALETTE: PdfThemePalette = buildThemePalette(1)

export const getPdfThemePalette = (darkMode: boolean): PdfThemePalette =>
  darkMode ? DARK_PDF_PALETTE : LIGHT_PDF_PALETTE

/**
 * Built-in jsPDF Helvetica uses WinAnsiEncoding; normalize symbols such as
 * smart quotes, arrows, and math inequalities so exported PDFs never lose
 * apostrophes or render garbled glyphs.
 */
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

const applyFill = (doc: PdfDocLike, color: RgbColor) => {
  doc.setFillColor(color[0], color[1], color[2])
}

const applyDraw = (doc: PdfDocLike, color: RgbColor) => {
  doc.setDrawColor(color[0], color[1], color[2])
}

const applyText = (doc: PdfDocLike, color: RgbColor) => {
  doc.setTextColor(color[0], color[1], color[2])
}

const truncateToWidth = (
  doc: PdfDocLike,
  rawText: string,
  maxWidth: number
): string => {
  const clean = sanitizePdfText(rawText)
  if (doc.getTextWidth(clean) <= maxWidth) return clean
  const ellipsis = '...'
  let end = clean.length
  while (
    end > 1 &&
    doc.getTextWidth(clean.slice(0, end) + ellipsis) > maxWidth
  ) {
    end -= 1
  }
  return clean.slice(0, end).trimEnd() + ellipsis
}

const formatCompactRetailPercentChange = (percentChange: number): string => {
  if (!Number.isFinite(percentChange)) return '0%'
  const sign = percentChange > 0 ? '+' : percentChange < 0 ? '-' : ''
  const abs = Math.abs(percentChange)
  if (abs >= 1_000_000_000) {
    return `${sign}${(abs / 1_000_000_000).toFixed(1).replace(/\.0$/, '')}B%`
  }
  if (abs >= 1_000_000) {
    return `${sign}${(abs / 1_000_000).toFixed(1).replace(/\.0$/, '')}M%`
  }
  if (abs >= 10_000) {
    return `${sign}${(abs / 1_000).toFixed(1).replace(/\.0$/, '')}K%`
  }
  return formatRetailPercentChange(percentChange)
}

interface PercentPillLayout {
  label: string
  fontSize: number
  pillWidth: number
  pillHeight: number
}

const measurePercentPill = (
  doc: PdfDocLike,
  percentChange: number,
  maxWidth: number
): PercentPillLayout => {
  const fullLabel = sanitizePdfText(formatRetailPercentChange(percentChange))
  const compactLabel = sanitizePdfText(
    formatCompactRetailPercentChange(percentChange)
  )
  const pillHeight = 4.8
  const minPillWidth = Math.min(13, maxWidth)
  const paddingForSize = (size: number) => (size >= 7 ? 5 : 3.2)

  const candidates: Array<{ label: string; fontSize: number }> = [
    { label: fullLabel, fontSize: 7.5 },
    { label: fullLabel, fontSize: 6.5 },
    { label: fullLabel, fontSize: 5.6 }
  ]
  if (compactLabel !== fullLabel) {
    candidates.push(
      { label: compactLabel, fontSize: 7.5 },
      { label: compactLabel, fontSize: 6.5 },
      { label: compactLabel, fontSize: 5.6 }
    )
  }

  doc.setFont('helvetica', 'bold')
  for (const candidate of candidates) {
    doc.setFontSize(candidate.fontSize)
    const width = Math.max(
      doc.getTextWidth(candidate.label) + paddingForSize(candidate.fontSize),
      minPillWidth
    )
    if (width <= maxWidth) {
      return {
        label: candidate.label,
        fontSize: candidate.fontSize,
        pillWidth: width,
        pillHeight
      }
    }
  }

  const fallbackFontSize = 5.4
  doc.setFontSize(fallbackFontSize)
  const fallbackPadding = 2.4
  const truncated = truncateToWidth(
    doc,
    compactLabel,
    Math.max(maxWidth - fallbackPadding, 4)
  )
  return {
    label: truncated,
    fontSize: fallbackFontSize,
    pillWidth: Math.min(
      Math.max(doc.getTextWidth(truncated) + fallbackPadding, minPillWidth),
      maxWidth
    ),
    pillHeight
  }
}

const drawPercentPill = ({
  doc,
  percentChange,
  rightX,
  centerY,
  palette,
  maxWidth = Number.POSITIVE_INFINITY,
  layout
}: {
  doc: PdfDocLike
  percentChange: number
  rightX: number
  centerY: number
  palette: PdfThemePalette
  maxWidth?: number
  layout?: PercentPillLayout
}) => {
  const pill = layout ?? measurePercentPill(doc, percentChange, maxWidth)
  const pillX = rightX - pill.pillWidth
  const pillY = centerY - pill.pillHeight / 2

  const bg =
    percentChange > 0
      ? palette.spikingBadgeBg
      : percentChange < 0
      ? palette.crashingBadgeBg
      : palette.neutralBadgeBg
  const fg =
    percentChange > 0
      ? palette.spikingBadgeText
      : percentChange < 0
      ? palette.crashingBadgeText
      : palette.neutralBadgeText

  applyFill(doc, bg)
  doc.roundedRect(pillX, pillY, pill.pillWidth, pill.pillHeight, 2.2, 2.2, 'F')
  doc.setFont('helvetica', 'bold')
  doc.setFontSize(pill.fontSize)
  applyText(doc, fg)
  doc.text(pill.label, pillX + pill.pillWidth / 2, centerY + 1.0, {
    align: 'center'
  })
}

const drawMoverCard = ({
  doc,
  x,
  y,
  width,
  cardHeight,
  title,
  subtitle,
  items,
  variant,
  emptyText,
  palette
}: {
  doc: PdfDocLike
  x: number
  y: number
  width: number
  cardHeight: number
  title: string
  subtitle: string
  items: Array<RetailEconomyReportItem>
  variant: 'spiking' | 'crashing'
  emptyText: string
  palette: PdfThemePalette
}) => {
  const isSpiking = variant === 'spiking'
  const headerHeight = 13.5
  const rowHeight = 12.2

  // Card background & border
  applyFill(doc, palette.cardBg)
  applyDraw(doc, palette.cardBorder)
  doc.setLineWidth(0.3)
  doc.roundedRect(x, y, width, cardHeight, 2.5, 2.5, 'FD')

  // Tinted header bar
  applyFill(doc, isSpiking ? palette.spikingHeaderBg : palette.crashingHeaderBg)
  doc.roundedRect(x + 0.2, y + 0.2, width - 0.4, headerHeight, 2.2, 2.2, 'F')
  doc.rect(x + 0.2, y + headerHeight - 2.5, width - 0.4, 2.7, 'F')

  applyDraw(
    doc,
    isSpiking ? palette.spikingHeaderBorder : palette.crashingHeaderBorder
  )
  doc.setLineWidth(0.25)
  doc.line(x, y + headerHeight, x + width, y + headerHeight)

  // Header indicator + title
  applyFill(
    doc,
    isSpiking ? palette.spikingBadgeText : palette.crashingBadgeText
  )
  doc.roundedRect(x + 3.5, y + 3.2, 2, 4.5, 0.8, 0.8, 'F')

  doc.setFont('helvetica', 'bold')
  doc.setFontSize(10)
  applyText(doc, palette.headingText)
  doc.text(sanitizePdfText(title), x + 7.2, y + 6.4)

  doc.setFont('helvetica', 'normal')
  doc.setFontSize(6.8)
  applyText(doc, palette.mutedText)
  doc.text(truncateToWidth(doc, subtitle, width - 7), x + 3.5, y + 10.9)

  const contentStartY = y + headerHeight

  if (items.length === 0) {
    doc.setFont('helvetica', 'normal')
    doc.setFontSize(8)
    applyText(doc, palette.mutedText)
    const wrapped = doc.splitTextToSize(sanitizePdfText(emptyText), width - 7)
    doc.text(wrapped, x + 3.5, contentStartY + 6.5)
    return
  }

  items.forEach((item, index) => {
    const rowTop = contentStartY + index * rowHeight
    if (index > 0) {
      applyDraw(doc, palette.divider)
      doc.setLineWidth(0.2)
      doc.line(x + 2, rowTop, x + width - 2, rowTop)
    }

    // Measure percentage pill first so long mover names never overlap it
    const pillRightX = x + width - 3.5
    const maxMoverPillWidth = Math.min(28, width * 0.35)
    const pillLayout = measurePercentPill(
      doc,
      item.percentChange,
      maxMoverPillWidth
    )
    const pillLeftX = pillRightX - pillLayout.pillWidth
    const nameX = x + 9.2
    const nameMaxWidth = Math.max(pillLeftX - nameX - 2.5, 10)

    // Rank + Item Name
    doc.setFont('helvetica', 'bold')
    doc.setFontSize(7.5)
    applyText(doc, palette.mutedText)
    const rankText = `#${index + 1}`
    doc.text(rankText, x + 3.5, rowTop + 4.8)

    doc.setFont('helvetica', 'bold')
    doc.setFontSize(8.2)
    applyText(doc, palette.linkText)
    doc.text(
      truncateToWidth(doc, item.itemName, nameMaxWidth),
      nameX,
      rowTop + 4.8
    )

    // Price move + daily volume + sales/day
    doc.setFont('helvetica', 'normal')
    doc.setFontSize(6.8)
    applyText(doc, palette.bodyText)
    const metricsLine = `${formatRetailGold(
      item.historicPrice
    )} -> ${formatRetailGold(item.minPrice)}  |  ${formatRetailGold(
      item.currentMarketValue
    )}/day  |  ${formatRetailSalesPerDay(item.salesPerDay)} sales/day`
    doc.text(
      truncateToWidth(doc, metricsLine, width - 7),
      x + 3.5,
      rowTop + 9.4
    )

    // Percent pill
    drawPercentPill({
      doc,
      percentChange: item.percentChange,
      rightX: pillRightX,
      centerY: rowTop + 4.2,
      palette,
      layout: pillLayout
    })
  })
}

export const renderRetailEconomyReportPdf = (
  doc: PdfDocLike,
  options: RetailEconomyReportPdfOptions
): void => {
  const {
    region,
    report,
    totalItemsEvaluated,
    shareUrl,
    darkMode = false,
    generatedAt = new Date()
  } = options

  const palette = getPdfThemePalette(darkMode)
  const regionLabel = getRetailRegionLabel(region)
  const pageWidth = doc.internal.pageSize.getWidth()
  const pageHeight = doc.internal.pageSize.getHeight()
  const margin = 12
  const contentWidth = pageWidth - margin * 2
  const bottomLimit = pageHeight - 14

  const paintPageBackground = () => {
    applyFill(doc, palette.pageBg)
    doc.rect(0, 0, pageWidth, pageHeight, 'F')
  }

  const startNewPage = (): number => {
    doc.addPage()
    paintPageBackground()
    return margin
  }

  paintPageBackground()
  let y = margin

  // 1. Header Card
  const headerHeight = 27
  applyFill(doc, palette.cardBg)
  applyDraw(doc, palette.cardBorder)
  doc.setLineWidth(0.3)
  doc.roundedRect(margin, y, contentWidth, headerHeight, 2.5, 2.5, 'FD')

  // Top blue accent stripe
  applyFill(doc, palette.headerAccentBar)
  doc.roundedRect(margin + 0.2, y + 0.2, contentWidth - 0.4, 2.2, 1.5, 1.5, 'F')

  // Region pill in top right
  const regionPillLabel = sanitizePdfText(`${regionLabel} | Commodities`)
  doc.setFont('helvetica', 'bold')
  doc.setFontSize(7.5)
  const regionPillWidth = doc.getTextWidth(regionPillLabel) + 6
  applyFill(doc, palette.regionPillBg)
  doc.roundedRect(
    margin + contentWidth - regionPillWidth - 4,
    y + 5.2,
    regionPillWidth,
    5.4,
    2.4,
    2.4,
    'F'
  )
  applyText(doc, palette.regionPillText)
  doc.text(
    regionPillLabel,
    margin + contentWidth - regionPillWidth / 2 - 4,
    y + 8.8,
    { align: 'center' }
  )

  // Title & subtitle
  doc.setFont('helvetica', 'bold')
  doc.setFontSize(14)
  applyText(doc, palette.headingText)
  doc.text('WoW Retail Commodities Economy Reports', margin + 4.5, y + 9.5)

  doc.setFont('helvetica', 'normal')
  doc.setFontSize(8.2)
  applyText(doc, palette.bodyText)
  doc.text(
    sanitizePdfText(
      `Snapshot of the biggest gold markets and sharpest price moves for ${regionLabel} commodities (${RETAIL_ECONOMY_REPORT_MIN_SALES_PER_DAY}+ est. sales/day).`
    ),
    margin + 4.5,
    y + 15.2
  )

  const generatedLabel = Number.isNaN(generatedAt.getTime())
    ? ''
    : `Generated ${generatedAt.toISOString().slice(0, 10)} UTC`
  doc.setFont('helvetica', 'normal')
  doc.setFontSize(7)
  applyText(doc, palette.mutedText)
  doc.text(
    truncateToWidth(doc, shareUrl, contentWidth - 52),
    margin + 4.5,
    y + 21.8
  )
  if (generatedLabel) {
    doc.text(generatedLabel, margin + contentWidth - 4.5, y + 21.8, {
      align: 'right'
    })
  }

  y += headerHeight + 5

  // 2. Two-Column Movers Section (Top 5 Spiking | Top 5 Crashing)
  const columnGap = 5
  const columnWidth = (contentWidth - columnGap) / 2
  const maxMoverRows = Math.max(
    report.topSpiking.length,
    report.topCrashing.length,
    1
  )
  const moverCardHeight = 13.5 + maxMoverRows * 12.2 + 2

  if (y + moverCardHeight > bottomLimit) {
    y = startNewPage()
  }

  drawMoverCard({
    doc,
    x: margin,
    y,
    width: columnWidth,
    cardHeight: moverCardHeight,
    title: 'Top 5 Spiking',
    subtitle: `Active commodities (${RETAIL_ECONOMY_REPORT_MIN_SALES_PER_DAY}+ est. sales/day) rising vs historic avg`,
    items: report.topSpiking,
    variant: 'spiking',
    emptyText: `No active commodities (${RETAIL_ECONOMY_REPORT_MIN_SALES_PER_DAY}+ est. sales/day) are spiking right now.`,
    palette
  })

  drawMoverCard({
    doc,
    x: margin + columnWidth + columnGap,
    y,
    width: columnWidth,
    cardHeight: moverCardHeight,
    title: 'Top 5 Crashing',
    subtitle: `Active commodities (${RETAIL_ECONOMY_REPORT_MIN_SALES_PER_DAY}+ est. sales/day) dropping vs historic avg`,
    items: report.topCrashing,
    variant: 'crashing',
    emptyText: `No active commodities (${RETAIL_ECONOMY_REPORT_MIN_SALES_PER_DAY}+ est. sales/day) are crashing right now.`,
    palette
  })

  y += moverCardHeight + 5

  // 3. Top 10 Biggest Markets Table Card (with clean pagination)
  const tableHeaderBarHeight = 13.5
  const columnHeaderHeight = 7.2
  const tableRowHeight = 8.4

  const colRankX = margin + 3
  const colItemX = margin + 9.5
  const colDailyRight = margin + 100
  const colCurrentRight = margin + 120
  const colHistoricRight = margin + 140
  const colChangeRight = margin + 163
  const colSalesRight = margin + contentWidth - 3
  const itemMaxWidth = colDailyRight - colItemX - 24

  const drawMarketsCardHeader = (
    startY: number,
    continued: boolean
  ): number => {
    // Header bar
    applyFill(doc, palette.marketsHeaderBg)
    applyDraw(doc, palette.cardBorder)
    doc.setLineWidth(0.3)
    doc.roundedRect(
      margin,
      startY,
      contentWidth,
      tableHeaderBarHeight,
      2.5,
      2.5,
      'FD'
    )
    applyDraw(doc, palette.marketsHeaderBorder)
    doc.setLineWidth(0.25)
    doc.line(
      margin,
      startY + tableHeaderBarHeight,
      margin + contentWidth,
      startY + tableHeaderBarHeight
    )

    doc.setFont('helvetica', 'bold')
    doc.setFontSize(10.5)
    applyText(doc, palette.headingText)
    doc.text(
      continued
        ? 'Top 10 Biggest Markets (continued)'
        : 'Top 10 Biggest Markets',
      margin + 4,
      startY + 6.4
    )

    doc.setFont('helvetica', 'normal')
    doc.setFontSize(7)
    applyText(doc, palette.mutedText)
    doc.text(
      sanitizePdfText(
        `Highest estimated daily gold earned (Current Min Price x Est. Daily Sales) among commodities with >= ${RETAIL_ECONOMY_REPORT_MIN_SALES_PER_DAY} est. sales/day.`
      ),
      margin + 4,
      startY + 11
    )

    // Table column header row
    const colY = startY + tableHeaderBarHeight
    applyFill(doc, palette.tableHeadBg)
    applyDraw(doc, palette.cardBorder)
    doc.setLineWidth(0.25)
    doc.rect(margin, colY, contentWidth, columnHeaderHeight, 'FD')

    doc.setFont('helvetica', 'bold')
    doc.setFontSize(7)
    applyText(doc, palette.tableHeadText)
    const baseline = colY + 4.8
    doc.text('#', colRankX, baseline)
    doc.text('ITEM', colItemX, baseline)
    doc.text('DAILY GOLD EARNED', colDailyRight, baseline, { align: 'right' })
    doc.text('CURRENT', colCurrentRight, baseline, { align: 'right' })
    doc.text('HISTORIC', colHistoricRight, baseline, { align: 'right' })
    doc.text('% CHANGE', colChangeRight, baseline, { align: 'right' })
    doc.text('SALES/DAY', colSalesRight, baseline, { align: 'right' })

    return colY + columnHeaderHeight
  }

  // Ensure at least header + column headers + 1 row fit on current page
  const minMarketsStartHeight =
    tableHeaderBarHeight + columnHeaderHeight + tableRowHeight + 2
  if (y + minMarketsStartHeight > bottomLimit) {
    y = startNewPage()
  }

  let tableBodyY = drawMarketsCardHeader(y, false)

  if (report.topMarkets.length === 0) {
    applyFill(doc, palette.cardBg)
    applyDraw(doc, palette.cardBorder)
    doc.setLineWidth(0.25)
    doc.rect(margin, tableBodyY, contentWidth, 11, 'FD')
    doc.setFont('helvetica', 'normal')
    doc.setFontSize(8)
    applyText(doc, palette.mutedText)
    doc.text(
      'No commodity market data available for this region right now.',
      margin + 4,
      tableBodyY + 6.8
    )
    y = tableBodyY + 11 + 5
  } else {
    report.topMarkets.forEach((item, index) => {
      if (tableBodyY + tableRowHeight > bottomLimit) {
        const nextY = startNewPage()
        tableBodyY = drawMarketsCardHeader(nextY, true)
      }

      const rowBg = index % 2 === 1 ? palette.tableRowAltBg : palette.cardBg
      applyFill(doc, rowBg)
      applyDraw(doc, palette.cardBorder)
      doc.setLineWidth(0.2)
      doc.rect(margin, tableBodyY, contentWidth, tableRowHeight, 'FD')

      const baseline = tableBodyY + 5.3

      doc.setFont('helvetica', 'bold')
      doc.setFontSize(7.8)
      applyText(doc, palette.mutedText)
      doc.text(String(index + 1), colRankX, baseline)

      doc.setFont('helvetica', 'bold')
      doc.setFontSize(8)
      applyText(doc, palette.linkText)
      doc.text(
        truncateToWidth(doc, item.itemName, itemMaxWidth),
        colItemX,
        baseline
      )

      doc.setFont('helvetica', 'bold')
      doc.setFontSize(7.8)
      applyText(doc, palette.goldText)
      doc.text(
        sanitizePdfText(formatRetailGold(item.currentMarketValue)),
        colDailyRight,
        baseline,
        { align: 'right' }
      )

      doc.setFont('helvetica', 'normal')
      doc.setFontSize(7.6)
      applyText(doc, palette.bodyText)
      doc.text(
        sanitizePdfText(formatRetailGold(item.minPrice)),
        colCurrentRight,
        baseline,
        { align: 'right' }
      )
      doc.text(
        sanitizePdfText(formatRetailGold(item.historicPrice)),
        colHistoricRight,
        baseline,
        { align: 'right' }
      )

      drawPercentPill({
        doc,
        percentChange: item.percentChange,
        rightX: colChangeRight,
        centerY: tableBodyY + tableRowHeight / 2,
        palette,
        maxWidth: colChangeRight - colHistoricRight - 2.5
      })

      doc.setFont('helvetica', 'normal')
      doc.setFontSize(7.6)
      applyText(doc, palette.bodyText)
      doc.text(
        sanitizePdfText(formatRetailSalesPerDay(item.salesPerDay)),
        colSalesRight,
        baseline,
        { align: 'right' }
      )

      tableBodyY += tableRowHeight
    })

    y = tableBodyY + 5
  }

  // 4. Footer methodology box
  const footerText = sanitizePdfText(
    `Computed from the top ${totalItemsEvaluated} region-wide retail commodities matching >= ${RETAIL_ECONOMY_REPORT_MIN_SALES_PER_DAY} est. sales/day on ${regionLabel}. Top 5 Crashing & Spiking also require >= ${formatRetailGold(
      MIN_RETAIL_MOVER_HISTORIC_PRICE_GOLD
    )} historic price and >= ${formatRetailGold(
      MIN_RETAIL_MOVER_DAILY_VOLUME_GOLD
    )} daily gold volume.`
  )
  doc.setFont('helvetica', 'normal')
  doc.setFontSize(7.2)
  const footerLines = doc.splitTextToSize(footerText, contentWidth - 8)
  const footerHeight = Math.max(footerLines.length * 3.8 + 5, 10)

  if (y + footerHeight > bottomLimit) {
    y = startNewPage()
  }

  applyFill(doc, palette.footerBg)
  applyDraw(doc, palette.cardBorder)
  doc.setLineWidth(0.25)
  doc.roundedRect(margin, y, contentWidth, footerHeight, 2, 2, 'FD')
  applyText(doc, palette.mutedText)
  doc.text(footerLines, margin + 4, y + 4.8)

  // 5. Page numbers on every page
  const pageCount = doc.getNumberOfPages()
  for (let page = 1; page <= pageCount; page += 1) {
    doc.setPage(page)
    doc.setFont('helvetica', 'normal')
    doc.setFontSize(7)
    applyText(doc, palette.mutedText)
    doc.text(
      `Saddlebag Exchange | WoW Retail Commodities Economy Report (${regionLabel})`,
      margin,
      pageHeight - 6
    )
    doc.text(
      `Page ${page} of ${pageCount}`,
      pageWidth - margin,
      pageHeight - 6,
      { align: 'right' }
    )
  }
}

export const downloadRetailEconomyReportPdf = async (
  options: RetailEconomyReportPdfOptions
): Promise<string> => {
  const { jsPDF } = await import('jspdf')
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4'
  }) as unknown as PdfDocLike

  const generatedAt = options.generatedAt ?? new Date()
  renderRetailEconomyReportPdf(doc, { ...options, generatedAt })
  const filename = buildRetailEconomyReportPdfFilename(
    options.region,
    generatedAt
  )
  doc.save(filename)
  return filename
}
