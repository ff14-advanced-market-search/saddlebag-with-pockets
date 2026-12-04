import { describe, expect, test, vi } from 'vitest'
import { createMockPdf, createMockPdfDom } from '~/test/helpers/mockPdfDom'
import {
  buildForeverEconomyReportPdfFilename,
  computePdfPageSlices,
  exportElementToPdf,
  getCaptureBackgroundColor,
  PDF_DARK_BACKGROUND,
  PDF_EXCLUDE_ATTRIBUTE,
  PDF_EXPORT_ERROR_MESSAGE,
  PDF_LIGHT_BACKGROUND,
  PDF_PAGE_HEIGHT_MM,
  PDF_PAGE_MARGIN_MM,
  PDF_PAGE_WIDTH_MM,
  runEconomyReportPdfExport,
  shouldIncludeNodeInPdfCapture,
  type PdfExportLibraries
} from '~/utils/WoWForever/economyReportPdf'

const createMockDom = createMockPdfDom

describe('buildForeverEconomyReportPdfFilename', () => {
  test('formats region, ruleset, faction, and local YYYY-MM-DD date', () => {
    const filename = buildForeverEconomyReportPdfFilename({
      region: 'NA',
      ruleset: 'normal',
      faction: 'alliance',
      date: new Date(2026, 11, 3)
    })

    expect(filename).toBe(
      'wow-forever-economy-report-na-normal-alliance-2026-12-03.pdf'
    )
  })

  test('normalizes underscore rulesets and pads single-digit months and days', () => {
    const filename = buildForeverEconomyReportPdfFilename({
      region: 'EU',
      ruleset: 'rp_pvp',
      faction: 'neutral',
      date: new Date(2026, 3, 9)
    })

    expect(filename).toBe(
      'wow-forever-economy-report-eu-rp-pvp-neutral-2026-04-09.pdf'
    )
  })
})

describe('shouldIncludeNodeInPdfCapture', () => {
  test('excludes nodes marked with data-pdf-exclude="true"', () => {
    const excluded = {
      getAttribute: (name: string) =>
        name === PDF_EXCLUDE_ATTRIBUTE ? 'true' : null
    }
    const included = {
      getAttribute: () => null
    }

    expect(shouldIncludeNodeInPdfCapture(excluded)).toBe(false)
    expect(shouldIncludeNodeInPdfCapture(included)).toBe(true)
    expect(shouldIncludeNodeInPdfCapture({})).toBe(true)
    expect(shouldIncludeNodeInPdfCapture(null)).toBe(true)
  })
})

describe('getCaptureBackgroundColor', () => {
  test('matches Tailwind dark and light body backgrounds', () => {
    expect(
      getCaptureBackgroundColor({
        documentElement: {
          classList: { contains: (cls: string) => cls === 'dark' }
        }
      } as unknown as Document)
    ).toEqual({ hex: PDF_DARK_BACKGROUND, rgb: [30, 41, 59] })

    expect(
      getCaptureBackgroundColor({
        documentElement: {
          classList: { contains: () => false }
        }
      } as unknown as Document)
    ).toEqual({ hex: PDF_LIGHT_BACKGROUND, rgb: [243, 244, 246] })
  })
})

