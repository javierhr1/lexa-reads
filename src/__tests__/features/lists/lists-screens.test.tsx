import { fireEvent, render } from '@testing-library/react-native'
import ListDetailScreen from '~/features/lists/screens/list-detail-screen'
import ListEditorScreen from '~/features/lists/screens/list-editor-screen'
import BookListsScreen from '~/features/lists/screens/book-lists-screen'

const mockPush = jest.fn()
const mockReplace = jest.fn()
const mockBack = jest.fn()
const mockHapticTap = jest.fn()
const mockHapticSelection = jest.fn()
const mockToggleLike = jest.fn()
const mockAddMutate = jest.fn()
const mockRemoveMutate = jest.fn()
const mockCreateMutate = jest.fn()
const mockUpdateMutate = jest.fn()
const mockDeleteMutate = jest.fn()

let mockParams: Record<string, string | undefined> = { slug: 'lecturas-otono' }
let mockAuthUserId = 'user-owner'

const sampleBooks = [
  {
    id: 'book-1',
    title: 'Los días de la memoria',
    authors: ['Elena Ríos'],
    cover_url: null
  },
  {
    id: 'book-2',
    title: 'La casa de las palabras',
    authors: ['María Valdés'],
    cover_url: null
  },
  {
    id: 'book-3',
    title: 'Un lugar al que volver',
    authors: ['Andrés Molina'],
    cover_url: null
  }
]

let mockListQuery: {
  data: {
    id: string
    user_id: string
    slug: string
    name: string
    description: string | null
    visibility: 'public' | 'private'
    books_count: number
    likes_count: number
    is_featured: boolean
    accent_color: string
    created_at: string
    liked: boolean
    preview_books: { id: string; cover_url: string | null; title: string }[]
    items: {
      id: string
      position: number
      note: string | null
      added_at: string
      book: (typeof sampleBooks)[number]
    }[]
  } | null
  isPending: boolean
  isFetching: boolean
  isRefetching: boolean
  isError: boolean
  refetch: jest.Mock
}

let mockUserListsQuery: {
  data: {
    id: string
    user_id: string
    slug: string
    name: string
    description: string | null
    visibility: 'public' | 'private'
    books_count: number
    likes_count: number
    is_featured: boolean
    accent_color: string
    created_at: string
    preview_books: { id: string; cover_url: string | null; title: string }[]
  }[]
  isPending: boolean
  isError: boolean
  refetch: jest.Mock
}

let mockMembershipQuery: {
  data: { id: string; list_id: string }[]
  isPending: boolean
  isError: boolean
  refetch: jest.Mock
}

jest.mock('expo-router', () => ({
  useLocalSearchParams: () => mockParams,
  useRouter: () => ({
    push: mockPush,
    replace: mockReplace,
    back: mockBack,
    canGoBack: () => true
  })
}))
jest.mock('@shopify/flash-list', () => ({
  FlashList:
    jest.requireActual<typeof import('react-native')>('react-native').FlatList
}))
jest.mock('@tanstack/react-query', () => ({
  useQuery: () => mockMembershipQuery
}))
jest.mock('react-native-safe-area-context', () => ({
  useSafeAreaInsets: () => ({ top: 0, bottom: 0 })
}))
jest.mock('react-i18next', () => ({
  useTranslation: () => ({ t: (key: string) => key })
}))
jest.mock('~/lib/utils', () => ({
  cn: (...classes: (string | undefined | null | false)[]) =>
    classes.filter(Boolean).join(' ')
}))
jest.mock('~/features/lists/list.queries', () => ({
  bookListsQueryOptions: (uid: string, bookId: string) => ({
    queryKey: ['lists', 'membership', uid, bookId]
  })
}))
jest.mock('~/features/auth/utils/haptics', () => ({
  hapticTap: () => mockHapticTap(),
  hapticSelection: () => mockHapticSelection()
}))
jest.mock('~/stores/auth.store', () => ({
  useAuthStore: (selector: (s: { user: { id: string } }) => unknown) =>
    selector({ user: { id: mockAuthUserId } })
}))
jest.mock('~/features/lists/hooks/useList', () => ({
  useList: () => mockListQuery
}))
jest.mock('~/features/lists/hooks/useUserLists', () => ({
  useUserLists: () => mockUserListsQuery
}))
jest.mock('~/features/lists/hooks/useAddBookToList', () => ({
  useAddBookToList: () => ({
    mutate: mockAddMutate,
    reset: jest.fn(),
    isPending: false,
    isError: false,
    variables: undefined
  })
}))
jest.mock('~/features/lists/hooks/useRemoveBookFromList', () => ({
  useRemoveBookFromList: () => ({
    mutate: mockRemoveMutate,
    reset: jest.fn(),
    isPending: false,
    isError: false,
    variables: undefined
  })
}))
jest.mock('~/features/lists/hooks/useDeleteList', () => ({
  useDeleteList: () => ({
    mutate: mockDeleteMutate,
    reset: jest.fn(),
    isPending: false,
    isError: false
  })
}))
jest.mock('~/features/lists/hooks/useCreateList', () => ({
  useCreateList: () => ({
    mutate: mockCreateMutate,
    isPending: false,
    isError: false
  })
}))
jest.mock('~/features/lists/hooks/useUpdateList', () => ({
  useUpdateList: () => ({
    mutate: mockUpdateMutate,
    isPending: false,
    isError: false
  })
}))
jest.mock('~/features/lists/hooks/useToggleListLike', () => ({
  useToggleListLike: () => ({
    liked: false,
    count: 4,
    isPending: false,
    toggle: mockToggleLike
  })
}))
jest.mock('~/features/book/hooks/useSearchBook', () => ({
  useSearchBooks: () => ({
    data: [],
    isPending: false,
    isError: false,
    refetch: jest.fn()
  })
}))
jest.mock('~/features/book/components/BookReadingSheet', () => ({
  BookReadingSheet: () => null
}))

