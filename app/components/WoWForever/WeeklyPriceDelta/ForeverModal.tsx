import { useEffect, useRef, type ReactNode } from 'react'
import { createPortal } from 'react-dom'

const FOCUSABLE_SELECTOR = [
  'a[href]',
  'button:not([disabled])',
  'input:not([disabled]):not([type="hidden"])',
  'select:not([disabled])',
  'textarea:not([disabled])',
  '[tabindex]:not([tabindex="-1"])'
].join(', ')

const getFocusableElements = (container: HTMLElement): HTMLElement[] =>
  Array.from(
    container.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR)
  ).filter(
    (el) =>
      el.getAttribute('aria-hidden') !== 'true' &&
      el.tabIndex >= 0 &&
      !el.hasAttribute('disabled')
  )

interface ForeverModalProps {
  titleId: string
  onClose: () => void
  maxWidthClass?: string
  onKeyDown?: (event: KeyboardEvent) => void
  children: ReactNode
}

export default function ForeverModal({
  titleId,
  onClose,
  maxWidthClass = 'max-w-2xl',
  onKeyDown,
  children
}: ForeverModalProps) {
  const dialogRef = useRef<HTMLDialogElement>(null)
  const previousFocusRef = useRef<HTMLElement | null>(null)
  const onCloseRef = useRef(onClose)
  const onKeyDownRef = useRef(onKeyDown)

  onCloseRef.current = onClose
  onKeyDownRef.current = onKeyDown

  useEffect(() => {
    const dialog = dialogRef.current
    if (!dialog) return

    previousFocusRef.current =
      document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null

    if (typeof dialog.showModal === 'function') {
      if (!dialog.open) {
        dialog.showModal()
      }
    } else {
      dialog.setAttribute('open', '')
    }

    const focusables = getFocusableElements(dialog)
    if (focusables.length > 0) {
      focusables[0].focus()
    } else {
      dialog.focus()
    }

    const handleCancel = (event: Event) => {
      event.preventDefault()
      onCloseRef.current()
    }

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault()
        event.stopPropagation()
        onCloseRef.current()
        return
      }

      if (event.key === 'Tab') {
        const currentFocusables = getFocusableElements(dialog)
        if (currentFocusables.length === 0) {
          event.preventDefault()
          dialog.focus()
          return
        }
        const first = currentFocusables[0]
        const last = currentFocusables[currentFocusables.length - 1]
        const active = document.activeElement
        if (event.shiftKey) {
          if (active === first || !dialog.contains(active)) {
            event.preventDefault()
            last.focus()
          }
        } else if (active === last || !dialog.contains(active)) {
          event.preventDefault()
          first.focus()
        }
        return
      }

      onKeyDownRef.current?.(event)
    }

    dialog.addEventListener('cancel', handleCancel)
    dialog.addEventListener('keydown', handleKeyDown)

    return () => {
      dialog.removeEventListener('cancel', handleCancel)
      dialog.removeEventListener('keydown', handleKeyDown)
      if (typeof dialog.close === 'function' && dialog.open) {
        dialog.close()
      }
      const previous = previousFocusRef.current
      if (previous && previous.isConnected) {
        previous.focus()
      }
    }
  }, [])

  const dialogNode = (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      tabIndex={-1}
      className={`p-0 m-auto bg-transparent border-0 w-[calc(100%-2rem)] ${maxWidthClass} backdrop:bg-black/50 overflow-visible`}>
      <div className="bg-white dark:bg-gray-800 rounded-lg p-6 w-full max-h-[90vh] overflow-y-auto shadow-xl text-left">
        {children}
      </div>
    </dialog>
  )

  if (typeof document !== 'undefined') {
    return createPortal(dialogNode, document.body)
  }

  return dialogNode
}
