import type { ReactNode } from 'react'
import { useState } from 'react'
import { ContentContainer, PageWrapper, Title } from '~/components/Common'
import DebouncedInput from '~/components/Common/DebouncedInput'
import type { ColumnList } from '~/components/Tables/FullTable'
import FullTable from '~/components/Tables/FullTable'
import CSVButton from '~/components/utilities/CSVButton'
import MobileTable from '~/components/WoWResults/FullScan/MobileTable'

export interface ChartSeries {
  p: number[]
  q: number[]
  title: string
  t?: number[]
}

export interface SortOrder<Row extends object = object> {
  id: keyof Row & string
  desc: boolean
}

interface ChartResultsPageProps {
  pageTitle: string
  description?: string
  chartModal: ReactNode
  children: ReactNode
}

interface PriceQuantityChartButtonProps {
  onPress: () => void
}

interface ResultsTableShellProps<Row extends object> {
  data: Row[]
  columnList: ColumnList<Row>[]
  csvFilename: string
  excludeCols: string[]
  mobileColumnList: { columnId: string; header: string }[]
  mobileSelectOptions: string[]
  sortingOrder: SortOrder<Row>[]
}

export const formatPercentCell = (value: unknown, fallback = '—') => {
  const num =
    typeof value === 'number' ? value : Number.parseFloat(String(value))
  return <p>{Number.isFinite(num) ? `${num.toFixed(2)}%` : fallback}</p>
}

export const formatMultiplierCell = (value: unknown) => {
  const num =
    typeof value === 'number' ? value : Number.parseFloat(String(value))
  return <p>{Number.isFinite(num) ? `${num.toFixed(2)}x` : '0.00x'}</p>
}

type ItemLinkFn = (
  // eslint-disable-next-line @typescript-eslint/no-unused-vars, no-unused-vars -- type-position param
  itemId: number
) => ReactNode

/** Module-level accessor so item-link cells stay JSX.Element|null without nested components. */
export const itemLinkColumnAccessor =
  <Row extends { item_id: number }>(renderItemLink: ItemLinkFn) =>
  ({ row }: { row: Row }): JSX.Element | null =>
    <>{renderItemLink(row.item_id) ?? null}</>

export const ChartResultsPage = ({
  pageTitle,
  description,
  chartModal,
  children
}: Readonly<ChartResultsPageProps>) => (
  <PageWrapper>
    <>
      <ContentContainer>
        <>
          <Title title={pageTitle} />
          {description ? (
            <p className="mt-2 text-sm text-gray-600 dark:text-gray-300">
              {description}
            </p>
          ) : null}
        </>
      </ContentContainer>
      {children}
      {chartModal}
    </>
  </PageWrapper>
)

export const PriceQuantityChartButton = ({
  onPress
}: Readonly<PriceQuantityChartButtonProps>) => (
  <button
    type="button"
    className="inline-flex items-center rounded-md bg-black px-2.5 py-2 text-sm font-medium text-white"
    onClick={() => {
      onPress()
    }}>
    Price V Quantity
  </button>
)

export function ResultsTableShell<Row extends object>({
  data,
  columnList,
  csvFilename,
  excludeCols,
  mobileColumnList,
  mobileSelectOptions,
  sortingOrder
}: Readonly<ResultsTableShellProps<Row>>) {
  const [globalFilter, setGlobalFilter] = useState('')
  const csvColumns = columnList
    .filter((col) => !excludeCols.includes(col.columnId))
    .map(({ header, columnId }) => ({
      title: header,
      value: columnId as keyof Row
    }))

  return (
    <>
      <div className="flex justify-between">
        <CSVButton data={data} columns={csvColumns} filename={csvFilename} />
        <DebouncedInput
          onDebouncedChange={(value) => {
            setGlobalFilter(value)
          }}
          className={'hidden sm:block p-2 rounded-md'}
          placeholder={'Search...'}
        />
      </div>
      <div className="hidden sm:block">
        <FullTable
          data={data}
          columnList={columnList}
          globalFilter={globalFilter}
          sortingOrder={sortingOrder}
        />
      </div>
      <div className="sm:hidden">
        <MobileTable
          data={data}
          columnList={mobileColumnList}
          rowLabels={columnList}
          columnSelectOptions={mobileSelectOptions}
          sortingOrder={sortingOrder}
        />
      </div>
    </>
  )
}
