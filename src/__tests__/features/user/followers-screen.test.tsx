import { fireEvent, render } from '@testing-library/react-native'
import FollowersScreen from '~/features/user/screens/followers-screen'
import type { ProfileData } from '~/types/user'

const mockPush = jest.fn()
const mockBack = jest.fn()
const mockReplace = jest.fn()

let mockProfileState: {
  data: ProfileData | null
  isPending: boolean
  isError: boolean
  isFetching: boolean
  refetch: jest.Mock
}

let mockFollowersState: {
  data: { pages: { items: unknown[] }[] } | undefined
  isPending: boolean
  isError: boolean
  isRefetching: boolean
  isFetching: boolean
  isFetchingNextPage: boolean
  isFetchNextPageError: boolean
  hasNextPage: boolean
  refetch: jest.Mock
  fetchNextPage: jest.Mock
}

jest.mock('expo-router', () => ({
  useLocalSearchParams: () => ({ username: 'lucia_lee', tab: 'followers' }),
  useRouter: () => ({
    push: mockPush,
    back: mockBack,
    replace: mockReplace,
    canGoBack: () => true
  })
}))

jest.mock('@shopify/flash-list', () => ({
  FlashList:
    jest.requireActual<typeof import('react-native')>('react-native').FlatList
}))

jest.mock('react-native-safe-area-context', () => ({
  useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 })
}))

jest.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (key: string) => key
  })
}))

jest.mock('~/lib/utils', () => ({
  cn: (...values: (string | false | null | undefined)[]) =>
    values.filter(Boolean).join(' ')
}))

jest.mock('~/theme/colors', () => ({
  rawDark: { bg: '#110E0B' },
  alpha: () => 'rgba(0,0,0,0.5)',
  useColors: () => ({
    text: '#181411',
    t2: '#5F564D',
    t3: '#685E54',
    accent: '#A54E22',
    accentSolid: '#AD5525',
    accentText: '#9A481B',
    onAccent: '#FFFDF9',
    error: '#B62824',
    sr: '#F1EAE0',
    sh: '#E4DACD',
    surface: '#FFFFFF',
    border: '#B5ABA0',
    borderSubtle: '#DDD4C8',
    controlBorder: '#8D8277'
  })
}))

jest.mock('~/features/auth/utils/haptics', () => ({
  hapticTap: jest.fn(),
  hapticSelection: jest.fn()
}))

jest.mock('~/stores/auth.store', () => ({
  useAuthStore: (selector: (s: { user: { id: string } }) => unknown) =>
    selector({ user: { id: 'viewer-1' } })
}))

jest.mock('~/features/user/hooks/useProfile', () => ({
  useProfile: () => mockProfileState
}))

jest.mock('~/features/user/hooks/useFollowers', () => ({
  useFollowers: () => mockFollowersState
}))

jest.mock('~/features/user/hooks/useFollowing', () => ({
  useFollowing: () => mockFollowersState
}))

jest.mock('~/features/user/components/UserCard', () => {
  const { Text } =
    jest.requireActual<typeof import('react-native')>('react-native')
  return {
    UserCard: ({ user }: { user: { username: string } }) => (
      <Text>@{user.username}</Text>
    )
  }
})

const publicProfile: ProfileData = {
  id: 'target-1',
  username: 'lucia_lee',
  display_name: 'Lucía Serrano',
  avatar_url: null,
  bio: null,
  favorite_genres: null,
  books_read_count: 12,
  reviews_count: 4,
  followers_count: 2,
  following_count: 3,
  is_private: false,
  reading_goal: 12,
  reading_goal_year: 2026,
  onboarding_completed: true,
  onboarding_step: 4,
  created_at: '2025-02-01T12:00:00Z',
  follow_status: 'accepted',
  is_following: true,
  is_blocked_by_me: false
}

beforeEach(() => {
  jest.clearAllMocks()
  mockProfileState = {
    data: publicProfile,
    isPending: false,
    isError: false,
    isFetching: false,
    refetch: jest.fn()
  }
  mockFollowersState = {
    data: { pages: [{ items: [] }] },
    isPending: false,
    isError: false,
    isRefetching: false,
    isFetching: false,
    isFetchingNextPage: false,
    isFetchNextPageError: false,
    hasNextPage: false,
    refetch: jest.fn(),
    fetchNextPage: jest.fn()
  }
})

it('alterna pestañas segmentadas y muestra StateView cuando la lista está vacía', () => {
  const view = render(<FollowersScreen />)

  expect(view.getByText('social.empty.followers')).toBeOnTheScreen()

  fireEvent.press(view.getByRole('tab', { name: 'social.following' }))
  expect(view.getByText('social.empty.following')).toBeOnTheScreen()
})

it('muestra ListSkeleton mientras cargan los seguidores y StateView privado si no hay acceso', () => {
  mockFollowersState.isPending = true
  const view = render(<FollowersScreen />)
  expect(view.getByText('communityStates.loading')).toBeOnTheScreen()

  mockProfileState.data = {
    ...publicProfile,
    is_private: true,
    follow_status: null,
    is_following: false
  }
  mockFollowersState.isPending = false
  view.rerender(<FollowersScreen />)
  expect(view.getByText('social.privateAccount')).toBeOnTheScreen()
})
