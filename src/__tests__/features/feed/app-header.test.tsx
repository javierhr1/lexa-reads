import { render } from '@testing-library/react-native'
import { AppHeader } from '~/components/AppHeader'

let mockWidth = 375
jest.mock('react-native/Libraries/Utilities/useWindowDimensions', () => ({
  __esModule: true,
  default: () => ({ width: mockWidth, height: 844 })
}))
jest.mock('~/features/feed/components/CommunityMenu', () => {
  const { Pressable } =
    jest.requireActual<typeof import('react-native')>('react-native')
  return {
    CommunityMenu: () => (
      <Pressable accessibilityRole="button" accessibilityLabel="Comunidad" />
    )
  }
})
jest.mock('~/components/ThemeToggle', () => {
  const { Pressable } =
    jest.requireActual<typeof import('react-native')>('react-native')
  return {
    ThemeToggle: () => (
      <Pressable accessibilityRole="button" accessibilityLabel="Cambiar tema" />
    )
  }
})

describe('Cabecera del shell', () => {
  it('muestra únicamente Comunidad y el cambio de tema junto a la marca en móvil', () => {
    mockWidth = 375
    const view = render(<AppHeader />)
    expect(view.getByRole('header', { name: 'lexa' })).toBeOnTheScreen()
    expect(view.getByRole('button', { name: 'Comunidad' })).toBeOnTheScreen()
    expect(view.getByRole('button', { name: 'Cambiar tema' })).toBeOnTheScreen()
    expect(view.getAllByRole('button')).toHaveLength(2)
  })

  it('se oculta al activarse el sidebar a partir de 1024 px', () => {
    mockWidth = 1024
    const view = render(<AppHeader />)
    expect(view.toJSON()).toBeNull()
  })
})
