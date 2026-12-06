export interface ExpansionOption {
  label: string
  value: string
}

export const expansionOptions: ExpansionOption[] = [
  { label: 'All', value: '-1' },
  { label: 'Classic (Vanilla)', value: '1' },
  { label: 'The Burning Crusade', value: '2' },
  { label: 'Wrath of the Lich King', value: '3' },
  { label: 'Cataclysm', value: '4' },
  { label: 'Mists of Pandaria', value: '5' },
  { label: 'Warlords of Draenor', value: '6' },
  { label: 'Legion', value: '7' },
  { label: 'Battle for Azeroth', value: '8' },
  { label: 'Shadowlands', value: '9' },
  { label: 'Dragonflight', value: '10' },
  { label: 'The War Within', value: '11' },
  { label: 'Midnight Expanse', value: '12' }
]

/**
 * Latest Retail expansion ID from `expansionOptions` (excludes All = -1).
 * Keep in sync with Aetheryte `Validator.LATEST_WOW_EXPANSION_NUMBER` /
 * `wow_patchNumber.patchNumber` (Midnight Expanse = 12).
 */
export const getLatestExpansionNumber = (): number => {
  const numbered = expansionOptions
    .map((exp) => Number(exp.value))
    .filter((value) => Number.isFinite(value) && value > 0)
  return Math.max(...numbered)
}

/**
 * Gets the expansion name from its number
 * @param expansionNumber The expansion number to look up
 * @returns The expansion name or "All" for -1, or "Unknown Expansion" if not found
 */
export const getExpansionName = (expansionNumber: number): string => {
  if (expansionNumber === -1) return 'All'
  const expansion = expansionOptions.find(
    (exp) => Number(exp.value) === expansionNumber
  )
  return expansion?.label ?? `Unknown Expansion (${expansionNumber})`
}
