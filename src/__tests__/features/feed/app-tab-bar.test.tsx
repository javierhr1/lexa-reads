import type { ComponentProps } from 'react'
import { fireEvent, render } from '@testing-library/react-native'
import { AppTabBar } from '~/components/AppTabBar'

let mockWidth = 375
const mockPush = jest.fn()
const mockHapticSelection = jest.fn()
jest.mock('react-native/Libraries/Utilities/useWindowDimensions', () => ({
  __esModule: true,
  default: () => ({ width: mockWidth, height: 844 })
}))
jest.mock('expo-router', () => ({ useRouter: () => ({ push: mockPush }) }))
jest.mock('~/components/ThemeToggle', () => ({ ThemeToggle: () => null }))
jest.mock('~/features/auth/utils/haptics', () => ({
  hapticSelection: () => mockHapticSelection()
}))
jest.mock('react-native-safe-area-context', () => ({
  useSafeAreaInsets: () => ({ bottom: 0, top: 0 })
}))
jest.mock('react-i18next', () => ({
  useTranslation: () => ({ t: (key: string) => key })
}))
jest.mock('~/features/notifications/hooks/useUnreadCount', () => ({
  useUnreadCount: () => ({ data: 3 })
}))
jest.mock('~/theme/colors', () => ({
  useColors: () => ({ accent: '#000', t2: '#45464d', sr: '#f6ece6' })
}))

// Construye únicamente las dependencias que usa la barra; los eventos quedan observables.
function harness() {
  const navigation = {
    navigate: jest.fn(),
    emit: jest.fn().mockReturnValue({ defaultPrevented: false })
  }
  const props = {
    state: {
      index: 0,
      routes: [
        { key: 'feed-key', name: 'feed' },
        { key: 'search-key', name: 'search' },
        { key: 'notifications-key', name: 'notifications' }
      ]
    },
    navigation
  } as unknown as ComponentProps<typeof AppTabBar>
  return { navigation, view: render(<AppTabBar {...props} />) }
}

describe('Eventos de la navegación principal', () => {
  beforeEach(() => {
    mockWidth = 375
    mockPush.mockClear()
    mockHapticSelection.mockClear()
  })

  it('emite tabPress y navega solo cuando el destino cambia', () => {
    const { navigation, view } = harness()
    fireEvent.press(view.getByLabelText('stitch.shell.tabs.feed'))
    expect(navigation.emit).toHaveBeenCalledWith({
      type: 'tabPress',
      target: 'feed-key',
      canPreventDefault: true
    })
    expect(navigation.navigate).not.toHaveBeenCalled()
    fireEvent.press(view.getByLabelText('stitch.shell.tabs.search'))
    expect(navigation.navigate).toHaveBeenCalledWith('search')
    expect(mockHapticSelection).toHaveBeenCalledTimes(1)
  })

  it('respeta la cancelación y conserva la pulsación prolongada', () => {
    const { navigation, view } = harness()
    navigation.emit.mockReturnValue({ defaultPrevented: true })
    const destination = view.getByLabelText('stitch.shell.tabs.search')
    fireEvent.press(destination)
    expect(navigation.navigate).not.toHaveBeenCalled()
    fireEvent(destination, 'longPress')
    expect(navigation.emit).toHaveBeenLastCalledWith({
      type: 'tabLongPress',
      target: 'search-key'
    })
  })

  it('muestra las pestañas y el contador en móvil', () => {
    const { view } = harness()
    expect(
      view.getByRole('tab', { name: 'stitch.shell.tabs.feed', selected: true })
    ).toBeOnTheScreen()
    expect(
      view.getByRole('tab', { name: 'stitch.shell.unreadNotifications' })
    ).toBeOnTheScreen()
    expect(view.getByText('3')).toBeOnTheScreen()
    expect(view.queryByText('lexa')).toBeNull()
    expect(view.queryByText('communityMenu.clubs')).toBeNull()
  })

  it('mantiene las pestañas y añade los accesos editoriales en escritorio', () => {
    mockWidth = 1024
    const { view } = harness()
    expect(view.getByRole('header', { name: 'lexa' })).toBeOnTheScreen()
    expect(
      view.getByRole('tab', { name: 'stitch.shell.tabs.feed', selected: true })
    ).toBeOnTheScreen()
    fireEvent.press(view.getByRole('button', { name: 'communityMenu.clubs' }))
    fireEvent.press(
      view.getByRole('button', { name: 'communityMenu.messages' })
    )
    fireEvent.press(view.getByRole('button', { name: 'profile.settings' }))
    expect(mockPush.mock.calls).toEqual([
      ['/clubs'],
      ['/messages'],
      ['/settings']
    ])
  })
})
