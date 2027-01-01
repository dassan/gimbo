/** Encerra as boas-vindas da primeira execução; usado pelas duas interfaces. */
export function dismissWelcome(dontShowAgain: boolean): void {
  if (dontShowAgain) localStorage.setItem('gimbo_welcome_dismissed', 'true')
  localStorage.removeItem('gimbo_welcome_pending')
}