describe('computePdfPageSlices', () => {
  test('keeps a desktop report on a single A4 page when height fits printable area', () => {
    const layout = computePdfPageSlices({
      canvasWidth: 2304,
      canvasHeight: 2400
    })

    expect(layout.renderWidthMm).toBe(
      PDF_PAGE_WIDTH_MM - PDF_PAGE_MARGIN_MM * 2
    )
    expect(layout.slices).toHaveLength(1)
    expect(layout.slices[0].sourceY).toBe(0)
    expect(layout.slices[0].sourceHeight).toBe(2400)
    expect(layout.slices[0].renderHeightMm).toBeLessThan(
      PDF_PAGE_HEIGHT_MM - PDF_PAGE_MARGIN_MM * 2
    )
  })

  test('splits tall captures into sequential slices without clipping or overlap', () => {
    const layout = computePdfPageSlices({
      canvasWidth: 1000,
      canvasHeight: 4000,
      pageWidthMm: 210,
      pageHeightMm: 297,
      marginMm: 10
    })

    // Printable width = 190mm, printable height = 277mm -> maxSliceHeightPx = floor(277 / 0.19) = 1457
    expect(layout.renderWidthMm).toBe(190)
    expect(layout.slices).toHaveLength(3)
    expect(layout.slices.map((s) => s.sourceY)).toEqual([0, 1457, 2914])
    expect(layout.slices.map((s) => s.sourceHeight)).toEqual([1457, 1457, 1086])
    const totalHeight = layout.slices.reduce(
      (sum, slice) => sum + slice.sourceHeight,
      0
    )
    expect(totalHeight).toBe(4000)
  })

  test('throws for empty or non-positive canvas dimensions', () => {
    expect(() =>
      computePdfPageSlices({ canvasWidth: 0, canvasHeight: 1200 })
    ).toThrow('Unable to capture report content for PDF export.')
    expect(() =>
      computePdfPageSlices({ canvasWidth: 1000, canvasHeight: -10 })
    ).toThrow('Unable to capture report content for PDF export.')
  })
})

