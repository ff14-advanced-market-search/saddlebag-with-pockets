/**
 * Resolve a search input to an item id. Supports disambiguated suggestion
 * labels of the form `Item Name (12345)` (used when duplicate names exist),
 * then falls back to exact name lookup for free-text input.
 */
export const resolveCatalogItemId = (
  input: string,
  itemList: [string, string][]
): string | undefined => {
  const trimmed = input.trim()
  const disambiguated = /^(.*)\s\((\d+)\)$/.exec(trimmed)
  if (disambiguated) {
    const baseName = disambiguated[1]
    const itemId = disambiguated[2]
    const match = itemList.find(
      ([id, name]) =>
        id === itemId && name.toLowerCase() === baseName.toLowerCase()
    )
    if (match) {
      return match[0]
    }
  }

  const name = trimmed.toLowerCase()
  return itemList.find(([, itemName]) => itemName.toLowerCase() === name)?.[0]
}
