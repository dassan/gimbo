import { createContext, useContext } from 'react'

export interface FieldControl {
  id?: string
  'aria-describedby'?: string
  'aria-invalid'?: true
}

export const FieldContext = createContext<FieldControl>({})

/** Liga um controle ao rótulo, à ajuda e ao erro do `<Field>` em volta. */
export const useFieldControl = () => useContext(FieldContext)
