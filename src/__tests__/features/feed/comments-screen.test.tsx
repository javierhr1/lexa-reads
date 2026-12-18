import { fireEvent, render } from '@testing-library/react-native'
import CommentsScreen from '~/features/feed/screens/comments-screen'

const mockMutate = jest.fn()
const mockCreate = {
  mutate: mockMutate,
  isPending: false,
  isError: false
}
const mockRemove = {
  mutate: jest.fn(),
  reset: jest.fn(),
  isPending: false,
  isError: false
}
const mockComments = {
  data: {
    pages: [
      {
        items: [
          {
            id: '60000000-0000-4000-8000-000000000001',
            user_id: '20000000-0000-4000-8000-000000000002',
            target_type: 'activity',
            target_id: '40000000-0000-4000-8000-000000000001',
            parent_id: null,
            reply_to_user_id: null,
            body: 'Final secreto de la novela.',
            contains_spoilers: true,
            created_at: '2026-12-18T12:00:00.000Z',
            deleted_at: null,
            user: {
              id: '20000000-0000-4000-8000-000000000002',
              username: 'nora_reyes',
              display_name: 'Nora Reyes',
              avatar_url: null
            }
          }
        ]
      }
    ]
  },
  isError: false,
  isPending: false,
  hasNextPage: false,
  isFetchingNextPage: false,
  fetchNextPage: jest.fn(),
  refetch: jest.fn()
}

jest.mock('expo-router', () => ({
  useLocalSearchParams: () => ({
    id: '40000000-0000-4000-8000-000000000001',
    type: 'activity'
  }),
  useRouter: () => ({
    canGoBack: () => true,
    back: jest.fn(),
    replace: jest.fn()
  })
}))
jest.mock('@tanstack/react-query', () => ({
  useQuery: () => ({
    isSuccess: true,
    isError: false,
    isPending: false,
    data: {
      bookTitle: 'El jardín de los mapas',
      containsSpoilers: false,
      version: 'v1'
    },
    refetch: jest.fn()
  })
}))
jest.mock('@shopify/flash-list', () => ({
  FlashList:
    jest.requireActual<typeof import('react-native')>('react-native').FlatList
}))
jest.mock('~/features/feed/feed.queries', () => ({
  commentContextQueryOptions: (type: string, id: string) => ({
    queryKey: ['comment_context', type, id]
  })
}))
jest.mock('~/features/feed/hooks/useComments', () => ({
  useComments: () => mockComments
}))
jest.mock('~/features/feed/hooks/useCreateComment', () => ({
  useCreateComment: () => mockCreate
}))
jest.mock('~/features/feed/hooks/useDeleteComment', () => ({
  useDeleteComment: () => mockRemove
}))
jest.mock('~/lib/utils', () => ({
  formatRelativeTime: () => 'hace 3 h'
}))
jest.mock('~/features/auth/utils/haptics', () => ({
  hapticTap: jest.fn()
}))
jest.mock('~/stores/auth.store', () => ({
  useAuthStore: (selector: (s: { user: { id: string } }) => unknown) =>
    selector({ user: { id: '20000000-0000-4000-8000-000000000001' } })
}))
jest.mock('react-native-safe-area-context', () => ({
  useSafeAreaInsets: () => ({ top: 0, bottom: 0 })
}))
jest.mock('react-i18next', () => ({
  useTranslation: () => ({ t: (key: string) => key })
}))

beforeEach(() => {
  mockMutate.mockReset()
  mockCreate.isError = false
  mockCreate.isPending = false
})

it('oculta spoilers hasta revelarlos y conserva el borrador cuando falla el envío', () => {
  const view = render(<CommentsScreen />)

  expect(view.getByText('El jardín de los mapas')).toBeOnTheScreen()
  expect(view.queryByText('Final secreto de la novela.')).toBeNull()

  fireEvent.press(view.getByRole('button', { name: 'reviews.showSpoiler' }), {
    stopPropagation: jest.fn()
  })
  expect(view.getByText('Final secreto de la novela.')).toBeOnTheScreen()

  const input = view.getByLabelText('comments.placeholder')
  const spoilerSwitch = view.getByRole('switch')
  const sendButton = view.getByRole('button', { name: 'comments.send' })

  expect(spoilerSwitch.props.accessibilityState.checked).toBe(false)
  fireEvent.press(spoilerSwitch)
  expect(spoilerSwitch.props.accessibilityState.checked).toBe(true)
  fireEvent.changeText(input, 'Comentario de prueba')

  // Simula fallo de envío: conserva borrador y marca de spoiler.
  mockMutate.mockImplementationOnce((_payload, callbacks) => {
    callbacks?.onSettled?.()
  })
  fireEvent.press(sendButton)
  expect(mockMutate).toHaveBeenCalledWith(
    { body: 'Comentario de prueba', containsSpoilers: true },
    expect.any(Object)
  )
  expect(input.props.value).toBe('Comentario de prueba')
  expect(spoilerSwitch.props.accessibilityState.checked).toBe(true)

  // Simula envío exitoso: limpia borrador y restablece spoiler.
  mockMutate.mockImplementationOnce((_payload, callbacks) => {
    callbacks?.onSuccess?.()
    callbacks?.onSettled?.()
  })
  fireEvent.press(sendButton)
  expect(input.props.value).toBe('')
  expect(spoilerSwitch.props.accessibilityState.checked).toBe(false)
})
