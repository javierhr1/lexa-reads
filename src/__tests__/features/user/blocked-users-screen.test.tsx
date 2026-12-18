import { fireEvent, render } from '@testing-library/react-native'
import { Alert } from 'react-native'
import BlockedUsersScreen from '~/features/user/screens/blocked-users-screen'
import type { BlockedUser } from '~/features/user/user.queries'

const mockRefetch = jest.fn()
const mockUnblockMutate = jest.fn()
const mockBlockedState = {
  data: [] as BlockedUser[],
  isLoading: false,
  isError: false,
  refetch: mockRefetch
}
const mockUnblockState = {
  mutate: mockUnblockMutate,
  isPending: false,
  isError: false
}

jest.mock('expo-router', () => ({
  useRouter: () => ({
    back: jest.fn(),
    replace: jest.fn(),
    canGoBack: () => true
  })
}))
jest.mock('react-native-safe-area-context', () => ({
  useSafeAreaInsets: () => ({ top: 0, bottom: 0 })
}))
jest.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (key: string, params?: Record<string, unknown>) =>
      params?.username ? `${key}:${params.username}` : key
  })
}))
jest.mock('~/theme/colors', () => {
  const actual = jest.requireActual('~/theme/colors')
  return { ...actual, useColors: () => actual.rawLight }
})
jest.mock('~/features/user/hooks/useBlockedUsers', () => ({
  useBlockedUsers: () => mockBlockedState
}))
jest.mock('~/features/user/hooks/useBlockUser', () => ({
  useBlockUser: () => ({ unblock: mockUnblockState })
}))

const sampleBlocked: BlockedUser = {
  id: 'block-1',
  created_at: '2026-11-01T10:00:00Z',
  blocked: {
    id: 'user-blocked-1',
    username: 'lector_oculto',
    display_name: 'Lector Oculto',
    avatar_url: null
  }
}

describe('Pantalla de usuarios bloqueados', () => {
  beforeEach(() => {
    mockBlockedState.data = []
    mockBlockedState.isLoading = false
    mockBlockedState.isError = false
    mockRefetch.mockReset()
    mockUnblockMutate.mockReset()
    mockUnblockState.isPending = false
    mockUnblockState.isError = false
  })

  it('muestra esqueleto en carga, error recuperable y estado vacío con StateView', () => {
    mockBlockedState.isLoading = true
    const view = render(<BlockedUsersScreen />)
    expect(view.getByText('communityStates.loading')).toBeTruthy()

    mockBlockedState.isLoading = false
    mockBlockedState.isError = true
    view.rerender(<BlockedUsersScreen />)
    expect(view.getByText('blocked.loadError')).toBeTruthy()
    fireEvent.press(view.getByText('common.retry'))
    expect(mockRefetch).toHaveBeenCalledTimes(1)

    mockBlockedState.isError = false
    mockBlockedState.data = []
    view.rerender(<BlockedUsersScreen />)
    expect(view.getByText('blocked.empty')).toBeTruthy()
  })

  it('confirma el desbloqueo con ConfirmDialog sin usar Alert.alert', () => {
    const alertSpy = jest.spyOn(Alert, 'alert')
    mockBlockedState.data = [sampleBlocked]

    const view = render(<BlockedUsersScreen />)
    expect(view.getByText('Lector Oculto')).toBeTruthy()
    expect(view.getByText('@lector_oculto')).toBeTruthy()

    fireEvent.press(view.getByText('blocked.unblock'))
    expect(alertSpy).not.toHaveBeenCalled()
    expect(view.getByText('blocked.unblockTitle')).toBeTruthy()
    expect(view.getByText('blocked.unblockConfirm:lector_oculto')).toBeTruthy()

    const buttons = view.getAllByText('blocked.unblock')
    fireEvent.press(buttons[buttons.length - 1])
    expect(mockUnblockMutate).toHaveBeenCalledTimes(1)
    alertSpy.mockRestore()
  })
})
