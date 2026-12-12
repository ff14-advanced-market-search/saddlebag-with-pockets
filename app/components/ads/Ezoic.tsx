import { useEffect } from 'react'
import { useLocation } from '@remix-run/react'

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
      <script src="https://ezoicanalytics.com/analytics.js" />
    </>
  )
}

export function EzoicAds() {
  const { pathname } = useLocation()

  useEffect(() => {
    const ezoicWindow = window as Window & {
      ezstandalone?: {
        cmd: Array<() => void>
        showAds?: () => void
      }
    }
    const ezoic = (ezoicWindow.ezstandalone ??= { cmd: [] })
    // Queue until the async library is ready, and ignore obsolete pageviews.
    let active = true
    ezoic.cmd.push(() => {
      if (active) ezoic.showAds?.()
    })
    return () => {
      active = false
    }
  }, [pathname])

  return null
}
