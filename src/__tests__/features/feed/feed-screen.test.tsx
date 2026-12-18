import { fireEvent, render } from '@testing-library/react-native'
import { RefreshControl } from 'react-native'
import FeedScreen from '~/features/feed/screens/feed-screen'
import type { FeedItem } from '~/features/feed/feed.queries'

const mockRefetch = jest.fn()
const mockFeedQuery = {
  data: {
    pages: [
      { items: [{ id: 'activity-1', book: { title: 'Atlas de la lluvia' } }] }
    ]
  },
  isError: false,
  isRefetching: false,
  isRefetchError: false,
  refetch: mockRefetch
}

jest.mock('expo-router', () => ({ useRouter: () => ({}) }))
jest.mock('@shopify/flash-list', () => ({
  FlashList:
    jest.requireActual<typeof import('react-native')>('react-native').FlatList
}))
jest.mock('~/components/AppHeader', () => ({ AppHeader: () => null }))
jest.mock('~/features/feed/hooks/useFeed', () => ({
  useFeed: () => mockFeedQuery
}))
jest.mock('~/features/feed/components/FeedCard', () => {
  const { Text } =
    jest.requireActual<typeof import('react-native')>('react-native')
  return {
    // Identifica la tarjeta que debe permanecer visible durante el refresco.
    FeedCard: ({ item }: { item: FeedItem }) => <Text>{item.book.title}</Text>
  }
})
jest.mock('~/features/user/hooks/useSearchUsers', () => ({
  useSearchUsers: () => ({})
}))
jest.mock('~/features/user/components/UserCard', () => ({
  UserCard: () => null
}))
jest.mock('react-native-safe-area-context', () => ({
  useSafeAreaInsets: () => ({ top: 0 })
}))
jest.mock('react-i18next', () => ({
  useTranslation: () => ({ t: (key: string) => key })
}))

it('refresca desde la lista y conserva las tarjetas cuando falla la actualización', () => {
  const view = render(<FeedScreen />)
  fireEvent(view.UNSAFE_getByType(RefreshControl), 'refresh')
  expect(mockRefetch).toHaveBeenCalledWith({ cancelRefetch: false })

  mockFeedQuery.isRefetching = true
  view.rerender(<FeedScreen />)
  expect(view.UNSAFE_getByType(RefreshControl).props.refreshing).toBe(true)
  expect(view.getByText('Atlas de la lluvia')).toBeOnTheScreen()

  mockFeedQuery.isRefetching = false
  mockFeedQuery.isRefetchError = true
  mockFeedQuery.isError = true
  view.rerender(<FeedScreen />)
  expect(view.UNSAFE_getByType(RefreshControl).props.refreshing).toBe(false)
  expect(view.getByText('Atlas de la lluvia')).toBeOnTheScreen()
  expect(view.getByRole('alert', { name: 'common.error' })).toBeOnTheScreen()
})
