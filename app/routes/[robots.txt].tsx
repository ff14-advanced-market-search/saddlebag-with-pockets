import type { LoaderFunction } from '@remix-run/cloudflare'

export const loader: LoaderFunction = () => {
  const robotText = `
  User-agent: *
  Allow: /
  Allow: /ffxiv
  Allow: /queries
  Allow: /wow
  Allow: /blog/*
  Allow: /options
  Allow: /queries/item-data/*
  Allow: /wow/item-data/*
  Allow: /ffxiv/itemlist
  Allow: /wow/itemlist
  Allow: /queries/recommended
  Allow: /ffxiv/marketshare/queries
  Allow: /ffxiv/craftsim/queries
  Allow: /ffxiv/shopping-list
  Allow: /queries/listings
  Allow: /queries/item-history
  Allow: /ffxiv/self-purchase
  Allow: /undercut
  Allow: /price-sniper
  Allow: /allagan-data
  Allow: /wow/best-deals/recommended
  Allow: /wow/import-search
  Allow: /wow/upload-timers
  Allow: /wow-forever
  Allow: /wow-forever/upload-timers
  Allow: /wow-forever/marketshare/recommended
  Allow: /wow-forever/weekly-price-group-delta-recommended
  Allow: /wow/marketshare/recommended
  Allow: /wow/shortage-predictor
  Allow: /wow/legacy-marketshare
  Allow: /wow/price-alert
  Allow: /wow/region-undercut
  Allow: /wow/full-scan
  Allow: /wow/shortages/commodities
  Allow: /wow/shortages/single
  Allow: /wow/pet-marketshare
  Allow: /wow/weekly-price-group-delta
  Allow: /ffxiv/scrip-exchange
  Allow: /ffxiv/gc-seals-exchange
  Allow: /ffxiv/gc-seal-crafting
  Allow: /ffxiv/extended-history
  Allow: /ffxiv/best-deals/recommended
  Allow: /ffxiv/weekly-price-group-delta
  Allow: /gw2
  Allow: /gw2/marketshare/recommended
  Allow: /gw2/item-data/*
  Allow: /gw2/itemlist
  Allow: /gw2/weekly-price-group-delta

  Disallow: /nogooglebot/
  Disallow: /build/
  Disallow: /queries/full-scan
  Disallow: /ffxiv/marketshare
  Disallow: /ffxiv/craftsim
  Disallow: /ffxiv/shortage-predictor
  Disallow: /ffxiv/best-deals
  Disallow: /ffxiv/weekly-price-group-delta-recommended
  Disallow: /wow/best-deals
  Disallow: /wow/export-search
  Disallow: /wow/marketshare
  Disallow: /wow/economy-reports
  Disallow: /wow-forever/marketshare
  Disallow: /wow-forever/economy-reports
  Disallow: /wow-forever/weekly-price-group-delta
  Disallow: /wow-forever/shortage-predictor
  Disallow: /wow-forever/quantity-manipulation
  Disallow: /wow/shopping-list
  Disallow: /wow/out-of-stock
  Disallow: /queries/world-comparison
  Disallow: /wow/ilvl-shopping-list
  Disallow: /wow/ilvl-export-search
  Disallow: /wow/quantity-manipulation
  Disallow: /wow/weekly-price-group-delta-recommended
  Disallow: /gw2/marketshare
  Disallow: /gw2/weekly-price-group-delta-recommended
  Disallow: /gw2/item-data-detailed

  Disallow: /discord-callback
  Disallow: /discord-disconnect
  Disallow: /discord-login
  Disallow: /options
  Disallow: /refresh-discord-roles

  Sitemap: https://saddlebagexchange.com/sitemap-index.xml
  `
  return new Response(robotText, {
    status: 200,
    headers: {
      'Content-Type': 'text/plain'
    }
  })
}
