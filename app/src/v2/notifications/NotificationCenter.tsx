import { useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { cn, now } from '@/lib/utils'
import '@/v2/i18n'
import { useIsPhone } from '@/v2/useIsPhone'
import { Button } from '@/v2/ui/Button'
import { Dialog } from '@/v2/ui/Dialog'
import { Icon } from '@/v2/ui/Icon'
import { IconButton } from '@/v2/ui/IconButton'
import { markNotificationsRead, removeNotification, useNotificationStore } from './store'

/** "há 2 min", "há 3 h". */
function timeAgo(at: string, reference: string, locale: string, justNow: string) {
  const minutes = Math.floor((Date.parse(reference) - Date.parse(at)) / 60_000)
  if (minutes < 1) return justNow
  const format = new Intl.RelativeTimeFormat(locale, { style: 'short' })
  return minutes < 60
    ? format.format(-minutes, 'minute')
    : format.format(-Math.floor(minutes / 60), 'hour')
}

export interface NotificationCenterProps {
  /** Onde o popover abre em relação ao sino, no computador. */
  placement?: 'up' | 'down'
}

/** O sino com contador e a lista (design/v2/DESIGN.md §8.8): popover no computador, painel no celular. */
export function NotificationCenter({ placement = 'up' }: NotificationCenterProps) {
  const { t } = useTranslation('v2')
  const phone = useIsPhone()
  const items = useNotificationStore((state) => state.items)
  const [openedAt, setOpenedAt] = useState<string | null>(null)
  const containerRef = useRef<HTMLDivElement>(null)
  const popoverRef = useRef<HTMLDivElement>(null)
  const open = openedAt !== null
  const unread = items.filter((item) => !item.read).length
  const title = t('notifications.title')

  function close() {
    // Marca como lidas só ao fechar: enquanto aberta, a lista mostra o que é novo.
    markNotificationsRead()
    setOpenedAt(null)
  }

  function returnFocus() {
    containerRef.current?.querySelector('button')?.focus()
  }

  useEffect(() => {
    if (!open || phone) return
    popoverRef.current?.focus()
    function handlePointerDown(event: Event) {
      if (!containerRef.current?.contains(event.target as Node)) close()
    }
    document.addEventListener('pointerdown', handlePointerDown)
    return () => document.removeEventListener('pointerdown', handlePointerDown)
  }, [open, phone])

  const list = (
    <>
      {items.length === 0 ? (
        <p className="p-4 text-body-sm text-on-surface-variant">{t('notifications.empty')}</p>
      ) : (
        <ul className="divide-y divide-outline-variant">
          {items.map((item) => (
            <li key={item.id} className={cn('flex gap-2 p-4', !item.read && 'bg-inset')}>
              <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-fill">
                <Icon name={item.icon} />
              </span>
              <div className="flex min-w-0 flex-1 flex-col items-start gap-1">
                <p className="text-body-sm">
                  {!item.read && (
                    <span className="mr-1 inline-block size-2 rounded-full bg-accent">
                      <span className="sr-only">{t('notifications.unread')}</span>
                    </span>
                  )}
                  {t(item.messageKey, { count: item.count })}
                </p>
                <span className="text-body-sm text-on-surface-variant">
                  {openedAt && timeAgo(item.at, openedAt, t('locale'), t('notifications.justNow'))}
                </span>
                {item.action && (
                  <Button variant="text" onClick={item.action.run}>
                    {t(item.action.labelKey)}
                  </Button>
                )}
              </div>
              <IconButton
                icon="close"
                label={t('notifications.dismiss')}
                size="sm"
                ghost
                onClick={() => removeNotification(item.id)}
              />
            </li>
          ))}
        </ul>
      )}
      <p className="border-t border-outline-variant p-4 text-body-sm text-on-surface-variant">
        {t('notifications.sessionOnly')}
      </p>
    </>
  )

  return (
    <div
      ref={containerRef}
      className="relative inline-flex"
      onKeyDown={(event) => {
        if (event.key !== 'Escape' || !open || phone) return
        close()
        returnFocus()
      }}
    >
      <IconButton
        icon="notifications"
        label={unread ? t('notifications.bellUnread', { count: unread }) : title}
        aria-expanded={open}
        aria-haspopup="dialog"
        onClick={() => (open ? close() : setOpenedAt(now()))}
      />
      {unread > 0 && (
        <span
          aria-hidden="true"
          className="pointer-events-none absolute -top-1 -right-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-secondary px-1 text-label-sm text-on-secondary"
        >
          {unread > 9 ? '9+' : unread}
        </span>
      )}
      {phone ? (
        <Dialog open={open} onClose={close} title={title} bodyClassName="p-0">
          {list}
        </Dialog>
      ) : (
        open && (
          <div
            ref={popoverRef}
            role="dialog"
            aria-label={title}
            tabIndex={-1}
            className={cn(
              'v2-surface-enter absolute right-0 z-30 flex max-h-[70dvh] w-[360px] flex-col overflow-y-auto rounded-xl border border-outline-variant bg-card text-left text-on-surface shadow-lg outline-none',
              placement === 'up' ? 'bottom-full mb-2' : 'top-full mt-2'
            )}
          >
            <h2 className="border-b border-outline-variant px-4 py-2 text-headline-md">{title}</h2>
            {list}
          </div>
        )
      )}
    </div>
  )
}