describe('exportElementToPdf', () => {
  test('captures a light-mode single-page report, strips excluded controls, and saves PDF', async () => {
    const mockDom = createMockDom({ dark: false, elementClientWidth: 1152 })
    const pdf = createMockPdf()
    const capturedCanvas = {
      width: 2368,
      height: 2200,
      toDataURL: vi.fn(() => 'data:image/png;base64,full-report')
    } as unknown as HTMLCanvasElement
    const toCanvas = vi.fn<PdfExportLibraries['toCanvas']>(
      async () => capturedCanvas
    )

    await exportElementToPdf({
      element: mockDom.sourceElement,
      filename: 'wow-forever-economy-report-na-normal-alliance-2026-12-03.pdf',
      doc: mockDom.doc,
      loadLibraries: async () => ({
        toCanvas,
        createPdf: () => pdf
      })
    })

    expect(mockDom.removedExcluded).toEqual([
      'action-buttons',
      'house-selector-nav'
    ])
    expect(mockDom.overflowNode.style.overflowX).toBe('visible')
    expect(mockDom.fadedNode.classList.contains('opacity-60')).toBe(false)
    expect(mockDom.fadedNode.style.opacity).toBe('1')
    expect(mockDom.appendedWrapperSnapshots).toEqual([
      { ariaHidden: 'true', inert: '' }
    ])
    expect(mockDom.appendedToBody).toHaveLength(0)

    expect(toCanvas).toHaveBeenCalledTimes(1)
    expect(toCanvas.mock.calls[0][1]).toMatchObject({
      backgroundColor: PDF_LIGHT_BACKGROUND,
      pixelRatio: 2,
      skipFonts: true,
      cacheBust: false,
      filter: shouldIncludeNodeInPdfCapture
    })

    expect(pdf.addPage).not.toHaveBeenCalled()
    expect(pdf.setFillColor).toHaveBeenCalledWith(243, 244, 246)
    expect(pdf.rect).toHaveBeenCalledWith(
      0,
      0,
      PDF_PAGE_WIDTH_MM,
      PDF_PAGE_HEIGHT_MM,
      'F'
    )
    expect(pdf.addImage).toHaveBeenCalledTimes(1)
    expect(pdf.addImage).toHaveBeenCalledWith({
      imageData: 'data:image/png;base64,full-report',
      format: 'PNG',
      x: PDF_PAGE_MARGIN_MM,
      y: PDF_PAGE_MARGIN_MM,
      width: PDF_PAGE_WIDTH_MM - PDF_PAGE_MARGIN_MM * 2,
      height: expect.any(Number),
      compression: 'FAST'
    })
    expect(pdf.save).toHaveBeenCalledWith(
      'wow-forever-economy-report-na-normal-alliance-2026-12-03.pdf'
    )
  })

  test('slices tall dark-mode reports across multiple pages with dark page backgrounds', async () => {
    const mockDom = createMockDom({
      dark: true,
      elementClientWidth: 420,
      tableScrollWidth: 780
    })
    const pdf = createMockPdf()
    const capturedCanvas = {
      width: 1600,
      height: 5000,
      toDataURL: vi.fn(() => 'data:image/png;base64,unused-full')
    } as unknown as HTMLCanvasElement
    const toCanvas = vi.fn<PdfExportLibraries['toCanvas']>(
      async () => capturedCanvas
    )

    await exportElementToPdf({
      element: mockDom.sourceElement,
      filename: 'wow-forever-economy-report-eu-pvp-horde-2026-12-03.pdf',
      doc: mockDom.doc,
      loadLibraries: async () => ({
        toCanvas,
        createPdf: () => pdf
      })
    })

    // Surface expanded for wide table (780 + 32 = 812 content + 32 padding = 844px)
    const capturedSurface = toCanvas.mock.calls[0][0] as unknown as {
      style: Record<string, string>
    }
    expect(capturedSurface.style.width).toBe('844px')
    expect(toCanvas.mock.calls[0][1]?.backgroundColor).toBe(PDF_DARK_BACKGROUND)

    expect(pdf.addPage).toHaveBeenCalledTimes(2)
    expect(pdf.setFillColor).toHaveBeenCalledTimes(3)
    expect(pdf.setFillColor).toHaveBeenNthCalledWith(1, 30, 41, 59)
    expect(pdf.addImage).toHaveBeenCalledTimes(3)
    expect(mockDom.sliceDrawCalls).toHaveLength(3)
    expect(pdf.save).toHaveBeenCalledWith(
      'wow-forever-economy-report-eu-pvp-horde-2026-12-03.pdf'
    )
  })

  test('cleans up the offscreen capture wrapper even when capture throws', async () => {
    const mockDom = createMockDom({ dark: false })
    const pdf = createMockPdf()

    await expect(
      exportElementToPdf({
        element: mockDom.sourceElement,
        filename: 'report.pdf',
        doc: mockDom.doc,
        loadLibraries: async () => ({
          toCanvas: async () => {
            throw new Error('SVG capture failed')
          },
          createPdf: () => pdf
        })
      })
    ).rejects.toThrow('SVG capture failed')

    expect(mockDom.appendedToBody).toHaveLength(0)
    expect(pdf.save).not.toHaveBeenCalled()
  })

  test('cancels before DOM capture when shouldCancel flips while loading libraries', async () => {
    const mockDom = createMockDom({ dark: false })
    const pdf = createMockPdf()
    let canceled = false
    const toCanvas = vi.fn<PdfExportLibraries['toCanvas']>(
      async () =>
        ({
          width: 1000,
          height: 800,
          toDataURL: () => 'data:image/png;base64,unused'
        } as unknown as HTMLCanvasElement)
    )

    const exported = await exportElementToPdf({
      element: mockDom.sourceElement,
      filename: 'wow-forever-economy-report-na-normal-alliance-2026-12-03.pdf',
      doc: mockDom.doc,
      shouldCancel: () => canceled,
      loadLibraries: async () => {
        canceled = true
        return {
          toCanvas,
          createPdf: () => pdf
        }
      }
    })

    expect(exported).toBe(false)
    expect(toCanvas).not.toHaveBeenCalled()
    expect(mockDom.appendedToBody).toHaveLength(0)
    expect(pdf.save).not.toHaveBeenCalled()
  })

  test('cancels before saving and cleans up when shouldCancel flips during capture', async () => {
    const mockDom = createMockDom({ dark: false })
    const pdf = createMockPdf()
    let canceled = false
    const toCanvas = vi.fn<PdfExportLibraries['toCanvas']>(async () => {
      canceled = true
      return {
        width: 1000,
        height: 800,
        toDataURL: () => 'data:image/png;base64,stale'
      } as unknown as HTMLCanvasElement
    })

    const exported = await exportElementToPdf({
      element: mockDom.sourceElement,
      filename: 'wow-forever-economy-report-na-normal-alliance-2026-12-03.pdf',
      doc: mockDom.doc,
      shouldCancel: () => canceled,
      loadLibraries: async () => ({
        toCanvas,
        createPdf: () => pdf
      })
    })

    expect(exported).toBe(false)
    expect(toCanvas).toHaveBeenCalledTimes(1)
    expect(mockDom.appendedToBody).toHaveLength(0)
    expect(pdf.save).not.toHaveBeenCalled()
  })

  test('times out a stalled toCanvas capture, cleans up wrapper, and lets caller report failure', async () => {
    vi.useFakeTimers()
    try {
      const mockDom = createMockDom({ dark: false })
      const pdf = createMockPdf()
      const stalledCapture = new Promise<HTMLCanvasElement>(() => undefined)

      const exportPromise = exportElementToPdf({
        element: mockDom.sourceElement,
        filename: 'stalled.pdf',
        doc: mockDom.doc,
        captureTimeoutMs: 500,
        loadLibraries: async () => ({
          toCanvas: () => stalledCapture,
          createPdf: () => pdf
        })
      })

      const assertion = expect(exportPromise).rejects.toThrow(
        'PDF capture timed out.'
      )
      await vi.advanceTimersByTimeAsync(500)
      await assertion

      expect(mockDom.appendedWrapperSnapshots).toEqual([
        { ariaHidden: 'true', inert: '' }
      ])
      expect(mockDom.appendedToBody).toHaveLength(0)
      expect(pdf.save).not.toHaveBeenCalled()
    } finally {
      vi.useRealTimers()
    }
  })

  test('writes positioned invisible text layer across pages and clickable source URL footer', async () => {
    const mockDom = createMockDom({
      dark: false,
      elementClientWidth: 800,
      surfaceRect: { left: 0, top: 0, width: 800, height: 2000 },
      textNodes: [
        {
          text: 'Mountain Silversage',
          left: 40,
          top: 100,
          width: 180,
          height: 20,
          fontSize: '14px'
        },
        {
          text: '1g 45s 25c',
          left: 400,
          top: 1600,
          width: 90,
          height: 18,
          fontSize: '12px'
        },
        {
          text: 'ignored script body',
          left: 0,
          top: 50,
          width: 100,
          height: 14,
          parentTag: 'SCRIPT'
        }
      ]
    })
    const pdf = createMockPdf()
    const capturedCanvas = {
      width: 1600,
      height: 4000,
      toDataURL: () => 'data:image/png;base64,unused'
    } as unknown as HTMLCanvasElement

    await exportElementToPdf({
      element: mockDom.sourceElement,
      filename: 'forever-with-text-layer.pdf',
      sourceUrl:
        'https://saddlebagexchange.com/wow-forever/economy-reports?region=EU&auctionHouseId=110',
      doc: mockDom.doc,
      loadLibraries: async () => ({
        toCanvas: async () => capturedCanvas,
        createPdf: () => pdf
      })
    })

    expect(pdf.addPage).toHaveBeenCalledTimes(1)
    expect(pdf.text).toHaveBeenCalledWith(
      'Mountain Silversage',
      expect.any(Number),
      expect.any(Number),
      expect.objectContaining({
        baseline: 'top',
        renderingMode: 'invisible'
      })
    )
    expect(pdf.text).toHaveBeenCalledWith(
      '1g 45s 25c',
      expect.any(Number),
      expect.any(Number),
      expect.objectContaining({
        baseline: 'top',
        renderingMode: 'invisible'
      })
    )
    expect(pdf.text).not.toHaveBeenCalledWith(
      'ignored script body',
      expect.anything(),
      expect.anything(),
      expect.anything()
    )
    expect(pdf.textWithLink).toHaveBeenCalledTimes(2)
    expect(pdf.textWithLink).toHaveBeenCalledWith(
      'Source: https://saddlebagexchange.com/wow-forever/economy-reports?region=EU&auctionHouseId=110',
      PDF_PAGE_MARGIN_MM,
      PDF_PAGE_HEIGHT_MM - PDF_PAGE_MARGIN_MM - 1.5,
      {
        url: 'https://saddlebagexchange.com/wow-forever/economy-reports?region=EU&auctionHouseId=110'
      }
    )
  })
})

