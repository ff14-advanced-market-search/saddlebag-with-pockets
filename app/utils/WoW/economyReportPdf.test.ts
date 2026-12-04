import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  buildRetailEconomyReport,
  type RetailEconomyReportItem
} from './economyReports'
import {
  DARK_PDF_PALETTE,
  downloadRetailEconomyReportPdf,
  getPdfThemePalette,
  LIGHT_PDF_PALETTE,
  renderRetailEconomyReportPdf,
  sanitizePdfText,
  type PdfDocLike
} from './economyReportPdf.client'

const mockSave = vi.fn()
let lastCreatedMockDoc: ReturnType<typeof createMockPdfDoc> | null = null

vi.mock('jspdf', () => ({
  jsPDF: vi.fn().mockImplementation(() => {
    lastCreatedMockDoc = createMockPdfDoc({ save: mockSave })
    return lastCreatedMockDoc
  })
}))

function createMockPdfDoc(overrides?: {
  pageHeight?: number
  save?: ReturnType<typeof vi.fn>
}) {
  let pageCount = 1
  const textCalls: Array<string> = []
  const save = overrides?.save ?? vi.fn()
  const addPage = vi.fn(() => {
    pageCount += 1
  })
  const setPage = vi.fn()
  const setFillColor = vi.fn()

  const doc: PdfDocLike = {
    internal: {
      pageSize: {
        getWidth: () => 210,
        getHeight: () => overrides?.pageHeight ?? 297
      }
    },
    setFillColor,
    setDrawColor: vi.fn(),
    setTextColor: vi.fn(),
    setLineWidth: vi.fn(),
    setFont: vi.fn(),
    setFontSize: vi.fn(),
    rect: vi.fn(),
    roundedRect: vi.fn(),
    line: vi.fn(),
    text: vi.fn((content: string | string[]) => {
      if (Array.isArray(content)) {
        textCalls.push(...content)
      } else {
        textCalls.push(content)
      }
    }),
    getTextWidth: (value: string) => value.length * 1.6,
    splitTextToSize: (value: string) => [value],
    addPage,
    getNumberOfPages: () => pageCount,
    setPage,
    save
  }

  return Object.assign(doc, {
    _textCalls: textCalls,
    _addPage: addPage,
    _setPage: setPage,
    _setFillColor: setFillColor,
    _save: save
  })
}

const makeItem = (
  itemID: number,
  itemName: string,
  minPrice: number,
  historicPrice: number,
  salesPerDay: number,
  currentMarketValue: number,
  historicMarketValue: number,
  percentChange: number,
  state: RetailEconomyReportItem['state']
): RetailEconomyReportItem => ({
  itemID,
  itemName,
  item_class: 7,
  item_subclass: 7,
  minPrice,
  historicPrice,
  salesPerDay,
  currentMarketValue,
  historicMarketValue,
  percentChange,
  state
})

const sampleItems: Array<RetailEconomyReportItem> = [
  makeItem(
    152579,
    'Storm Silver Ore',
    14.45,
    15.68,
    1733659,
    25051372,
    27183773,
    -7.84,
    'stable'
  ),
  makeItem(
    5637,
    'Large Fang',
    197,
    3.4,
    3470,
    683590,
    11798,
    5694.12,
    'spiking'
  ),
  makeItem(
    238378,
    'Shimmersiren',
    20.8,
    39.54,
    62123,
    1292158,
    2456343,
    -47.4,
    'crashing'
  )
]

afterEach(() => {
  vi.useRealTimers()
})

