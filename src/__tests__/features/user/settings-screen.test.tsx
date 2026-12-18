import { fireEvent, render } from '@testing-library/react-native'
import SettingsScreen from '~/features/user/screens/settings-screen'

const mockPush = jest.fn()
const mockBack = jest.fn()
const mockReplace = jest.fn()
const mockSetMode = jest.fn()
const mockSetAppLanguage = jest.fn()
const mockLogout = jest.fn()
const mockExport = jest.fn()
const mockUpdateProfile = jest.fn()
const mockUpdateGoal = jest.fn()

let mockLanguage = 'es'
let mockThemeMode: 'light' | 'dark' | 'system' = 'system'

jest.mock('expo-constants', () => ({
  __esModule: true,
  default: { expoConfig: { version: '1.0.1' } }
}))
jest.mock('expo-router', () => ({
  useRouter: () => ({
    push: mockPush,
    back: mockBack,
    replace: mockReplace,
    canGoBack: () => true
  })
}))
jest.mock('react-native-safe-area-context', () => ({
  useSafeAreaInsets: () => ({ top: 0, bottom: 0 })
}))
jest.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (key: string, params?: Record<string, unknown>) =>
      params?.name ? `${key}:${params.name}` : key,
    i18n: {
      language: mockLanguage,
      resolvedLanguage: mockLanguage
    }
  })
}))
jest.mock('~/lib/i18n', () => ({
  resolveLanguage: (lang?: string | null) =>
    lang?.startsWith('en') ? 'en' : 'es',
  setAppLanguage: (...args: unknown[]) => mockSetAppLanguage(...args)
}))
jest.mock('~/stores/theme.store', () => ({
  useThemeStore: (selector: (s: any) => any) =>
    selector({ mode: mockThemeMode, setMode: mockSetMode })
}))
jest.mock('~/theme/colors', () => {
  const actual = jest.requireActual('~/theme/colors')
  return { ...actual, useColors: () => actual.rawLight }
})
jest.mock('~/features/auth/utils/haptics', () => ({
  hapticSelection: jest.fn()
}))
jest.mock('~/features/user/hooks/useMe', () => ({
  useMe: () => ({
    data: {
      id: 'user-1',
      display_name: 'Lucía Serrano',
      username: 'lucia_lee',
      avatar_url: null,
      is_private: false
    }
  })
}))
jest.mock('~/features/user/hooks/useReadingGoal', () => ({
  useReadingGoal: () => ({ data: { goal: 24, goalYear: 2026 } })
}))
jest.mock('~/features/user/hooks/useUpdateReadingGoal', () => ({
  useUpdateReadingGoal: () => ({
    mutate: mockUpdateGoal,
    isPending: false,
    isError: false
  })
}))
jest.mock('~/features/user/hooks/useUpdateProfile', () => ({
  useUpdateProfile: () => ({
    mutate: mockUpdateProfile,
    isPending: false,
    isError: false
  })
}))
jest.mock('~/features/user/hooks/useBlockedUsers', () => ({
  useBlockedUsers: () => ({ data: [] })
}))
jest.mock('~/features/user/hooks/useAccountDeletion', () => ({
  useAccountDeletion: () => ({
    request: null,
    requestDeletion: { mutate: jest.fn(), isPending: false },
    cancelDeletion: { mutate: jest.fn(), isPending: false }
  })
}))
jest.mock('~/features/user/hooks/useExportUserData', () => ({
  useExportUserData: () => ({ mutate: mockExport, isPending: false })
}))
jest.mock('~/features/auth/hooks/useLogout', () => ({
  useLogout: () => ({ mutate: mockLogout, isPending: false })
}))

describe('Pantalla de Ajustes', () => {
  beforeEach(() => {
    mockLanguage = 'es'
    mockThemeMode = 'system'
    mockPush.mockReset()
    mockBack.mockReset()
    mockReplace.mockReset()
    mockSetMode.mockReset()
    mockSetAppLanguage.mockReset()
    mockLogout.mockReset()
    mockExport.mockReset()
  })

  it('muestra la versión dinámica desde expo-constants y cambia idioma a inglés', () => {
    const view = render(<SettingsScreen />)

    expect(view.getByText('lexa · v1.0.1')).toBeTruthy()
    fireEvent.press(view.getByText('settings.languageEn'))
    expect(mockSetAppLanguage).toHaveBeenCalledWith('en')
  })

  it('cambia el tema activo y ejecuta cerrar sesión y exportar datos', () => {
    const view = render(<SettingsScreen />)

    fireEvent.press(view.getByText('settings.themeDark'))
    expect(mockSetMode).toHaveBeenCalledWith('dark')

    fireEvent.press(view.getByText('settings.exportData'))
    expect(mockExport).toHaveBeenCalledTimes(1)

    fireEvent.press(view.getByText('settings.logout'))
    expect(mockLogout).toHaveBeenCalledTimes(1)
  })
})
