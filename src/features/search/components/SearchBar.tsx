import { Search, X } from 'lucide-react-native'
import { useRef, useState } from 'react'
import { Keyboard, TextInput, View } from 'react-native'
import { cn } from '~/lib/utils'
import { useColors } from '~/theme/colors'
import { SearchIconButton } from './SearchControls'

// Comparte el campo de búsqueda y conserva el foco tras borrar la consulta.
export function SearchBar({
  value,
  onChangeText,
  onFocusChange,
  placeholder,
  clearLabel,
  maxLength
}: {
  value: string
  onChangeText: (text: string) => void
  onFocusChange?: (focused: boolean) => void
  placeholder: string
  clearLabel: string
  maxLength?: number
}) {
  const c = useColors()
  const input = useRef<TextInput>(null)
  const [focused, setFocused] = useState(false)

  // Sincroniza el anillo del campo con las sugerencias de la pantalla.
  function changeFocus(next: boolean) {
    setFocused(next)
    onFocusChange?.(next)
  }

  // Vacía el campo sin cerrar el teclado.
  function clear() {
    onChangeText('')
    input.current?.focus()
  }

  return (
    <View
      className={cn(
        'min-h-[46px] flex-row items-center gap-3 rounded-[12px] border border-control-border bg-surface pl-3',
        focused && 'border-accent'
      )}
      style={focused ? { boxShadow: `0 0 0 2px ${c.accent}` } : undefined}
    >
      <Search size={19} color={focused ? c.accent : c.t2} aria-hidden />
      <TextInput
        ref={input}
        value={value}
        onChangeText={onChangeText}
        onFocus={() => changeFocus(true)}
        onBlur={() => changeFocus(false)}
        maxLength={maxLength}
        placeholder={placeholder}
        accessibilityLabel={placeholder}
        placeholderTextColor={c.t2}
        selectionColor={c.accent}
        className="min-h-11 min-w-0 flex-1 py-2 pr-2 font-body text-base text-text web:outline-none"
        autoCapitalize="none"
        autoCorrect={false}
        returnKeyType="search"
        onSubmitEditing={Keyboard.dismiss}
      />
      {value.length > 0 && (
        <SearchIconButton label={clearLabel} onPress={clear}>
          <X size={18} color={c.t2} aria-hidden />
        </SearchIconButton>
      )}
    </View>
  )
}
