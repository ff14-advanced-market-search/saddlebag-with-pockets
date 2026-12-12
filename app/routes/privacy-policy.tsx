import type { MetaFunction } from '@remix-run/cloudflare'

export const meta: MetaFunction = () => [
  { title: 'Privacy Policy | Saddlebag Exchange' },
  { name: 'viewport', content: 'width=device-width,initial-scale=1' },
  {
    name: 'description',
    content:
      'How Saddlebag Exchange uses browser storage, analytics, and advertising services.'
  },
  {
    tagName: 'link',
    rel: 'canonical',
    href: 'https://saddlebagexchange.com/privacy-policy'
  }
]

export default function PrivacyPolicy() {
  return (
    <main className="mx-auto w-full max-w-4xl px-4 py-8 pb-28 text-gray-700 dark:text-gray-200">
      <h1 className="text-3xl font-bold text-gray-900 dark:text-white">
        Privacy Policy
      </h1>
      <p className="mt-2 text-sm">Last updated: December 12, 2026</p>

      <div className="mt-8 space-y-8 leading-relaxed">
        <section aria-labelledby="privacy-site">
          <h2 id="privacy-site" className="text-xl font-semibold">
            Using Saddlebag Exchange
          </h2>
          <p className="mt-2">
            Saddlebag Exchange provides market data and trading tools for online
            games. We use cookies and local storage to remember settings such as
            your selected game markets, region, faction, and theme. If you
            choose to sign in with Discord, we use Discord account information
            and a session cookie to support that sign-in.
          </p>
        </section>

        <section aria-labelledby="privacy-analytics">
          <h2 id="privacy-analytics" className="text-xl font-semibold">
            Analytics and performance monitoring
          </h2>
          <p className="mt-2">
            We use Google Analytics and Datadog to understand site usage and
            diagnose performance problems and errors. Monitoring may include
            page visits, browser and device information, interactions with the
            site, and session replay.
          </p>
        </section>

        <section aria-labelledby="privacy-advertising">
          <h2 id="privacy-advertising" className="text-xl font-semibold">
            Advertising and Ezoic services
          </h2>
          <p className="mt-2">
            We use Ezoic to manage advertising on this site. Ezoic and its
            partners may use cookies and similar technologies to deliver,
            personalize, and measure advertisements. The disclosure below
            describes how Ezoic and its partners process information.
          </p>
          <div className="mt-4 break-words">
            <span id="ezoic-privacy-policy-embed" />
          </div>
          <p className="mt-4">
            You can also read the{' '}
            <a
              href="https://g.ezoic.net/privacy/saddlebagexchange.com"
              className="text-blue-600 dark:text-blue-400 underline">
              Ezoic privacy disclosures for Saddlebag Exchange
            </a>
            , including when the embedded disclosure is unavailable or blocked
            by your browser.
          </p>
        </section>

        <section aria-labelledby="privacy-choices">
          <h2 id="privacy-choices" className="text-xl font-semibold">
            Your choices and questions
          </h2>
          <p className="mt-2">
            Use the consent controls displayed on the site to manage the choices
            available to you. You can also clear or block cookies and local
            storage through your browser settings. Clearing this storage may
            reset your saved preferences or sign you out. Declining personalized
            advertising does not necessarily remove advertisements.
          </p>
          <p className="mt-2">
            For questions about this policy or your information, contact the
            Saddlebag Exchange team through our{' '}
            <a
              href="https://discord.com/servers/saddlebag-exchange-973380473281724476"
              className="text-blue-600 dark:text-blue-400 underline">
              Discord community
            </a>
            . Please do not post sensitive personal information in public
            channels.
          </p>
        </section>
      </div>
    </main>
  )
}
