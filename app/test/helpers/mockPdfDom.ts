import { vi } from 'vitest'
import {
  PDF_EXCLUDE_ATTRIBUTE,
  type PdfDocumentLike
} from '~/utils/pdf/pageStyledPdf'

export interface MockPdfTextNodeSpec {
  text: string
  left: number
  top: number
  width: number
  height: number
  fontSize?: string
  parentTag?: string
}

export const createMockPdfDom = ({
  dark = false,
  elementClientWidth = 1152,
  tableScrollWidth = 900,
  surfaceRect,
  textNodes,
  textContent
}: {
  dark?: boolean
  elementClientWidth?: number
  tableScrollWidth?: number
  surfaceRect?: { left: number; top: number; width: number; height: number }
  textNodes?: Array<MockPdfTextNodeSpec>
  textContent?: string
} = {}) => {
  const appendedToBody: Array<Record<string, unknown>> = []
  const appendedWrapperSnapshots: Array<{
    ariaHidden: string | null
    inert: string | null
  }> = []
  const removedExcluded: Array<string> = []
  const overflowNode = { style: { overflowX: 'auto' } }
  const fadedClasses = new Set(['opacity-60', 'transition-opacity'])
  const fadedNode = {
    style: {} as Record<string, string>,
    classList: {
      remove: (cls: string) => fadedClasses.delete(cls),
      contains: (cls: string) => fadedClasses.has(cls)
    }
  }
  const sliceDrawCalls: Array<Array<unknown>> = []

  const makeMockDiv = () => {
    const attrs = new Map<string, string>()
    const children: Array<unknown> = []
    let removed = false
    const div: Record<string, unknown> = {
      style: {} as Record<string, string>,
      children,
      textContent: textContent ?? '',
      getBoundingClientRect: () =>
        surfaceRect ?? { left: 0, top: 0, width: 0, height: 0 },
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
      if (selector === '.opacity-60') {
        return [fadedNode]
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

  const nodeSpecs = (textNodes ?? []).map((spec) => ({
    nodeValue: spec.text,
    parentElement: {
      tagName: spec.parentTag ?? 'SPAN',
      __fontSize: spec.fontSize ?? '14px'
    },
    __rect: {
      left: spec.left,
      top: spec.top,
      width: spec.width,
      height: spec.height
    }
  }))

  const docObj: Record<string, unknown> = {
    documentElement: {
      classList: {
        contains: (className: string) => className === 'dark' && dark
      }
    },
    body: {
      appendChild: (node: Record<string, unknown>) => {
        const getAttribute = node.getAttribute as
          | ((name: string) => string | null)
          | undefined
        appendedWrapperSnapshots.push({
          ariaHidden: getAttribute?.('aria-hidden') ?? null,
          inert: getAttribute?.('inert') ?? null
        })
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
  }

  if (textNodes) {
    docObj.defaultView = {
      getComputedStyle: (el: { __fontSize?: string }) => ({
        fontSize: el.__fontSize ?? '14px'
      })
    }
    docObj.createTreeWalker = () => {
      let idx = 0
      return {
        nextNode: () => {
          if (idx >= nodeSpecs.length) return null
          return nodeSpecs[idx++]
        }
      }
    }
    docObj.createRange = () => {
      let activeRect = { left: 0, top: 0, width: 0, height: 0 }
      return {
        selectNodeContents: (node: {
          __rect?: { left: number; top: number; width: number; height: number }
        }) => {
          activeRect = node.__rect ?? { left: 0, top: 0, width: 0, height: 0 }
        },
        getBoundingClientRect: () => activeRect,
        getClientRects: () => [activeRect]
      }
    }
  }

  const doc = docObj as unknown as Document

  return {
    doc,
    sourceElement,
    cloneElement,
    overflowNode,
    fadedNode,
    appendedToBody,
    appendedWrapperSnapshots,
    removedExcluded,
    sliceDrawCalls
  }
}

export const createMockPdf = (): PdfDocumentLike => ({
  addPage: vi.fn(),
  setFillColor: vi.fn(),
  setTextColor: vi.fn(),
  setFontSize: vi.fn(),
  rect: vi.fn(),
  addImage: vi.fn(),
  text: vi.fn(),
  textWithLink: vi.fn(),
  save: vi.fn()
})