describe('Retail WoW economy report PDF helper', () => {
  it('selects light and dark palettes cleanly and preserves apostrophes when sanitizing', () => {
    expect(getPdfThemePalette(false)).toBe(LIGHT_PDF_PALETTE)
    expect(getPdfThemePalette(true)).toBe(DARK_PDF_PALETTE)

    expect(sanitizePdfText('3.4g → 197g • ≥ 100 × 2 — NA')).toBe(
      '3.4g -> 197g | >= 100 x 2 - NA'
    )
    expect(sanitizePdfText('Artisan\u2019s Thread & \u201CQuotes\u201D')).toBe(
      'Artisan\'s Thread & "Quotes"'
    )
    expect(sanitizePdfText('Storm Silver Ore')).toBe('Storm Silver Ore')
  })

  it('renders header, spiking, crashing, top markets, and page numbers', () => {
    const doc = createMockPdfDoc()
    const report = buildRetailEconomyReport(sampleItems)

    renderRetailEconomyReportPdf(doc, {
      region: 'NA',
      report,
      totalItemsEvaluated: 200,
      shareUrl: 'https://saddlebagexchange.com/wow/economy-reports?region=NA',
      darkMode: true,
      generatedAt: new Date('2026-12-03T18:00:00Z')
    })

    const combined = doc._textCalls.join('\n')
    expect(combined).toContain('WoW Retail Commodities Economy Reports')
    expect(combined).toContain('NA Region | Commodities')
    expect(combined).toContain('Top 5 Spiking')
    expect(combined).toContain('Top 5 Crashing')
    expect(combined).toContain('Top 10 Biggest Markets')
    expect(combined).toContain('Storm Silver Ore')
    expect(combined).toContain('25,051,372g')
    expect(combined).toContain('+5,694.12%')
    expect(combined).toContain('-47.4%')
    expect(combined).toContain('Generated 2026-12-03 UTC')
    expect(combined).toContain('Page 1 of 1')
    expect(doc._setFillColor).toHaveBeenCalledWith(
      DARK_PDF_PALETTE.pageBg[0],
      DARK_PDF_PALETTE.pageBg[1],
      DARK_PDF_PALETTE.pageBg[2]
    )
  })

  it('keeps percent pills out of historic prices and long mover names using real jsPDF font metrics', async () => {
    const { jsPDF: RealJsPDF } = await vi.importActual<typeof import('jspdf')>(
      'jspdf'
    )
    const realDoc = new RealJsPDF({
      orientation: 'portrait',
      unit: 'mm',
      format: 'a4'
    })

    const recordedText: Array<{
      content: string
      x: number
      y: number
      width: number
      align?: 'left' | 'center' | 'right'
    }> = []
    const recordedRoundedRects: Array<{
      x: number
      y: number
      w: number
      h: number
    }> = []

    const origText = realDoc.text.bind(realDoc)
    const origRoundedRect = realDoc.roundedRect.bind(realDoc)

    vi.spyOn(realDoc, 'text').mockImplementation(((
      text: string | string[],
      x: number,
      y: number,
      options?: { align?: 'left' | 'center' | 'right' }
    ) => {
      const content = Array.isArray(text) ? text.join(' ') : text
      recordedText.push({
        content,
        x,
        y,
        width: realDoc.getTextWidth(content),
        align: options?.align
      })
      return origText(text, x, y, options)
    }) as typeof realDoc.text)

    vi.spyOn(realDoc, 'roundedRect').mockImplementation(((
      x: number,
      y: number,
      w: number,
      h: number,
      rx: number,
      ry: number,
      style?: string
    ) => {
      recordedRoundedRects.push({ x, y, w, h })
      return origRoundedRect(x, y, w, h, rx, ry, style)
    }) as typeof realDoc.roundedRect)

    const extremeItems: Array<RetailEconomyReportItem> = [
      makeItem(
        9001,
        'Artisan\u2019s Extraordinarily Long Enchanted Woven Commodity Name',
        89786.67,
        1.0,
        500,
        44893335,
        500,
        8978666.55,
        'spiking'
      ),
      makeItem(
        238378,
        'Shimmersiren',
        20.8,
        39.54,
        62123,
        1292158,
        2456343,
        -47.4,
        'crashing'
      )
    ]

    renderRetailEconomyReportPdf(realDoc as unknown as PdfDocLike, {
      region: 'NA',
      report: buildRetailEconomyReport(extremeItems),
      totalItemsEvaluated: 2,
      shareUrl: 'https://saddlebagexchange.com/wow/economy-reports?region=NA',
      darkMode: false,
      generatedAt: new Date('2026-12-03T18:00:00Z')
    })

    // Curved apostrophe should be preserved as a straight apostrophe
    const artisanLabels = recordedText.filter((entry) =>
      entry.content.includes("Artisan's")
    )
    expect(artisanLabels.length).toBeGreaterThanOrEqual(2)
    expect(
      recordedText.some((entry) => entry.content.includes('Artisans'))
    ).toBe(false)

    // Normal percent values retain their exact formatting
    expect(recordedText.some((entry) => entry.content === '-47.4%')).toBe(true)

    // Table historic price right edge vs extreme percent pill left edge
    const historicPriceEntry = recordedText.find(
      (entry) => entry.content === '1g' && entry.align === 'right'
    )
    expect(historicPriceEntry).toBeDefined()
    const tableRowY = historicPriceEntry!.y
    const tablePill = recordedRoundedRects.find(
      (rect) =>
        Math.abs(rect.h - 4.8) < 0.01 &&
        rect.y <= tableRowY &&
        rect.y + rect.h >= tableRowY - 2 &&
        rect.x > 130
    )
    expect(tablePill).toBeDefined()
    expect(tablePill!.x).toBeGreaterThan(historicPriceEntry!.x)

    // Mover card name right edge must stay strictly left of its percent pill
    const moverNameEntry = artisanLabels.find(
      (entry) => entry.y < tableRowY - 10
    )
    expect(moverNameEntry).toBeDefined()
    const moverPill = recordedRoundedRects.find(
      (rect) =>
        Math.abs(rect.h - 4.8) < 0.01 &&
        Math.abs(rect.y + rect.h / 2 - (moverNameEntry!.y - 0.6)) < 1.5
    )
    expect(moverPill).toBeDefined()
    expect(moverNameEntry!.x + moverNameEntry!.width).toBeLessThan(moverPill!.x)
  })

  it('paginates cleanly when content exceeds page height and handles empty reports', () => {
    const manyItems: Array<RetailEconomyReportItem> = Array.from(
      { length: 10 },
      (_, index) => ({
        ...sampleItems[0],
        itemID: 100 + index,
        itemName: `Commodity ${index + 1}`,
        currentMarketValue: 1000000 - index * 50000
      })
    )
    const constrainedDoc = createMockPdfDoc({ pageHeight: 105 })
    renderRetailEconomyReportPdf(constrainedDoc, {
      region: 'EU',
      report: buildRetailEconomyReport(manyItems),
      totalItemsEvaluated: manyItems.length,
      shareUrl: 'https://saddlebagexchange.com/wow/economy-reports?region=EU'
    })

    expect(constrainedDoc._addPage).toHaveBeenCalled()
    expect(constrainedDoc.getNumberOfPages()).toBeGreaterThan(1)
    expect(constrainedDoc._textCalls.join('\n')).toContain(
      'Top 10 Biggest Markets (continued)'
    )

    const emptyDoc = createMockPdfDoc()
    renderRetailEconomyReportPdf(emptyDoc, {
      region: 'EU',
      report: buildRetailEconomyReport([]),
      totalItemsEvaluated: 0,
      shareUrl: 'https://saddlebagexchange.com/wow/economy-reports?region=EU'
    })
    expect(emptyDoc._textCalls.join('\n')).toContain(
      'No commodity market data available for this region right now.'
    )
  })

  it('dynamically imports jspdf and uses one shared generation date for PDF and filename', async () => {
    mockSave.mockClear()

    const explicitFilename = await downloadRetailEconomyReportPdf({
      region: 'EU',
      report: buildRetailEconomyReport(sampleItems),
      totalItemsEvaluated: sampleItems.length,
      shareUrl: 'https://saddlebagexchange.com/wow/economy-reports?region=EU',
      darkMode: false,
      generatedAt: new Date('2026-12-03T18:00:00Z')
    })

    expect(explicitFilename).toBe(
      'wow-retail-commodities-economy-report-eu-2026-12-03.pdf'
    )
    expect(mockSave).toHaveBeenCalledWith(explicitFilename)

    // Even when omitted, PDF content and filename share a single clock read
    vi.useFakeTimers()
    vi.setSystemTime(new Date('2026-12-03T23:59:59.999Z'))
    const sharedDateFilename = await downloadRetailEconomyReportPdf({
      region: 'NA',
      report: buildRetailEconomyReport(sampleItems),
      totalItemsEvaluated: sampleItems.length,
      shareUrl: 'https://saddlebagexchange.com/wow/economy-reports?region=NA'
    })
    expect(sharedDateFilename).toBe(
      'wow-retail-commodities-economy-report-na-2026-12-03.pdf'
    )
    expect(lastCreatedMockDoc?._textCalls.join('\n')).toContain(
      'Generated 2026-12-03 UTC'
    )
  })
})
