import { Text, View } from 'react-native'
import Animated, {
  Easing,
  FadeInDown,
  useReducedMotion
} from 'react-native-reanimated'
import { useColors } from '~/theme/colors'

const BOOKS = [
  {
    title: 'Una habitación propia',
    author: 'Virginia Woolf',
    tilt: '-5deg',
    cloth: '#37251F',
    ink: '#FFF1DF'
  },
  {
    title: 'El jardín secreto',
    author: 'Frances H. Burnett',
    tilt: '4.5deg',
    cloth: '#D5DDCB',
    ink: '#25362C'
  }
] as const

const settle = FadeInDown.withInitialValues({
  opacity: 0,
  transform: [{ translateY: 10 }]
})
  .duration(280)
  .easing(Easing.bezier(0.23, 1, 0.32, 1))

// Muestra dos cubiertas tipográficas con espacio suficiente para leer ambos títulos.
export function BookFan({ compact = false }: { compact?: boolean }) {
  const c = useColors()
  const reducedMotion = useReducedMotion()
  const width = compact ? 116 : 132
  const height = width * 1.5

  return (
    <Animated.View
      entering={reducedMotion ? undefined : settle}
      className="self-center flex-row items-start justify-center gap-4.5 px-2.5 py-3"
      aria-hidden={true}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      {BOOKS.map((book, index) => (
        <View
          key={book.title}
          className="rounded-cover border pb-3.5 pl-5 pr-3.5 pt-4"
          style={{
            width,
            height,
            zIndex: 2 - index,
            marginTop: index * 12,
            borderColor: index === 0 ? book.cloth : c.borderSubtle,
            backgroundColor: book.cloth,
            transform: [{ rotate: book.tilt }],
            boxShadow: '1px 5px 12px rgba(18, 12, 8, 0.23)'
          }}
        >
          <View
            className="absolute bottom-0 top-0 w-px"
            style={{
              left: 9,
              backgroundColor: index === 0 ? '#665049' : '#A4AF9D'
            }}
          />
          <Text
            allowFontScaling={false}
            className="font-auth-body text-[10px] leading-[14px]"
            style={{ color: book.ink }}
          >
            {book.author}
          </Text>
          <View className="flex-1" />
          <View
            className="mb-2 w-5"
            style={{ height: 1.5, backgroundColor: c.accent }}
          />
          <Text
            allowFontScaling={false}
            className="font-auth-display text-[17px] leading-5"
            style={{ color: book.ink }}
          >
            {book.title}
          </Text>
        </View>
      ))}
    </Animated.View>
  )
}
