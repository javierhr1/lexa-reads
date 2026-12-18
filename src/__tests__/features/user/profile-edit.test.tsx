import { fireEvent, render } from '@testing-library/react-native'
import { EditProfileSheet } from '~/features/user/components/EditProfileSheet'
import EditProfileScreen from '~/features/user/screens/edit-profile-screen'
import type { UserProfile } from '~/types/user'

const mockBack = jest.fn()
const mockReplace = jest.fn()
const mockUpdateMutate = jest.fn()
let mockIsPending = false
let mockIsError = false

const sampleUser: UserProfile = {
  id: 'user-1',
  username: 'lucia_lee',
  display_name: 'Lucía Serrano',
  avatar_url: null,
  bio: 'Cuentos y memoria.',
  favorite_genres: ['realismo'],
  books_read_count: 18,
  reviews_count: 7,
  followers_count: 26,
  following_count: 41,
  is_private: false,
  reading_goal: 20,
  reading_goal_year: 2026,
  onboarding_completed: true,
  onboarding_step: 4,
  created_at: '2025-02-01T12:00:00Z'
}

jest.mock('expo-router', () => ({
  useRouter: () => ({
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
    t: (key: string) => key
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
    controlBorder: '#8D8277'
  })
}))

jest.mock('~/features/auth/utils/haptics', () => ({
  hapticTap: jest.fn(),
  hapticSelection: jest.fn()
}))

jest.mock('~/features/user/hooks/useMe', () => ({
  useMe: () => ({ data: sampleUser })
}))

jest.mock('~/features/user/hooks/useUpdateProfile', () => ({
  useUpdateProfile: () => ({
    mutate: mockUpdateMutate,
    isPending: mockIsPending,
    isError: mockIsError
  })
}))

beforeEach(() => {
  jest.clearAllMocks()
  mockIsPending = false
  mockIsError = false
})

it('guarda cambios desde EditProfileSheet dentro de BottomSheet y cierra solo al confirmar', () => {
  const onClose = jest.fn()
  mockUpdateMutate.mockImplementation(
    (_payload: unknown, options?: { onSuccess?: () => void }) => {
      options?.onSuccess?.()
    }
  )

  const view = render(<EditProfileSheet user={sampleUser} onClose={onClose} />)

  fireEvent.changeText(
    view.getByLabelText('editProfile.name'),
    '  Lucía de los libros  '
  )
  fireEvent(
    view.getByLabelText('editProfile.privateAccount'),
    'valueChange',
    true
  )
  fireEvent.press(view.getByRole('button', { name: 'common.saveChanges' }))

  expect(mockUpdateMutate).toHaveBeenCalledWith(
    {
      display_name: 'Lucía de los libros',
      bio: 'Cuentos y memoria.',
      favorite_genres: ['realismo'],
      is_private: true
    },
    expect.objectContaining({ onSuccess: onClose })
  )
  expect(onClose).toHaveBeenCalledTimes(1)
})

it('reutiliza ProfileFormFields en EditProfileScreen y muestra error sin perder el borrador', () => {
  mockIsError = true
  const view = render(<EditProfileScreen />)

  expect(view.getByLabelText('editProfile.name').props.value).toBe(
    'Lucía Serrano'
  )
  expect(view.getByRole('alert')).toHaveTextContent('editProfile.saveError')

  fireEvent.changeText(view.getByLabelText('editProfile.name'), 'Lucía V.')
  fireEvent.press(view.getByRole('button', { name: 'common.saveChanges' }))

  expect(mockUpdateMutate).toHaveBeenCalledWith(
    expect.objectContaining({ display_name: 'Lucía V.' }),
    expect.objectContaining({ onSuccess: expect.any(Function) })
  )
})
