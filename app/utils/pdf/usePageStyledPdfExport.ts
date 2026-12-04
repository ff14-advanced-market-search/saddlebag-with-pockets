import { useEffect, useRef, useState } from 'react'
import { runEconomyReportPdfExport } from '~/utils/pdf/pageStyledPdf'

export const usePageStyledPdfExport = ({
  identityKey,
  report,
  isLoading
}: {
  identityKey: string
  report: unknown
  isLoading: boolean
}) => {
  const reportRef = useRef<HTMLDivElement | null>(null)
  const isExportingPdfRef = useRef(false)
  const isMountedRef = useRef(true)
  const exportOperationIdRef = useRef(0)
  const activeReportRef = useRef({ identityKey, report })
  activeReportRef.current = { identityKey, report }
  const isLoadingRef = useRef(isLoading)
  isLoadingRef.current = isLoading

  const [isExportingPdf, setIsExportingPdf] = useState(false)
  const [pdfError, setPdfError] = useState<string | null>(null)

  useEffect(() => {
    isMountedRef.current = true
    return () => {
      isMountedRef.current = false
    }
  }, [])

  useEffect(() => {
    exportOperationIdRef.current += 1
    isExportingPdfRef.current = false
    setIsExportingPdf(false)
    setPdfError(null)
  }, [identityKey, report])

  useEffect(() => {
    if (!isLoading) return
    exportOperationIdRef.current += 1
    isExportingPdfRef.current = false
    setIsExportingPdf(false)
  }, [isLoading])

  const triggerPdfExport = (
    exportPdf: (
      element: HTMLElement,
      shouldCancel: () => boolean
    ) => Promise<unknown>
  ) => {
    const operationId = exportOperationIdRef.current + 1
    const capturedIdentityKey = identityKey
    const capturedReport = report
    const isCurrentExport = () =>
      isMountedRef.current &&
      !isLoadingRef.current &&
      exportOperationIdRef.current === operationId &&
      activeReportRef.current.identityKey === capturedIdentityKey &&
      activeReportRef.current.report === capturedReport

    void runEconomyReportPdfExport({
      hasReport: Boolean(capturedReport) && !isLoading,
      element: reportRef.current,
      isExporting: isExportingPdf || isExportingPdfRef.current,
      setIsExporting: (next) => {
        if (next) {
          exportOperationIdRef.current = operationId
        }
        isExportingPdfRef.current = next
        setIsExportingPdf(next)
      },
      setPdfError,
      isCurrent: isCurrentExport,
      exportPdf: (element) => exportPdf(element, () => !isCurrentExport())
    })
  }

  return {
    reportRef,
    isExportingPdf,
    pdfError,
    triggerPdfExport
  }
}
