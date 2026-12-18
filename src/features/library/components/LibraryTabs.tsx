import { useTranslation } from 'react-i18next'
import { type BookStatus } from '~/lib/book-status'
import { SegmentedTabs } from './SegmentedTabs'

const TABS: { status: BookStatus; labelKey: string }[] = [
  { status: 'reading', labelKey: 'library.tabReading' },
  { status: 'read', labelKey: 'library.tabRead' },
  { status: 'want_to_read', labelKey: 'library.tabWantToRead' },
  { status: 'abandoned', labelKey: 'library.tabAbandoned' }
]

interface Props {
  activeTab: BookStatus
  countByStatus?: Record<BookStatus, number>
  onTabChange: (status: BookStatus) => void
}

// Presenta las cuatro estanterías con sus totales.
export function LibraryTabs({ activeTab, countByStatus, onTabChange }: Props) {
  const { t } = useTranslation()
  return (
    <SegmentedTabs
      active={activeTab}
      onChange={onTabChange}
      tabs={TABS.map(({ status, labelKey }) => ({
        id: status,
        label: t(labelKey),
        count: countByStatus?.[status] ?? '…'
      }))}
    />
  )
}
