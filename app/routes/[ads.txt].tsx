import type { LoaderFunction } from '@remix-run/cloudflare'

export const loader: LoaderFunction = () => {
  return new Response(null, {
    status: 302,
    headers: {
      // Account-specific ID from Ezoic onboarding; keep Cloudflare in sync.
      Location: 'https://srv.adstxtmanager.com/49120/saddlebagexchange.com'
    }
  })
}
