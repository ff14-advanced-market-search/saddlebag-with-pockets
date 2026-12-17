import { Suspense, useEffect, useRef, useState } from 'react'
import type { ReactNode } from 'react'

export default function ViewportChart({
  children
}: Readonly<{ children: ReactNode }>) {
  const container = useRef<HTMLDivElement>(null)
  const [visible, setVisible] = useState(false)

  useEffect(() => {
    if (!container.current) return

    if (typeof IntersectionObserver === 'undefined') {
      setVisible(true)
      return
    }

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setVisible(true)
          observer.disconnect()
        }
      },
      { rootMargin: '300px 0px' }
    )
    observer.observe(container.current)
    return () => {
      observer.disconnect()
    }
  }, [])

  const placeholder = (
    <output className="flex h-[400px] items-center justify-center">
      Loading chart…
    </output>
  )

  return (
    <div ref={container} className="min-h-[400px]">
      {visible ? (
        <Suspense fallback={placeholder}>{children}</Suspense>
      ) : (
        placeholder
      )}
    </div>
  )
}
