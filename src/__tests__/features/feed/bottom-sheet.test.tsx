import { fireEvent, render } from '@testing-library/react-native'
import { Modal, Text } from 'react-native'
import { BottomSheet } from '~/components/ui/BottomSheet'

jest.mock('react-i18next', () => ({
  useTranslation: () => ({ t: (key: string) => key })
}))
jest.mock('react-native-safe-area-context', () => ({
  useSafeAreaInsets: () => ({ top: 0, bottom: 0 })
}))
jest.mock('~/theme/colors', () => ({
  useColors: () => ({ text: '#181411' }),
  rawDark: { bg: '#110E0B' },
  alpha: () => 'rgba(17,14,11,0.56)'
}))

describe('Cierre de la hoja compartida', () => {
  it.each([true, false])(
    'protege los tres cierres mientras busy=%s',
    (busy) => {
      const onClose = jest.fn()
      const view = render(
        <BottomSheet title="Acciones" busy={busy} onClose={onClose}>
          <Text>Contenido</Text>
        </BottomSheet>
      )
      const close = view.getByRole('button', { name: 'common.close' })
      if (busy) expect(close).toBeDisabled()
      else expect(close).toBeEnabled()

      fireEvent.press(close)
      fireEvent.press(
        view.getByTestId('bottom-sheet-backdrop', {
          includeHiddenElements: true
        })
      )
      fireEvent(view.UNSAFE_getByType(Modal), 'requestClose')
      expect(onClose).toHaveBeenCalledTimes(busy ? 0 : 3)
      expect(view.getByText('Contenido')).toBeOnTheScreen()
    }
  )
})
