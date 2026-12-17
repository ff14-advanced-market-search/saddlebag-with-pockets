import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { renderToStaticMarkup } from 'react-dom/server'
import { EzoicAds, EzoicScripts } from './Ezoic'

const hooks = vi.hoisted(() => {
  vi.stubGlobal('window', {})
  return {
    effect: undefined as undefined | (() => (() => void) | void),
    layoutEffect: undefined as undefined | (() => (() => void) | void),
    pathname: '/'
  }
})

vi.mock('react', async (importOriginal) => ({
  ...(await importOriginal<Record<string, unknown>>()),
  useEffect: (effect: () => (() => void) | void) => {
    hooks.effect = effect
  },
  useLayoutEffect: (effect: () => (() => void) | void) => {
    hooks.layoutEffect = effect
  }
}))

vi.mock('@remix-run/react', () => ({
  useLocation: () => ({ pathname: hooks.pathname })
}))

beforeEach(() => {
  hooks.effect = undefined
  hooks.layoutEffect = undefined
  hooks.pathname = '/'
  vi.stubGlobal('window', {})
})

afterEach(() => vi.unstubAllGlobals())

describe('Ezoic integration', () => {
  it('renders consent before the ad library and initializes the command queue', () => {
    const html = renderToStaticMarkup(<EzoicScripts />)
    expect(html).toContain('https://cmp.gatekeeperconsent.com/min.js')
    expect(html).toContain('https://the.gatekeeperconsent.com/cmp.min.js')
    expect(html).toContain('https://www.ezojs.com/ezoic/sa.min.js')
    expect(html.indexOf('cmp.gatekeeperconsent.com/min.js')).toBeLessThan(
      html.indexOf('the.gatekeeperconsent.com/cmp.min.js')
    )
    expect(html.indexOf('the.gatekeeperconsent.com/cmp.min.js')).toBeLessThan(
      html.indexOf('www.ezojs.com/ezoic/sa.min.js')
    )
    expect(html).toContain('data-cfasync="false"')
    expect(html).toContain('window.ezstandalone.cmd =')
    expect(html).toContain(
      '<script async="" src="https://ezoicanalytics.com/analytics.js"></script>'
    )
  })

  it('ignores stale pageviews when navigation occurs before the library loads', () => {
    const ezoic = { cmd: [] as Array<() => void>, showAds: vi.fn() }
    vi.stubGlobal('window', { ezstandalone: ezoic })
    renderToStaticMarkup(<EzoicAds />)
    const layoutCleanup = hooks.layoutEffect?.()
    const passiveCleanup = hooks.effect?.()
    expect(layoutCleanup).toBeTypeOf('function')
    layoutCleanup?.()

    // The library can become ready after commit but before passive cleanup.
    ezoic.cmd.forEach((command) => command())
    expect(ezoic.showAds).not.toHaveBeenCalled()
    passiveCleanup?.()

    hooks.pathname = '/wow/shortage-predictor'
    renderToStaticMarkup(<EzoicAds />)
    hooks.layoutEffect?.()
    hooks.effect?.()
    ezoic.cmd.forEach((command) => command())
    expect(ezoic.showAds).toHaveBeenCalledTimes(1)
  })

  it('refreshes existing placeholders after the library is ready', () => {
    const showAds = vi.fn()
    vi.stubGlobal('window', {
      ezstandalone: {
        cmd: { push: (command: () => void) => command() },
        showAds
      }
    })
    renderToStaticMarkup(<EzoicAds />)
    hooks.layoutEffect?.()
    hooks.effect?.()
    expect(showAds).toHaveBeenCalledExactlyOnceWith()
  })

  it('keeps obsolete commands cancelled when effects are replayed', () => {
    const ezoic = { cmd: [] as Array<() => void>, showAds: vi.fn() }
    vi.stubGlobal('window', { ezstandalone: ezoic })
    renderToStaticMarkup(<EzoicAds />)
    const layoutCleanup = hooks.layoutEffect?.()
    const passiveCleanup = hooks.effect?.()
    layoutCleanup?.()
    passiveCleanup?.()

    hooks.layoutEffect?.()
    hooks.effect?.()
    ezoic.cmd.forEach((command) => command())
    expect(ezoic.showAds).toHaveBeenCalledTimes(1)
  })
})