beforeEach(() => {
  jest.clearAllMocks()
  mockAuthUserId = 'user-owner'
  mockParams = { slug: 'lecturas-otono' }
  mockListQuery = {
    data: {
      id: 'list-1',
      user_id: 'user-owner',
      slug: 'lecturas-otono',
      name: 'Lecturas de otoño',
      description: 'Libros tranquilos para tardes lluviosas.',
      visibility: 'public',
      books_count: 2,
      likes_count: 4,
      is_featured: false,
      accent_color: '#9b4a00',
      created_at: '2026-10-20T10:00:00Z',
      liked: false,
      preview_books: sampleBooks.slice(0, 2),
      items: sampleBooks.slice(0, 2).map((book, index) => ({
        id: `rel-${index}`,
        position: index,
        note: null,
        added_at: '2026-10-20T10:00:00Z',
        book
      }))
    },
    isPending: false,
    isFetching: false,
    isRefetching: false,
    isError: false,
    refetch: jest.fn()
  }
  mockUserListsQuery = {
    data: [
      {
        id: 'list-1',
        user_id: 'user-owner',
        slug: 'lecturas-otono',
        name: 'Lecturas de otoño',
        description: null,
        visibility: 'private',
        books_count: 2,
        likes_count: 0,
        is_featured: false,
        accent_color: '#9b4a00',
        created_at: '2026-10-20T10:00:00Z',
        preview_books: sampleBooks.slice(0, 1)
      },
      {
        id: 'list-2',
        user_id: 'user-owner',
        slug: 'pendientes-ano',
        name: 'Pendientes del año',
        description: null,
        visibility: 'public',
        books_count: 0,
        likes_count: 0,
        is_featured: false,
        accent_color: '#9b4a00',
        created_at: '2026-10-21T10:00:00Z',
        preview_books: []
      }
    ],
    isPending: false,
    isError: false,
    refetch: jest.fn()
  }
  mockMembershipQuery = {
    data: [{ id: 'rel-0', list_id: 'list-1' }],
    isPending: false,
    isError: false,
    refetch: jest.fn()
  }
})

it('renderiza índice numerado y acciones editoriales en el detalle de lista', () => {
  const view = render(<ListDetailScreen />)

  expect(view.getByText('Lecturas de otoño')).toBeOnTheScreen()
  expect(view.getByText('01')).toBeOnTheScreen()
  expect(view.getByText('02')).toBeOnTheScreen()
  expect(
    view.getByRole('button', { name: 'lists.editTitle' })
  ).toBeOnTheScreen()
  expect(
    view.getByRole('button', { name: 'lists.deleteList' })
  ).toBeOnTheScreen()

  fireEvent.press(view.getByRole('button', { name: 'lists.editTitle' }))
  expect(mockHapticTap).toHaveBeenCalled()
  expect(mockPush).toHaveBeenCalledWith({
    pathname: '/list/edit/[slug]',
    params: { slug: 'lecturas-otono' }
  })
})

it('muestra like optimista con háptica al lector visitante', () => {
  mockAuthUserId = 'another-reader'
  const view = render(<ListDetailScreen />)

  const likeBtn = view.getByRole('button', { name: 'lists.like' })
  fireEvent.press(likeBtn)
  expect(mockHapticTap).toHaveBeenCalled()
  expect(mockToggleLike).toHaveBeenCalled()
})

it('permite cambiar visibilidad y crear una lista desde el editor', () => {
  mockParams = {}
  mockListQuery.data = null
  const view = render(<ListEditorScreen />)

  const nameInput = view.getByLabelText('lists.name')
  fireEvent.changeText(nameInput, 'Antología breve')
  expect(view.getByText('15/60')).toBeOnTheScreen()

  const publicRadio = view.getByRole('radio', { name: 'lists.public' })
  fireEvent.press(publicRadio)
  expect(mockHapticSelection).toHaveBeenCalled()
  expect(publicRadio.props.accessibilityState.checked).toBe(true)

  fireEvent.press(view.getByRole('button', { name: 'lists.createList' }))
  expect(mockCreateMutate).toHaveBeenCalledWith(
    expect.objectContaining({
      name: 'Antología breve',
      visibility: 'public'
    }),
    expect.any(Object)
  )
})

it('alterna la pertenencia con checkboxes accesibles y conserva el libro al crear lista', () => {
  mockParams = { bookId: 'book-1', bookTitle: 'Los días de la memoria' }
  const view = render(<BookListsScreen />)

  const checkedList = view.getByRole('checkbox', { name: 'Lecturas de otoño' })
  const uncheckedList = view.getByRole('checkbox', {
    name: 'Pendientes del año'
  })
  expect(checkedList.props.accessibilityState.checked).toBe(true)
  expect(uncheckedList.props.accessibilityState.checked).toBe(false)

  fireEvent.press(uncheckedList)
  expect(mockHapticSelection).toHaveBeenCalled()
  expect(mockAddMutate).toHaveBeenCalledWith({
    listId: 'list-2',
    bookId: 'book-1'
  })

  fireEvent.press(view.getByRole('button', { name: 'lists.newTitle' }))
  expect(mockPush).toHaveBeenCalledWith({
    pathname: '/list/new',
    params: { bookId: 'book-1', bookTitle: 'Los días de la memoria' }
  })
})