describe('runEconomyReportPdfExport', () => {
  test('toggles exporting state, clears errors, and resolves true on success', async () => {
    const exportingStates: Array<boolean> = []
    const errorStates: Array<string | null> = []
    const element = {} as HTMLElement
    const exportPdf = vi.fn(async () => undefined)

    const result = await runEconomyReportPdfExport({
      hasReport: true,
      element,
      isExporting: false,
      setIsExporting: (next) => exportingStates.push(next),
      setPdfError: (message) => errorStates.push(message),
      exportPdf
    })

    expect(result).toBe(true)
    expect(exportPdf).toHaveBeenCalledWith(element)
    expect(exportingStates).toEqual([true, false])
    expect(errorStates).toEqual([null])
  })

  test('surfaces a friendly error message and resets exporting state on failure', async () => {
    const exportingStates: Array<boolean> = []
    const errorStates: Array<string | null> = []
    const element = {} as HTMLElement

    const result = await runEconomyReportPdfExport({
      hasReport: true,
      element,
      isExporting: false,
      setIsExporting: (next) => exportingStates.push(next),
      setPdfError: (message) => errorStates.push(message),
      exportPdf: async () => {
        throw new Error('canvas blocked')
      }
    })

    expect(result).toBe(false)
    expect(exportingStates).toEqual([true, false])
    expect(errorStates).toEqual([null, PDF_EXPORT_ERROR_MESSAGE])
  })

  test('ignores clicks when report is missing, ref is missing, or export is already running', async () => {
    const exportPdf = vi.fn(async () => undefined)
    const setIsExporting = vi.fn()
    const setPdfError = vi.fn()

    expect(
      await runEconomyReportPdfExport({
        hasReport: false,
        element: {} as HTMLElement,
        isExporting: false,
        setIsExporting,
        setPdfError,
        exportPdf
      })
    ).toBe(false)

    expect(
      await runEconomyReportPdfExport({
        hasReport: true,
        element: null,
        isExporting: false,
        setIsExporting,
        setPdfError,
        exportPdf
      })
    ).toBe(false)

    expect(
      await runEconomyReportPdfExport({
        hasReport: true,
        element: {} as HTMLElement,
        isExporting: true,
        setIsExporting,
        setPdfError,
        exportPdf
      })
    ).toBe(false)

    expect(exportPdf).not.toHaveBeenCalled()
    expect(setIsExporting).not.toHaveBeenCalled()
    expect(setPdfError).not.toHaveBeenCalled()
  })

  test('ignores stale export errors and state resets after report identity changes', async () => {
    const exportingStates: Array<boolean> = []
    const errorStates: Array<string | null> = []
    let current = true

    const result = await runEconomyReportPdfExport({
      hasReport: true,
      element: {} as HTMLElement,
      isExporting: false,
      setIsExporting: (next) => exportingStates.push(next),
      setPdfError: (message) => errorStates.push(message),
      isCurrent: () => current,
      exportPdf: async () => {
        current = false
        throw new Error('previous report capture failed')
      }
    })

    expect(result).toBe(false)
    expect(exportingStates).toEqual([true])
    expect(errorStates).toEqual([null])
  })

  test('returns false without resetting exporting state if report changes before export resolves', async () => {
    const exportingStates: Array<boolean> = []
    const errorStates: Array<string | null> = []
    let current = true

    const result = await runEconomyReportPdfExport({
      hasReport: true,
      element: {} as HTMLElement,
      isExporting: false,
      setIsExporting: (next) => exportingStates.push(next),
      setPdfError: (message) => errorStates.push(message),
      isCurrent: () => current,
      exportPdf: async () => {
        current = false
      }
    })

    expect(result).toBe(false)
    expect(exportingStates).toEqual([true])
    expect(errorStates).toEqual([null])
  })
})
