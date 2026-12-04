import { vi } from 'vitest'
import {
  PDF_EXCLUDE_ATTRIBUTE,
  type PdfDocumentLike
} from '~/utils/pdf/pageStyledPdf'

export const createMockPdfDom = ({
  dark = false,
  elementClientWidth = 1152,
  tableScrollWidth = 900
}: {
  dark?: boolean
  elementClientWidth?: number
  tableScrollWidth?: number
} = {}) => {
  const appendedToBody: Array<Record<string, unknown>> = []
  const removedExcluded: Array<string> = []
  const overflowNode = { style: { overflowX: 'auto' } }
  const sliceDrawCalls: Array<Array<unknown>> = []

  const makeMockDiv = () => {
    const attrs = new Map<string, string>()
    const children: Array<unknown> = []
    let removed = false
    const div: Record<string, unknown> = {
      style: {} as Record<string, string>,
      children,
      setAttribute: (name: string, value: string) => {
        attrs.set(name, value)
      },
      getAttribute: (name: string) => attrs.get(name) ?? null,
      appendChild: (child: unknown) => {
        children.push(child)
        return child
      },
      remove: () => {
        removed = true
        const idx = appendedToBody.indexOf(div)
        if (idx >= 0) appendedToBody.splice(idx, 1)
      },
      isRemoved: () => removed
    }
    return div
  }

  const cloneElement = {
    style: {} as Record<string, string>,
    querySelectorAll: (selector: string) => {
      if (selector === `[${PDF_EXCLUDE_ATTRIBUTE}="true"]`) {
        return [
          {
            remove: () => removedExcluded.push('action-buttons')
          },
          {
            remove: () => removedExcluded.push('house-selector-nav')
          }
        ]
      }
      if (selector === '.overflow-x-auto') {
        return [overflowNode]
      }
      return []
    }
  }

  const sourceElement = {
    clientWidth: elementClientWidth,
    scrollWidth: elementClientWidth,
    querySelectorAll: (selector: string) => {
      if (selector === 'table') {
        return [{ scrollWidth: tableScrollWidth }]
      }
      return []
    },
    cloneNode: vi.fn(() => cloneElement)
  } as unknown as HTMLElement

  const doc = {
    documentElement: {
      classList: {
        contains: (className: string) => className === 'dark' && dark
      }
    },
    body: {
      appendChild: (node: Record<string, unknown>) => {
        appendedToBody.push(node)
        return node
      }
    },
    createElement: (tag: string) => {
      if (tag === 'canvas') {
        const sliceCanvas = {
          width: 0,
          height: 0,
          getContext: () => ({
            drawImage: (...args: Array<unknown>) => {
              sliceDrawCalls.push(args)
            }
          }),
          toDataURL: () =>
            `data:image/png;base64,slice-${sliceCanvas.width}x${sliceCanvas.height}`
        }
        return sliceCanvas
      }
      return makeMockDiv()
    }
  } as unknown as Document

  return {
    doc,
    sourceElement,
    cloneElement,
    overflowNode,
    appendedToBody,
    removedExcluded,
    sliceDrawCalls
  }
}

export const createMockPdf = (): PdfDocumentLike => ({
  addPage: vi.fn(),
  setFillColor: vi.fn(),
  rect: vi.fn(),
  addImage: vi.fn(),
  save: vi.fn()
})
