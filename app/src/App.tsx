import { lazy, Suspense, useEffect, useLayoutEffect, useState } from 'react'
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import i18n from '@/lib/i18n'
import { useWorkspaceStore } from '@/store/useWorkspaceStore'
import { useDataStore } from '@/store/useDataStore'
import { storage } from '@/services/storage'
import { isDemoMode, loadDemoData } from '@/lib/demo'
import { clearBackupDirHandle } from '@/lib/backupDir'
import { startSyncPolling } from '@/lib/cloudSync/syncScheduler'
import { claimVault } from '@/lib/vaultOwnership'
import { getDeviceId } from '@/lib/cloudSync/deviceId'
import { markAppVisible, markBootInstant, measureBoot, measureBootSync } from '@/lib/bootMetrics'
import AppLayout from '@/components/AppLayout'
import { ErrorBoundary } from '@/components/ErrorBoundary'
import UpdateToast from '@/components/UpdateToast'
import BootSkeleton from '@/components/BootSkeleton'
import VaultBusyScreen from '@/components/VaultBusyScreen'
import Landing from '@/pages/Landing'
import Onboarding from '@/pages/Onboarding'
import Dashboard from '@/pages/Dashboard'
import Transactions from '@/pages/Transactions'
import Budgets from '@/pages/Budgets'
import BudgetDetail from '@/pages/Budgets/BudgetDetail'
import Analytics from '@/pages/Analytics'
import Settings from '@/pages/Settings'
import RecipeSettings from '@/pages/Settings/RecipeSettings'
import CreditCardPage from '@/pages/CreditCard'
import About from '@/pages/About'
import NetWorth from '@/pages/NetWorth'
import Health from '@/pages/Health'
import Simulacoes from '@/pages/Simulacoes'
import WhyBrowserStorage from '@/pages/Docs/WhyBrowserStorage'
import BackupLocal from '@/pages/Docs/BackupLocal'
import CloudSync from '@/pages/Docs/CloudSync'
import PrivacyPolicy from '@/pages/Legal/PrivacyPolicy'
import TermsOfService from '@/pages/Legal/TermsOfService'
import NameOrigin from '@/pages/Legal/NameOrigin'
import WhyLocalStorage from '@/pages/Legal/WhyLocalStorage'
import MobileInstall from '@/pages/Legal/MobileInstall'

// V2-02: a interface v2 vira um chunk próprio — quem usa só a v1 não baixa este código.
const V2App = lazy(() => import('@/v2/V2App'))

