import { useState } from 'react'

export function useChartTime(data: object) {
  const [snapshot, setSnapshot] = useState(() => ({ data, time: Date.now() }))

  if (snapshot.data === data) return snapshot.time

  const nextSnapshot = { data, time: Date.now() }
  setSnapshot(nextSnapshot)
  return nextSnapshot.time
}
