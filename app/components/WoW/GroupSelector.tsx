interface GroupSelectorProps {
  selectedGroup: string
  groups: string[]
  itemCounts?: Record<string, number>
  onGroupSelect: (group: string) => void
  darkMode: boolean
}

/**
 * Renders a group selection UI with buttons for each group and an "All Groups" option.
 *
 * Displays a message if no groups are available. Button styles and text adapt to the selected group and dark mode setting. Invokes {@link onGroupSelect} with the chosen group name when a button is clicked.
 */
export default function GroupSelector({
  selectedGroup,
  groups,
  itemCounts,
  onGroupSelect,
  darkMode
}: GroupSelectorProps) {
  const getButtonClass = (isSelected: boolean) => `
    p-2 rounded transition-colors duration-200 
    ${
      isSelected
        ? 'bg-blue-500 text-white hover:bg-blue-600'
        : darkMode
        ? 'bg-slate-800 text-gray-100 hover:bg-slate-700'
        : 'bg-gray-100 text-gray-900 hover:bg-gray-200'
    }`

  return (
    <div className="flex flex-wrap gap-2">
      <button
        type="button"
        onClick={() => onGroupSelect('All')}
        className={getButtonClass(selectedGroup === 'All')}>
        All Groups
      </button>
      {groups.length === 0 && (
        <p className="text-sm text-gray-500 dark:text-gray-400 p-2">
          No groups available
        </p>
      )}
      {groups.map((group) => (
        <button
          key={group}
          type="button"
          onClick={() => onGroupSelect(group)}
          aria-current={selectedGroup === group ? 'true' : 'false'}
          className={getButtonClass(selectedGroup === group)}>
          {group}
          {itemCounts?.[group] != null ? ` (${itemCounts[group]})` : null}
        </button>
      ))}
    </div>
  )
}
