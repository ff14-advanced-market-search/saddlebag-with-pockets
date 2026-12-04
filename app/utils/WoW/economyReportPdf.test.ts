import { describe, expect, it, vi } from 'vitest'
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

vi.mock('jspdf', () => ({
  jsPDF: vi.fn().mockImplementation(() => createMockPdfDoc({ save: mockSave }))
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

const sampleItems: Array<RetailEconomyReportItem> = [
  {
    itemID: 152579,
    itemName: 'Storm Silver Ore',
    item_class: 7,
    item_subclass: 7,
    minPrice: 14.45,
    historicPrice: 15.68,
    salesPerDay: 1733659,
    currentMarketValue: 25051372,
    historicMarketValue: 27183773,
    percentChange: -7.84,
    state: 'stable'
  },
  {
    itemID: 5637,
    itemName: 'Large Fang',
    item_class: 7,
    item_subclass: 11,
    minPrice: 197,
    historicPrice: 3.4,
    salesPerDay: 3470,
    currentMarketValue: 683590,
    historicMarketValue: 11798,
    percentChange: 5694.12,
    state: 'spiking'
  },
  {
    itemID: 238378,
    itemName: 'Shimmersiren',
    item_class: 7,
    item_subclass: 8,
    minPrice: 20.8,
    historicPrice: 39.54,
    salesPerDay: 62123,
    currentMarketValue: 1292158,
    historicMarketValue: 2456343,
    percentChange: -47.4,
    state: 'crashing'
  }
]

describe('Retail WoW economy report PDF helper', () => {
  it('selects light and dark palettes cleanly and sanitizes non-WinAnsi symbols', () => {
    expect(getPdfThemePalette(false)).toBe(LIGHT_PDF_PALETTE)
    expect(getPdfThemePalette(true)).toBe(DARK_PDF_PALETTE)

    expect(sanitizePdfText('3.4g → 197g • ≥ 100 × 2 — NA')).toBe(
      '3.4g -> 197g | >= 100 x 2 - NA'
    )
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

  it('dynamically imports jspdf and saves the report with a descriptive filename', async () => {
    mockSave.mockClear()

    const filename = await downloadRetailEconomyReportPdf({
      region: 'EU',
      report: buildRetailEconomyReport(sampleItems),
      totalItemsEvaluated: sampleItems.length,
      shareUrl: 'https://saddlebagexchange.com/wow/economy-reports?region=EU',
      darkMode: false,
      generatedAt: new Date('2026-12-03T18:00:00Z')
    })

    expect(filename).toBe(
      'wow-retail-commodities-economy-report-eu-2026-12-03.pdf'
    )
    expect(mockSave).toHaveBeenCalledWith(filename)
  })
})
