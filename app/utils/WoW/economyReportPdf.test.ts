import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createMockPdfDom } from '~/test/helpers/mockPdfDom'
import {
  PDF_DARK_BACKGROUND,
  PDF_LIGHT_BACKGROUND,
  PDF_PAGE_HEIGHT_MM,
  PDF_PAGE_MARGIN_MM,
  PDF_PAGE_WIDTH_MM
} from '~/utils/pdf/pageStyledPdf'
import { downloadRetailEconomyReportPdf } from './economyReportPdf.client'

const mockToCanvas = vi.fn()
const mockAddPage = vi.fn()
const mockSetFillColor = vi.fn()
const mockRect = vi.fn()
const mockAddImage = vi.fn()
const mockSave = vi.fn()

vi.mock('html-to-image', () => ({
  toCanvas: (...args: Array<unknown>) => mockToCanvas(...args)
}))

vi.mock('jspdf', () => ({
  jsPDF: vi.fn().mockImplementation(() => ({
    addPage: mockAddPage,
    setFillColor: mockSetFillColor,
    rect: mockRect,
    addImage: mockAddImage,
    save: mockSave
  }))
}))

beforeEach(() => {
  mockToCanvas.mockReset()
  mockAddPage.mockReset()
  mockSetFillColor.mockReset()
  mockRect.mockReset()
  mockAddImage.mockReset()
  mockSave.mockReset()
})

afterEach(() => {
  vi.useRealTimers()
})

describe('Retail WoW page-styled economy report PDF export', () => {
  it('captures styled DOM in light mode, excludes interactive controls, expands wide tables, and uses Retail filename convention', async () => {
    const mockDom = createMockPdfDom({
      dark: false,
      elementClientWidth: 720,
      tableScrollWidth: 860
    })
    const capturedCanvas = {
      width: 1600,
      height: 1200,
      toDataURL: () => 'data:image/png;base64,retail-full'
    } as unknown as HTMLCanvasElement
    mockToCanvas.mockResolvedValue(capturedCanvas)

    const filename = await downloadRetailEconomyReportPdf({
      element: mockDom.sourceElement,
      region: 'EU',
      generatedAt: new Date('2026-12-03T18:00:00Z'),
      doc: mockDom.doc
    })

    expect(filename).toBe(
      'wow-retail-commodities-economy-report-eu-2026-12-03.pdf'
    )
    expect(mockDom.removedExcluded).toEqual([
      'action-buttons',
      'house-selector-nav'
    ])
    expect(mockDom.overflowNode.style.overflowX).toBe('visible')
    expect(mockDom.appendedToBody).toHaveLength(0)

    expect(mockToCanvas).toHaveBeenCalledTimes(1)
    const [surfaceNode, captureOptions] = mockToCanvas.mock.calls[0]
    expect(surfaceNode.style.width).toBe('924px')
    expect(captureOptions.backgroundColor).toBe(PDF_LIGHT_BACKGROUND)
    expect(captureOptions.pixelRatio).toBe(2)

    expect(mockAddPage).not.toHaveBeenCalled()
    expect(mockSetFillColor).toHaveBeenCalledWith(243, 244, 246)
    expect(mockRect).toHaveBeenCalledWith(
      0,
      0,
      PDF_PAGE_WIDTH_MM,
      PDF_PAGE_HEIGHT_MM,
      'F'
    )
    expect(mockAddImage).toHaveBeenCalledWith(
      'data:image/png;base64,retail-full',
      'PNG',
      PDF_PAGE_MARGIN_MM,
      PDF_PAGE_MARGIN_MM,
      PDF_PAGE_WIDTH_MM - PDF_PAGE_MARGIN_MM * 2,
      expect.any(Number),
      undefined,
      'FAST'
    )
    expect(mockSave).toHaveBeenCalledWith(filename)
  })

  it('paginates tall captures in dark mode and uses UTC date when generatedAt is omitted', async () => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date('2026-12-03T23:59:59.999Z'))

    const mockDom = createMockPdfDom({
      dark: true,
      elementClientWidth: 720,
      tableScrollWidth: 900
    })
    const tallCanvas = {
      width: 1200,
      height: 4500,
      toDataURL: () => 'data:image/png;base64,unused'
    } as unknown as HTMLCanvasElement
    mockToCanvas.mockResolvedValue(tallCanvas)

    const filename = await downloadRetailEconomyReportPdf({
      element: mockDom.sourceElement,
      region: 'NA',
      doc: mockDom.doc
    })

    expect(filename).toBe(
      'wow-retail-commodities-economy-report-na-2026-12-03.pdf'
    )
    expect(mockToCanvas.mock.calls[0][1].backgroundColor).toBe(
      PDF_DARK_BACKGROUND
    )
    expect(mockSetFillColor).toHaveBeenCalledWith(30, 41, 59)
    expect(mockAddPage).toHaveBeenCalledTimes(2)
    expect(mockAddImage).toHaveBeenCalledTimes(3)
    expect(mockDom.sliceDrawCalls).toHaveLength(3)
    expect(mockSave).toHaveBeenCalledWith(filename)
  })

  it('cancels without saving when shouldCancel returns true during capture', async () => {
    const mockDom = createMockPdfDom({ dark: false })
    let canceled = false
    mockToCanvas.mockImplementation(async () => {
      canceled = true
      return {
        width: 1000,
        height: 800,
        toDataURL: () => 'data:image/png;base64,stale'
      } as unknown as HTMLCanvasElement
    })

    const filename = await downloadRetailEconomyReportPdf({
      element: mockDom.sourceElement,
      region: 'NA',
      generatedAt: new Date('2026-12-03T18:00:00Z'),
      shouldCancel: () => canceled,
      doc: mockDom.doc
    })

    expect(filename).toBeNull()
    expect(mockDom.appendedToBody).toHaveLength(0)
    expect(mockSave).not.toHaveBeenCalled()
  })
})
