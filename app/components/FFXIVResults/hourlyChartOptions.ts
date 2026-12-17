import type { Options } from 'highcharts'

export function hourlyChartOptions(
  categories: ReadonlyArray<{ name: string; fullDate: string }>,
  color: string | undefined
): Pick<Options, 'xAxis' | 'tooltip'> {
  return {
    xAxis: {
      categories: categories.map(({ name }) => name),
      labels: { style: { color } },
      lineColor: color
    },
    tooltip: {
      formatter() {
        const { point } = this
        const date = categories[point.index]?.fullDate ?? point.category
        return `${date}<br/>${point.series.name}: ${point.y}`
      }
    }
  }
}
