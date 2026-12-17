import { useEffect, useLayoutEffect, useRef } from 'react'
import { useLocation } from '@remix-run/react'

const useClientLayoutEffect =
  typeof window === 'undefined' ? useEffect : useLayoutEffect

// Consent must load before the ad library. Keep these in the document head.
export function EzoicScripts() {
  return (
    <>
      <script
        data-cfasync="false"
        src="https://cmp.gatekeeperconsent.com/min.js"
      />
      <script
        data-cfasync="false"
        src="https://the.gatekeeperconsent.com/cmp.min.js"
      />
      <script
        dangerouslySetInnerHTML={{
          __html:
            'window.ezstandalone = window.ezstandalone || {}; window.ezstandalone.cmd = window.ezstandalone.cmd || [];'
        }}
      />
      <script async src="https://www.ezojs.com/ezoic/sa.min.js" />
      <script async src="https://ezoicanalytics.com/analytics.js" />
    </>
  )
}

export function EzoicAds() {
  const { pathname } = useLocation()
  const pageviewRef = useRef<{ active: boolean } | null>(null)

  useClientLayoutEffect(() => {
    const pageview = { active: true }
    pageviewRef.current = pageview
    return () => {
      // Cancel before another page commits, even before passive cleanup runs.
      pageview.active = false
    }
  }, [pathname])

  useEffect(() => {
    const pageview = pageviewRef.current
    if (!pageview) return

    const ezoicWindow = window as Window & {
      ezstandalone?: {
        cmd: Array<() => void>
        showAds?: () => void
      }
    }
    const ezoic = (ezoicWindow.ezstandalone ??= { cmd: [] })
    // Queue until the async library is ready, and ignore obsolete pageviews.
    ezoic.cmd.push(() => {
      if (pageview.active) ezoic.showAds?.()
    })
    return () => {
      pageview.active = false
    }
  }, [pathname])

  return null
}