export default function App() {
  const initWorkspace = useWorkspaceStore((s) => s.init)
  const theme = useWorkspaceStore((s) => s.workspace.theme)
  const loadData = useDataStore((s) => s.loadData)
  const refreshRecurrenceHorizons = useDataStore((s) => s.refreshRecurrenceHorizons)
  const ensureQuadrantesBatch = useDataStore((s) => s.ensureQuadrantesBatch)
  const data = useDataStore((s) => s.data)
  const [hydrated, setHydrated] = useState(false)
  const [initError, setInitError] = useState<string | null>(null)
  // HY-21: o cofre é de aba única desde que o banco passou a ser aberto com bloqueio exclusivo.
  const [vaultBusy, setVaultBusy] = useState<'blocked' | 'revoked' | null>(null)

  useEffect(() => {
    const root = document.documentElement

    if (theme === 'dark') {
      root.classList.add('dark')
      return
    }

    if (theme === 'light') {
      root.classList.remove('dark')
      return
    }

    const mq = window.matchMedia('(prefers-color-scheme: dark)')
    const apply = (matches: boolean) => root.classList.toggle('dark', matches)
    apply(mq.matches)
    mq.addEventListener('change', (e) => apply(e.matches))
    return () => mq.removeEventListener('change', (e) => apply(e.matches))
  }, [theme])

  // M-87: fecha a janela medida do boot — do início da navegação até o primeiro frame com a
  // interface real na tela. `useLayoutEffect` roda depois do commit e antes do paint: é onde
  // `boot.firstRender` fecha o custo de renderizar a tela inicial (não desprezível num cofre
  // grande — o Dashboard deriva tudo das transações), e o par de rAF dentro de markAppVisible()
  // é o que garante que `boot.appVisible` caia depois do paint.
  useLayoutEffect(() => {
    if (!hydrated) return
    markBootInstant('boot.firstRender')
    markAppVisible()
  }, [hydrated])

  useEffect(() => {
    async function init() {
      let blockedOnVault = false
      try {
        initWorkspace()
        void i18n.changeLanguage(useWorkspaceStore.getState().workspace.locale)
        // M-96: warm the OPFS-backed device id cache unconditionally (independent of the vault,
        // of any multi-device mode being on) so it's already resolved by the time the first
        // mutation tags an AuditEntry with it (useDataStore.ts's makeEntry, synchronous — OPFS
        // access isn't). Fire and forget: never awaited, never blocks boot.
        void getDeviceId()

        if (isDemoMode()) {
          loadData(await loadDemoData())
          refreshRecurrenceHorizons()
          ensureQuadrantesBatch()
          return
        }

        if (import.meta.env.DEV) {
          const params = new URLSearchParams(window.location.search)
          if (params.has('devSeed')) {
            // Mesmo dataset sintético do Demo Mode (`assets/demo-data.json`) — antes vinha de
            // `public/dev/seed.json`, cópia que envelhecia sozinha e ia parar no build de produção.
            const data = await loadDemoData()
            await storage.replaceAll(data)
            window.history.replaceState(null, '', window.location.pathname)
            loadData(data)
            setHydrated(true)
            return
          }
          if (params.has('devReset')) {
            await storage.clearAll()
            await clearBackupDirHandle()
            localStorage.clear()
            window.history.replaceState(null, '', window.location.pathname)
            setHydrated(true)
            return
          }
        }

        // HY-21: antes de tocar o storage. O banco é aberto com `locking_mode=EXCLUSIVE`, e uma
        // segunda aba não falharia com erro — ficaria pendurada num lock para sempre. Perguntar
        // primeiro converte essa trava silenciosa numa escolha do usuário.
        const claim = await claimVault(async () => {
          // Outra aba pediu a posse: solta o banco antes de o lock ser liberado, senão o arquivo
          // continuaria preso e a outra aba assumiria só no nome.
          await storage.close()
          useDataStore.getState().clearData()
          setVaultBusy('revoked')
        })
        if (claim === 'busy') {
          // `return` levaria ao `finally`, que carimbaria `boot.dataReady` — um boot que nunca
          // leu o cofre não deve aparecer na linha do tempo do `M-87` como se tivesse lido.
          setVaultBusy('blocked')
          blockedOnVault = true
          return
        }

        // M-87: as duas fases que dominam o boot de um cofre grande, medidas separadamente —
        // `boot.storageReady` é a partida do motor (worker + wasm + OPFS + migrations + hashes),
        // que independe do tamanho do cofre; `boot.loadDataFile` é a leitura do cofre, que
        // depende. Sem essa separação, um boot lento não diz qual dos dois piorou. A chamada a
        // `ready()` não acrescenta espera: a fila do worker encadeia a partir do `init()`, então
        // `loadDataFile()` esperaria pelo mesmo tempo de qualquer forma.
        await measureBoot('boot.storageReady', () => storage.ready())
        const saved = await measureBoot('boot.loadDataFile', () => storage.loadDataFile())
        if (saved) {
          measureBootSync('boot.hydrateStore', () => loadData(saved))
          // Manutenção de dados que roda em todo boot, antes da primeira renderização — as duas
          // podem clonar o `DataFile` inteiro (`structuredClone`), custo que cresce com o cofre.
          measureBootSync('boot.derive', () => {
            refreshRecurrenceHorizons()
            ensureQuadrantesBatch()
          })
          // CS-15: never blocks the boot — the app hydrates from local OPFS first, sync runs
          // after in the background (no-op when multi-device mode is off).
          void useDataStore.getState().runPeerSync({ announceNewTransactions: true })
          // Usability follow-up: keep polling for peer changes while the app stays open —
          // otherwise two machines with long-lived sessions would only ever sync once, at boot.
          startSyncPolling()
        }
      } catch (err) {
        setInitError(err instanceof Error ? err.message : 'Erro ao carregar dados locais')
      } finally {
        if (!blockedOnVault) {
          // M-87: instante em que os dados ficaram prontos e o React foi liberado para renderizar.
          // Lido junto de `boot.firstRender`/`boot.appVisible`, separa "carregar" de "desenhar".
          markBootInstant('boot.dataReady')
        }
        setHydrated(true)
      }
    }
    void init()
    // Sem limpeza que solte a posse: ela é do processo, não deste componente. `vaultOwnership`
    // libera no `pagehide`, que é o evento que de fato marca a saída — desmontar o `App` sob o
    // double-invoke do `<StrictMode>` não significa que a aba está indo embora.
  }, [initWorkspace, loadData, refreshRecurrenceHorizons, ensureQuadrantesBatch])

  // M-90: enquanto o cofre é lido, a tela mostra a silhueta do app em vez de nada. Não acelera o
  // boot — encurta o tempo até a primeira coisa aparecer, de ~2,8s para ~150ms num cofre real.
  // Antes do esqueleto: sem o cofre não há o que carregar, e mostrar silhueta de carregamento
  // enquanto se espera uma decisão do usuário seria mentir sobre o estado.
  if (vaultBusy) return <VaultBusyScreen reason={vaultBusy} />

  if (!hydrated)
    return (
      <>
        <UpdateToast />
        <BootSkeleton />
      </>
    )

  if (initError) {
    return (
      <>
        <UpdateToast />
        <BootFailure message={initError} />
      </>
    )
  }

  const isLoaded = data !== null

  return (
    <>
      <UpdateToast />
      <ErrorBoundary fallback="full-page">
        <BrowserRouter>
          <Routes>
            <Route
              path="/"
              element={isLoaded ? <Navigate to="/dashboard" replace /> : <Landing />}
            />
            <Route path="/onboarding" element={<Onboarding />} />
            <Route path="/privacy" element={<PrivacyPolicy />} />
            <Route path="/terms" element={<TermsOfService />} />
            <Route path="/origin" element={<NameOrigin />} />
            <Route path="/why-local-storage" element={<WhyLocalStorage />} />
            <Route path="/mobile-install" element={<MobileInstall />} />

            {/* V2-02: interface v2 em paralelo à v1, mesmo cofre. Sem cofre carregado, /v2 cai
                no `*` abaixo e vai para o onboarding, como qualquer rota do app. */}
            {isLoaded && (
              <Route
                path="/v2/*"
                element={
                  <Suspense fallback={null}>
                    <V2App />
                  </Suspense>
                }
              />
            )}

            {isLoaded ? (
              <Route element={<AppLayout />}>
                <Route path="/dashboard" element={<Dashboard />} />
                <Route path="/transactions" element={<Transactions />} />
                <Route path="/budgets" element={<Budgets />} />
                <Route path="/budgets/:budgetId" element={<BudgetDetail />} />
                <Route path="/analytics" element={<Analytics />} />
                <Route path="/settings" element={<Settings />} />
                <Route path="/settings/:section" element={<Settings />} />
                <Route path="/settings/recipes/:slug" element={<RecipeSettings />} />
                <Route path="/net-worth" element={<NetWorth />} />
                <Route path="/health" element={<Health />} />
                <Route path="/simulacoes" element={<Simulacoes />} />
                <Route path="/credit-card/:accountId" element={<CreditCardPage />} />
                <Route path="/gimbo" element={<About />} />
                <Route path="/docs/why-browser-storage" element={<WhyBrowserStorage />} />
                <Route path="/docs/backup-local" element={<BackupLocal />} />
                <Route path="/docs/cloud-sync" element={<CloudSync />} />
                <Route path="*" element={<Navigate to="/dashboard" replace />} />
              </Route>
            ) : (
              <Route path="*" element={<Navigate to="/onboarding" replace />} />
            )}
          </Routes>
        </BrowserRouter>
      </ErrorBoundary>
    </>
  )
}

