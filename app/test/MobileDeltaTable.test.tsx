import { renderToStaticMarkup } from 'react-dom/server'
import { expect, test } from 'vitest'
import MobileDeltaTable from '~/components/WoWResults/FullScan/MobileDeltaTable'

const renderTable = (sortId: string) =>
  renderToStaticMarkup(
    <MobileDeltaTable
      data={[
        { itemName: 'Alpha', datedSales: 1, salesPerDay: 100 },
        { itemName: 'Beta', datedSales: 2, salesPerDay: 1 }
      ]}
      sortingOrder={[{ id: sortId, desc: true }]}
      columnList={[
        { columnId: 'itemName', header: 'Name' },
        { columnId: 'datedSales', header: 'Dated sales' }
      ]}
      columnSelectOptions={['itemName', 'datedSales']}
    />
  )

test('replaces an unavailable mobile sort instead of using hidden legacy values', () => {
  const html = renderTable('salesPerDay')
  expect(html).toContain('value="itemName" selected=""')
  expect(html.indexOf('Beta')).toBeLessThan(html.indexOf('Alpha'))
})

test('preserves an available mobile sort and its direction', () => {
  const html = renderTable('datedSales')
  expect(html).toContain('value="datedSales" selected=""')
  expect(html.indexOf('Beta')).toBeLessThan(html.indexOf('Alpha'))
})
