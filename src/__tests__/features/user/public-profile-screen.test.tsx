import { fireEvent, render } from '@testing-library/react-native'
import PublicProfileScreen from '~/features/user/screens/public-profile-screen'
import type { ProfileData } from '~/types/user'

const mockPush = jest.fn()
const mockBack = jest.fn()
const mockReplace = jest.fn()
const mockStartDMMutate = jest.fn()
const mockBlockMutate = jest.fn()

let mockProfileData: ProfileData | null = null
let mockIsFetching = false

jest.mock('expo-router', () => ({
  useLocalSearchParams: () => ({ username: 'ines_lee' }),
  useRouter: () => ({
    push: mockPush,
    back: mockBack,
    replace: mockReplace,
    canGoBack: () => true
  })
}))

jest.mock('react-native-safe-area-context', () => ({
  useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 })
}))

jest.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (key: string) => key,
    i18n: { language: 'es' }
  })
}))

jest.mock('~/lib/utils', () => ({
  cn: (...values: (string | false | null | undefined)[]) =>
    values.filter(Boolean).join(' ')
}))

jest.mock('~/theme/colors', () => ({
  rawDark: { bg: '#110E0B' },
  fixed: { avatar: { profile: ['#C4783A'], derived: ['#C4783A'] } },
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
    controlBorder: '#8D8277',
    star: '#a26000'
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
  useProfile: () => ({
    data: mockProfileData,
    isPending: false,
    isError: false,
    isFetching: mockIsFetching,
    refetch: jest.fn()
  }),
  useProfileContent: () => ({
    recentReads: {
      data: [],
      isPending: false,
      isError: false,
      refetch: jest.fn()
    },
    lists: {
      data: [],
      isPending: false,
      isError: false,
      refetch: jest.fn()
    }
  })
}))

jest.mock('~/features/chat/hooks/useStartDM', () => ({
  useStartDM: () => ({
    mutate: mockStartDMMutate,
    isPending: false,
    isError: false
  })
}))

jest.mock('~/features/user/hooks/useBlockUser', () => ({
  useBlockUser: () => ({
    block: {
      mutate: mockBlockMutate,
      isPending: false,
      isError: false
    }
  })
}))

jest.mock('~/features/user/components/FollowButton', () => {
  const { Text } =
    jest.requireActual<typeof import('react-native')>('react-native')
  return {
    FollowButton: () => <Text>FollowButton</Text>
  }
})

jest.mock('~/features/user/components/ReportSheet', () => ({
  ReportSheet: () => null
}))

const baseProfile: ProfileData = {
  id: 'target-42',
  username: 'ines_lee',
  display_name: 'Inés Molina',
  avatar_url: null,
  bio: 'Lectora de cuento y novela.',
  favorite_genres: ['clasico'],
  books_read_count: 14,
  reviews_count: 5,
  followers_count: 20,
  following_count: 11,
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
  mockProfileData = baseProfile
  mockIsFetching = false
})

it('navega a /messages/[conversationId] con conversationId al iniciar un mensaje directo', () => {
  mockStartDMMutate.mockImplementation(
    (_userId: string, options?: { onSuccess?: (id: string) => void }) => {
      options?.onSuccess?.('conv-42')
    }
  )

  const view = render(<PublicProfileScreen />)
  fireEvent.press(view.getByRole('button', { name: 'social.message' }))

  expect(mockStartDMMutate).toHaveBeenCalledWith(
    'target-42',
    expect.objectContaining({ onSuccess: expect.any(Function) })
  )
  expect(mockPush).toHaveBeenCalledWith({
    pathname: '/messages/[conversationId]',
    params: { conversationId: 'conv-42' }
  })
})

it('muestra el estado privado editorial y oculta el botón de mensaje cuando la cuenta es privada sin acceso', () => {
  mockProfileData = {
    ...baseProfile,
    is_private: true,
    follow_status: null,
    is_following: false
  }

  const view = render(<PublicProfileScreen />)

  expect(view.queryByRole('button', { name: 'social.message' })).toBeNull()
  expect(view.getByText('social.privateHint')).toBeOnTheScreen()
})