/**
 * SEC-06 — tela de falha de boot, com resgate dos dados.
 *
 * Um cofre que não abre (schema de versão futura, migration que não aplicou, arquivo corrompido)
 * antes deixava os dados trancados no OPFS sem nenhuma superfície para tirá-los de lá — o usuário
 * via só uma mensagem de erro. O botão abaixo baixa os bytes crus do `gimbo.db` **antes** de
 * qualquer tentativa de reparo, que é a ordem que importa: reparar primeiro pode destruir a única
 * cópia existente.
 *
 * Usa `storage.exportRawBlob()`, que no worker é despachado fora da fila e não depende do `init()`
 * ter concluído — a fila encadeia a partir do `initPromise` e ficaria inutilizável aqui.
 *
 * Strings fixas em pt-BR de propósito, seguindo o que esta tela já fazia: a falha pode ocorrer
 * antes de o i18n inicializar, e um resgate que renderiza chaves cruas não ajuda ninguém.
 */
function BootFailure({ message }: { message: string }) {
  const [state, setState] = useState<'idle' | 'working' | 'done' | 'error'>('idle')

  async function handleRescue() {
    setState('working')
    try {
      const blob = await storage.exportRawBlob()
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `gimbo-resgate-${new Date().toISOString().slice(0, 10)}.db`
      document.body.appendChild(a)
      a.click()
      a.remove()
      URL.revokeObjectURL(url)
      setState('done')
    } catch {
      setState('error')
    }
  }

  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-surface p-8 text-center">
      <p className="text-sm font-semibold text-on-surface">Não foi possível carregar seus dados</p>
      <p className="max-w-xs text-xs text-on-surface/50">{message}</p>
      <p className="max-w-sm text-xs text-on-surface/70">
        Seus dados continuam guardados neste navegador. Baixe uma cópia de segurança antes de tentar
        qualquer reparo — ela pode ser importada de volta depois.
      </p>
      <button
        onClick={() => void handleRescue()}
        disabled={state === 'working'}
        className="rounded-xl bg-primary px-4 py-2 text-sm font-semibold text-white hover:brightness-110 active:scale-[0.97] disabled:opacity-60"
      >
        {state === 'working' ? 'Preparando…' : 'Baixar cópia de segurança'}
      </button>
      {state === 'done' && (
        <p className="text-xs text-on-surface/50">
          Cópia baixada. Guarde o arquivo antes de qualquer outra ação.
        </p>
      )}
      {state === 'error' && (
        <p className="text-xs text-tertiary">
          Não foi possível ler o arquivo do navegador. Se você tiver um backup em pasta ou na nuvem,
          use-o para restaurar.
        </p>
      )}
    </div>
  )
}
