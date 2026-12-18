import { Link, type Href } from 'expo-router'
import { Pressable, Text } from 'react-native'

// Presenta los enlaces secundarios con contexto y el mismo objetivo táctil.
export function AuthLink({
  href,
  children,
  prefix,
  replace,
  align = 'center'
}: {
  href: Href
  children: string
  prefix?: string
  replace?: boolean
  align?: 'center' | 'end'
}) {
  return (
    <Link href={href} replace={replace} asChild>
      <Pressable
        accessibilityRole="link"
        className={`min-h-11 justify-center rounded-sm focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent ${align === 'end' ? 'self-end' : 'items-center'}`}
      >
        <Text className="text-center font-auth-body text-auth-label text-t2">
          {prefix && `${prefix} `}
          <Text className="font-auth-body-sb text-accent-text">{children}</Text>
        </Text>
      </Pressable>
    </Link>
  )
}
