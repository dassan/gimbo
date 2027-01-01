import { create } from 'zustand'
import { now } from '@/lib/utils'
import type { IconName } from '@/v2/ui/iconNames'

export interface Notification {
  /** Um evento repetido atualiza o item em vez de criar outro. */
  id: string
  icon: IconName
  /** Chave do namespace `v2`, para acompanhar a troca de idioma. */
  messageKey: string
  count?: number
  action?: { labelKey: string; run: () => void }
  at: string
  read: boolean
}

/** Eventos do sistema. Valem só para a sessão: não há tabela (plan/v2/V2.md, 2026-12-29). */
export const useNotificationStore = create<{ items: Notification[] }>(() => ({ items: [] }))

export function notify(notification: Omit<Notification, 'at' | 'read'>): void {
  useNotificationStore.setState(({ items }) => ({
    items: [
      { ...notification, at: now(), read: false },
      ...items.filter((item) => item.id !== notification.id),
    ],
  }))
}

export function removeNotification(id: string): void {
  useNotificationStore.setState(({ items }) => ({
    items: items.filter((item) => item.id !== id),
  }))
}

export function markNotificationsRead(): void {
  useNotificationStore.setState(({ items }) => ({
    items: items.map((item) => ({ ...item, read: true })),
  }))
}
