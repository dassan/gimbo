/**
 * Textos da v2, no namespace `v2` e fora dos arquivos da v1: `useTranslation('v2')`. Cada tela
 * nova traz o próprio par de arquivos e o registra aqui.
 */
import i18n from '@/lib/i18n'
import ptBR from './pt-BR.json'
import enUS from './en-US.json'

i18n.addResourceBundle('pt-BR', 'v2', ptBR, true, true)
i18n.addResourceBundle('en-US', 'v2', enUS, true, true)
