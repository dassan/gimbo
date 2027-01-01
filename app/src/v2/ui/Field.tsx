import { useId, type InputHTMLAttributes, type ReactNode, type Ref } from 'react'
import { useTranslation } from 'react-i18next'
import { cn } from '@/lib/utils'
import '@/v2/i18n'
import { FieldContext, useFieldControl } from './fieldContext'
import { Icon } from './Icon'
import type { IconName } from './iconNames'

export interface FieldProps {
  label: string
  /** Marca-se o opcional, não o obrigatório. */
  optional?: boolean
  hint?: ReactNode
  error?: string
  /** Campo compacto dos painéis laterais; não use em modal. */
  compact?: boolean
  children: ReactNode
}

export function Field({ label, optional, hint, error, compact, children }: FieldProps) {
  const { t } = useTranslation('v2')
  const id = useId()
  const describedBy = error ? `${id}-error` : hint ? `${id}-hint` : undefined

  return (
    <div className="flex min-w-0 flex-col gap-1">
      <label htmlFor={id} className={compact ? 'text-label-sm' : 'text-label-lg'}>
        {label}
        {optional && (
          <span className="text-body-sm text-on-surface-variant"> {t('field.optional')}</span>
        )}
      </label>
      <FieldContext
        value={{ id, 'aria-describedby': describedBy, 'aria-invalid': error ? true : undefined }}
      >
        {children}
      </FieldContext>
      {error ? (
        <span id={describedBy} className="flex items-center gap-1 text-body-sm text-error">
          <Icon name="error" size={15} />
          {error}
        </span>
      ) : (
        hint && (
          <span id={describedBy} className="text-body-sm text-on-surface-variant">
            {hint}
          </span>
        )
      )}
    </div>
  )
}

const BOX =
  'flex items-center gap-2 border border-outline-variant bg-field focus-within:border-primary focus-within:ring-1 focus-within:ring-primary has-[[aria-invalid]]:border-error has-[:disabled]:bg-inset has-[:disabled]:opacity-60'
const CONTROL =
  'w-full min-w-0 bg-transparent text-on-surface outline-none placeholder:text-on-surface-variant disabled:cursor-not-allowed'

export interface InputProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'prefix'> {
  /** Texto fixo antes do valor, como o símbolo da moeda. */
  prefix?: string
  icon?: IconName
  compact?: boolean
  ref?: Ref<HTMLInputElement>
}

export function Input({ prefix, icon, compact, className, ...props }: InputProps) {
  const field = useFieldControl()
  return (
    <div
      className={cn(
        BOX,
        compact ? 'rounded-sm px-2 py-1' : 'min-h-11 rounded-lg px-4 lg:min-h-10 lg:rounded-md'
      )}
    >
      {icon && <Icon name={icon} size={15} className="text-on-surface-variant" />}
      {prefix && <span className="text-body-md text-on-surface-variant">{prefix}</span>}
      <input
        {...field}
        {...props}
        className={cn(CONTROL, compact ? 'text-body-sm' : 'text-body-md', className)}
      />
    </div>
  )
}

export interface TextareaProps extends InputHTMLAttributes<HTMLTextAreaElement> {
  rows?: number
  ref?: Ref<HTMLTextAreaElement>
}

export function Textarea({ className, rows = 3, ...props }: TextareaProps) {
  const field = useFieldControl()
  return (
    <div className={cn(BOX, 'rounded-lg px-4 py-2 lg:rounded-md')}>
      <textarea
        {...field}
        {...props}
        rows={rows}
        className={cn(CONTROL, 'resize-y text-body-md', className)}
      />
    </div>
  )
}
