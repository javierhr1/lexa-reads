import { Text } from 'react-native'

type Props = { size?: number }

// Dibuja la marca editorial con el tamaño asignado por su contenedor.
export function Wordmark({ size = 22 }: Props) {
  return (
    <Text
      className="font-display-sb text-text tracking-tight"
      style={{ fontSize: size, lineHeight: size * 1.2 }}
    >
      lexa
    </Text>
  )
}
