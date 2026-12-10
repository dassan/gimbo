import { useState, useMemo, useEffect, useRef } from 'react'
import { useTranslation } from 'react-i18next'
import { useNavigate, useParams, Link } from 'react-router-dom'
import BugReportDialog from '@/components/BugReportDialog'
import GithubIcon from '@/components/GithubIcon'
import {
  Landmark,
  Tag as TagIcon,
  FolderTree,
  Lock,
  Sliders,
  Plus,
  Upload,
  Download,
  History,
  PlusCircle,
  Pencil,
  Trash2,
  AlertTriangle,
  X,
  PiggyBank,
  CreditCard,
  Bitcoin,
  ArrowLeftRight,
  Briefcase,
  TrendingUp,
  MoreHorizontal,
  HardDrive,
  FolderOpen,
  Cloud,
  Laptop,
  ExternalLink,
  RefreshCw,
  ChevronDown,
  ChevronRight,
  ChevronLeft,
  RotateCcw,
  Banknote,
  Umbrella,
  Settings as SettingsIcon,
} from 'lucide-react'
import {
  loadBackupDirHandle,
  saveBackupDirHandle,
  clearBackupDirHandle,
  readBackupFromDir,
  ensureBackupDirPermission,
  writeBackupToDir,
} from '@/lib/backupDir'
import { getDeviceId } from '@/lib/cloudSync/deviceId'
import { createFolderProvider } from '@/lib/cloudSync/folderProvider'
import {
  isMultiDeviceEnabled,
  setMultiDeviceEnabled,
  getSyncPollIntervalMinutes,
  setSyncPollIntervalMinutes,
  SYNC_POLL_INTERVAL_OPTIONS_MINUTES,
  type SyncPollIntervalMinutes,
} from '@/lib/cloudSync/multiDeviceMode'
import { rescheduleSyncPolling } from '@/lib/cloudSync/syncScheduler'
import {
  initiateGoogleAuth,
  handleGoogleCallback,
  revokeGoogleAuth,
  isGoogleConnected,
  isGoogleSyncConfigured,
  getGoogleAccountEmail,
} from '@/lib/cloudSync/googleAuth'
import { clearGoogleDriveCache } from '@/lib/cloudSync/googleDrive'
import { clearDriveTreeSyncState } from '@/lib/cloudSync/driveTreeSyncService'
import { useDataStore } from '@/store/useDataStore'
import { useWorkspaceStore } from '@/store/useWorkspaceStore'
import {
  formatCurrency,
  cn,
  uuid,
  now,
  getOpenCreditBalance,
  computeAccountBalances,
  RESERVE_ELIGIBLE_TYPES,
} from '@/lib/utils'
import { AUDIT_RETENTION_DEFAULT } from '@/lib/storage/schema'
import { CategoryIcon } from '@/lib/categoryIcons'
import { CATEGORY_ICON_NAMES } from '@/lib/categoryIconNames'
import { storage } from '@/services/storage'
import { ERR_SCHEMA_TOO_NEW, hasErrorMarker } from '@/services/storage/errors'
import Toast from '@/components/Toast'
import type {
  Account,
  AccountType,
  Category,
  CategoryType,
  CreditMetadata,
  LoanMetadata,
  ReserveMetadata,
  Tag,
  Locale,
  Currency,
  Theme,
  AuditAction,
  IncomeWindowMonths,
  BudgetSortBy,
} from '@/types'

type Section =
  | 'accounts'
  | 'categories'
  | 'tags'
  | 'wealth'
  | 'vault'
  | 'preferences'
  | 'backup'
  | 'history'

// ─── Constants ────────────────────────────────────────────────────────────────

const GITHUB_REPO_URL = 'https://github.com/dassan/gimbo'
const CONTACT_EMAIL = 'contato@gimbo.com.br'

// ─── Credit issuer config ─────────────────────────────────────────────────────

const CREDIT_ISSUERS: { key: string; label: string; color: string }[] = [
  { key: 'nubank', label: 'Nubank', color: '#820AD1' },
  { key: 'itau', label: 'Itaú', color: '#EC7000' },
  { key: 'bradesco', label: 'Bradesco', color: '#CC092F' },
  { key: 'inter', label: 'Inter', color: '#FF7A00' },
  { key: 'santander', label: 'Santander', color: '#EC0000' },
  { key: 'caixa', label: 'Caixa', color: '#006CB4' },
  { key: 'generic', label: '', color: '#1F2937' }, // label resolved via t('accounts.issuerGeneric')
]

// ─── Account type config ──────────────────────────────────────────────────────

const ACCOUNT_TYPES: { type: AccountType; icon: React.ReactNode }[] = [
  { type: 'RETAIL', icon: <Landmark size={20} strokeWidth={1.5} /> },
  { type: 'SAVINGS', icon: <PiggyBank size={20} strokeWidth={1.5} /> },
  { type: 'CREDIT', icon: <CreditCard size={20} strokeWidth={1.5} /> },
  { type: 'CRYPTO', icon: <Bitcoin size={20} strokeWidth={1.5} /> },
  { type: 'FOREX', icon: <ArrowLeftRight size={20} strokeWidth={1.5} /> },
  { type: 'ASSET', icon: <Briefcase size={20} strokeWidth={1.5} /> },
  { type: 'STOCKS', icon: <TrendingUp size={20} strokeWidth={1.5} /> },
  { type: 'LOAN', icon: <Banknote size={20} strokeWidth={1.5} /> },
  { type: 'OTHER', icon: <MoreHorizontal size={20} strokeWidth={1.5} /> },
]

// Day-to-day cash flow (Contas e Cartões) vs. wealth (Ativos e Passivos) — CREDIT stays a
// separate column of its own in Contas e Cartões, so it isn't listed in either group here.
const DAY_TO_DAY_ACCOUNT_TYPES: AccountType[] = ['RETAIL', 'SAVINGS']
const WEALTH_ASSET_TYPES: AccountType[] = ['ASSET', 'STOCKS', 'CRYPTO', 'FOREX', 'OTHER']

// ─── Tag color palette ────────────────────────────────────────────────────────

const TAG_COLORS = [
  '#22c55e',
  '#3b82f6',
  '#f97316',
  '#a855f7',
  '#ef4444',
  '#06b6d4',
  '#6b7280',
  '#1f2937',
]

function accountTypeIcon(type: AccountType): React.ReactNode {
  return (
    ACCOUNT_TYPES.find((t) => t.type === type)?.icon ?? <Landmark size={18} strokeWidth={1.5} />
  )
}

// ─── Modal state ──────────────────────────────────────────────────────────────

type ModalState =
  | { open: false }
  | {
      open: true
      account: Account | null
      defaultType?: AccountType
      // Restricts the type dropdown to the scope the modal was opened from (Contas e Cartões vs.
      // Ativos e Passivos). Omitted (full list) when editing an existing account, so a correction
      // can still move an account across scopes.
      allowedTypes?: AccountType[]
    }
type CategoryModalState =
  | { open: false }
  | { open: true; category: Category | null; defaultType?: CategoryType }
type TagModalState = { open: false } | { open: true; tag: Tag | null }

type ImportResult =
  | { status: 'success' }
  | { status: 'error'; message: string; code: string }
  | null

const IMPORT_ERROR_CODES = {
  CORRUPT: 'ERR_RESTORE_004',
  // SEC-06: arquivo escrito por um build mais novo do app. Distinto de "corrompido" porque a ação
  // do usuário é outra — atualizar o app, não procurar outro backup.
  NEWER_SCHEMA: 'ERR_RESTORE_005',
} as const

// ─── Helpers ──────────────────────────────────────────────────────────────────

// S-19: a device that hasn't written in over 90 days gets a discreet "stale" marker —
// never removed automatically, just flagged so the user can decide.
const STALE_DEVICE_MS = 90 * 24 * 60 * 60 * 1000
function isStaleDevice(lastModified: number): boolean {
  return Date.now() - lastModified > STALE_DEVICE_MS
}

// "min"/"h" abbreviations are identical in pt-BR and en-US, so this skips i18n rather than
// adding a translation key per option.
function formatPollInterval(minutes: number): string {
  return minutes < 60 ? `${minutes} min` : `${minutes / 60}h`
}

function relativeTime(iso: string): string {
  const diff = Date.now() - new Date(iso).getTime()
  const mins = Math.floor(diff / 60000)
  if (mins < 1) return 'agora mesmo'
  if (mins < 60) return `há ${mins} min`
  const hrs = Math.floor(mins / 60)
  if (hrs < 24) return `há ${hrs}h`
  return new Date(iso).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })
}

// M-83: "Rotina Financeira" — day-to-day cash flow (Contas e Cartões, Categorias, Tags), split
// from the wealth-management group below (different update cadence, different mental model).
const ROUTINE_SECTIONS: { key: Section; icon: React.ReactNode; labelKey: string }[] = [
  {
    key: 'accounts',
    icon: <Landmark size={16} strokeWidth={1.5} />,
    labelKey: 'settings.accountsAndCards',
  },
  {
    key: 'categories',
    icon: <FolderTree size={16} strokeWidth={1.5} />,
    labelKey: 'settings.categories',
  },
  { key: 'tags', icon: <TagIcon size={16} strokeWidth={1.5} />, labelKey: 'settings.tags' },
]
const WEALTH_SECTIONS: { key: Section; icon: React.ReactNode; labelKey: string }[] = [
  {
    key: 'wealth',
    icon: <Briefcase size={16} strokeWidth={1.5} />,
    labelKey: 'settings.wealthAccounts',
  },
]
const APP_SECTIONS: { key: Section; icon: React.ReactNode; labelKey: string }[] = [
  { key: 'vault', icon: <Lock size={16} strokeWidth={1.5} />, labelKey: 'settings.vault' },
  {
    key: 'preferences',
    icon: <Sliders size={16} strokeWidth={1.5} />,
    labelKey: 'settings.preferences',
  },
  {
    key: 'backup',
    icon: <HardDrive size={16} strokeWidth={1.5} />,
    labelKey: 'settings.backupSync',
  },
  { key: 'history', icon: <History size={16} strokeWidth={1.5} />, labelKey: 'audit.title' },
]
const ALL_SECTIONS = [...ROUTINE_SECTIONS, ...WEALTH_SECTIONS, ...APP_SECTIONS]
const SECTION_KEYS: Section[] = ALL_SECTIONS.map((s) => s.key)

// F-30/BX-13: lista de receitas (plan/domain/BUDGETS.md §5.9.2) — hoje 1 item; a engrenagem só
// aparece quando a receita tem configuração real por trás (hasConfig).
const RECIPES: { slug: string; labelKey: string; hintKey: string; hasConfig: boolean }[] = [
  {
    slug: 'quadrantes',
    labelKey: 'budgets.quadrantesLabel',
    hintKey: 'budgets.quadrantesHint',
    hasConfig: true,
  },
]

const ACTION_ICON: Record<AuditAction, React.ReactNode> = {
  CREATE: <PlusCircle size={14} className="text-primary" strokeWidth={2} />,
  UPDATE: <Pencil size={14} className="text-on-surface/40" strokeWidth={2} />,
  DELETE: <Trash2 size={14} className="text-tertiary" strokeWidth={2} />,
}

export default function Settings() {
  const { t, i18n } = useTranslation()
  const data = useDataStore((s) => s.data)
  const {
    addAccount,
    updateAccount,
    deleteAccount,
    addCategory,
    updateCategory,
    deleteCategory,
    addTag,
    updateTag,
    deleteTag,
    updateUser,
    setDeviceName,
    setRetentionLimit,
    setQuadrantesEnabled,
    syncStatus,
    lastSyncedAt,
    runPeerSync,
    refreshRecurrenceHorizons,
    ensureQuadrantesBatch,
  } = useDataStore()
  const loadData = useDataStore((s) => s.loadData)
  const {
    workspace,
    setTheme,
    setLocale,
    setCurrency,
    setIncomeWindowMonths,
    setReserveTargetMonths,
    setBudgetSortBy,
  } = useWorkspaceStore()

  const navigate = useNavigate()

  // MB-16: section comes from the URL (/settings or /settings/:section) — a bare /settings
  // (no section, or an invalid one) defaults content to 'accounts', matching the old useState
  // default; mobile treats "no section" as "show the section list" instead (see render below).
  const { section: sectionParam } = useParams<{ section?: string }>()
  const activeSection: Section = SECTION_KEYS.includes(sectionParam as Section)
    ? (sectionParam as Section)
    : 'accounts'
  const [bugReportOpen, setBugReportOpen] = useState(false)
  const [backupDir, setBackupDir] = useState<FileSystemDirectoryHandle | null>(null)
  const [backupLastSaved, setBackupLastSaved] = useState<string | null>(() =>
    localStorage.getItem('gimbo_backup_last_saved')
  )
  const [confirmFolderRestore, setConfirmFolderRestore] = useState(false)
  // BK-11: manual export/import of a single .db file — the fallback that works in every
  // browser (Level 1's folder backup needs the File System Access API, Chromium-only).
  const [pendingManualImport, setPendingManualImport] = useState<File | null>(null)
  const manualImportInputRef = useRef<HTMLInputElement>(null)
  // BK-08: manual backup ("Sincronizar agora") — needed because the local backup only
  // auto-writes on mutations, and the initial import (fresh start) happens before a folder
  // is ever configured, leaving the first backup stale until the user forces one.
  const [syncState, setSyncState] = useState<'idle' | 'syncing' | 'done' | 'error'>('idle')
  // CS-16: Fase 1 multi-device mode — desktop only, reuses the same backupDir handle.
  const [multiDeviceOn, setMultiDeviceOn] = useState(() => isMultiDeviceEnabled())
  const [selfDeviceId, setSelfDeviceId] = useState<string | null>(null)
  const [deviceList, setDeviceList] = useState<{ deviceId: string; lastModified: number }[]>([])
  const [pollIntervalMinutes, setPollIntervalMinutes] = useState(() => getSyncPollIntervalMinutes())
  // F-28 Nível 2, Fase 2 (CS-08) — Google Drive
  const [googleConnected, setGoogleConnected] = useState(() => isGoogleConnected())
  const [googleEmail, setGoogleEmail] = useState(() => getGoogleAccountEmail())
  const [googleOAuthError, setGoogleOAuthError] = useState<string | null>(null)
  const [vaultName, setVaultName] = useState(data?.user.name ?? '')
  // M-97: unlike vaultName, this can't seed from a useState initializer — selfDeviceId only
  // resolves async (refreshDeviceList's OPFS read), so it's still null on the first render.
  const [deviceName, setDeviceNameInput] = useState('')
  const [deviceNameSaved, setDeviceNameSaved] = useState(false)
  const deviceNameSeededRef = useRef(false)
  const [modal, setModal] = useState<ModalState>({ open: false })
  const [categoryModal, setCategoryModal] = useState<CategoryModalState>({ open: false })
  const [tagModal, setTagModal] = useState<TagModalState>({ open: false })
  const [importResult, setImportResult] = useState<ImportResult>(null)
  // M-42: collapsible "Archived accounts" sections — collapsed by default
  const [showArchivedAccounts, setShowArchivedAccounts] = useState(false)
  const [showArchivedCards, setShowArchivedCards] = useState(false)
  // M-83: separate collapse state for the Ativos e Passivos screen's own archived sections
  const [showArchivedAssets, setShowArchivedAssets] = useState(false)
  const [showArchivedLoans, setShowArchivedLoans] = useState(false)
  useEffect(() => {
    void loadBackupDirHandle().then((handle) => setBackupDir(handle))
  }, [])

  async function handleConfigureBackupDir() {
    try {
      const handle = await window.showDirectoryPicker({ mode: 'readwrite' })
      await saveBackupDirHandle(handle)
      setBackupDir(handle)
    } catch {
      // user cancelled the picker — no-op
    }
  }

  async function handleRemoveBackupDir() {
    await clearBackupDirHandle()
    localStorage.removeItem('gimbo_backup_last_saved')
    setBackupDir(null)
    setBackupLastSaved(null)
  }

  // BK-08: force-write the current data to the configured backup folder on demand.
  async function handleSyncNow() {
    if (!backupDir) return
    setSyncState('syncing')
    try {
      const granted = await ensureBackupDirPermission(backupDir)
      if (!granted) {
        setSyncState('error')
        return
      }
      const blob = await storage.exportBlob()
      await writeBackupToDir(backupDir, blob)
      const ts = new Date().toISOString()
      localStorage.setItem('gimbo_backup_last_saved', ts)
      setBackupLastSaved(ts)
      setSyncState('done')
    } catch {
      setSyncState('error')
    }
  }

  // BK-11: downloads the whole vault as a single .db file — no directory picker involved, so
  // this works in Firefox (and any other browser without the File System Access API), unlike
  // Level 1's folder backup below.
  async function handleExportDb() {
    const blob = await storage.exportBlob()
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    const stamp = new Date().toISOString().slice(0, 10)
    a.href = url
    a.download = `${vaultName.trim() || 'gimbo'}-backup-${stamp}.db`
    a.click()
    URL.revokeObjectURL(url)
  }

  function handleManualImportFileSelected(file: File) {
    setImportResult(null)
    setPendingManualImport(file)
  }

  async function handleConfirmManualImport() {
    if (!pendingManualImport) return
    const file = pendingManualImport
    setPendingManualImport(null)
    await handleImportDb(file)
  }

  async function handleRestoreFromBackupDir() {
    if (!backupDir) return
    if (!confirmFolderRestore) {
      setConfirmFolderRestore(true)
      return
    }
    setConfirmFolderRestore(false)
    const file = await readBackupFromDir(backupDir)
    if (!file) {
      setImportResult({
        status: 'error',
        message: t('settings.backupRestoreNotFound'),
        code: IMPORT_ERROR_CODES.CORRUPT,
      })
      return
    }
    await handleImportDb(file)
  }

  // CS-16: refresh the "this device" id and the list of other device-*.db files seen in the
  // shared folder. No-op (empty list) when multi-device mode is off or the folder is unreachable.
  async function refreshDeviceList() {
    try {
      const id = await getDeviceId()
      setSelfDeviceId(id)
      if (!isMultiDeviceEnabled()) {
        setDeviceList([])
        return
      }
      const peers = await createFolderProvider(id).listPeers()
      setDeviceList(peers.map((p) => ({ deviceId: p.deviceId, lastModified: p.lastModified })))
    } catch {
      setDeviceList([])
    }
  }

  useEffect(() => {
    void refreshDeviceList()
  }, [])

  // M-97: seeds the input once we know both who "this device" is and what devices already know
  // about it — either can resolve after the other, so this can't run just once at mount like
  // vaultName's useState initializer does. The ref guard makes it fire exactly once even though
  // the effect itself re-runs on every `data` change (every mutation clones a new object) —
  // without it, typing into the field mid-edit would keep getting clobbered by the last-saved value.
  useEffect(() => {
    if (!selfDeviceId || !data || deviceNameSeededRef.current) return
    deviceNameSeededRef.current = true
    setDeviceNameInput(data.devices.find((d) => d.id === selfDeviceId)?.name ?? '')
  }, [selfDeviceId, data])

  // CS-08: no dedicated callback route — redirect_uri points straight back at /settings, so this
  // detects the ?code=&state= Google appends and finishes the PKCE exchange right here on mount.
  useEffect(() => {
    const params = new URLSearchParams(window.location.search)
    const code = params.get('code')
    const state = params.get('state')
    if (!code || !state) return
    // MB-16: navigate (replace) to /settings/backup — drops the ?code=&state= query string and
    // lands on the right section in one step, no separate history.replaceState needed anymore.
    void navigate('/settings/backup', { replace: true })
    handleGoogleCallback(code, state)
      .then(async () => {
        setGoogleConnected(true)
        setGoogleEmail(getGoogleAccountEmail())
        await runPeerSync()
      })
      .catch((err: unknown) => {
        // The OAuth error code/description (e.g. "invalid_grant") isn't sensitive — surfacing it
        // is what makes a misconfigured client (CS-01) diagnosable instead of a dead end.
        const detail = err instanceof Error ? err.message : String(err)
        setGoogleOAuthError(`${t('settings.googleConnectError')} (${detail})`)
      })
    // Runs once on mount to consume the redirect — t()/runPeerSync()/navigate() intentionally
    // excluded (navigate is a stable reference from useNavigate()).
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  async function handleConnectGoogle() {
    setGoogleOAuthError(null)
    await initiateGoogleAuth() // navigates away to Google; resumes above on redirect back
  }

  async function handleDisconnectGoogle() {
    await revokeGoogleAuth()
    clearGoogleDriveCache()
    clearDriveTreeSyncState()
    setGoogleConnected(false)
    setGoogleEmail(null)
    useDataStore.setState({ syncStatus: 'idle', lastSyncedAt: null })
  }

  async function handleGoogleSyncNow() {
    await runPeerSync()
  }

  async function handleToggleMultiDevice() {
    if (multiDeviceOn) {
      setMultiDeviceEnabled(false)
      setMultiDeviceOn(false)
      // Clear any stale status/badge from before the toggle-off — otherwise the navbar badge
      // and the offline reconnect banner (AppLayout) would keep showing a sync state for a
      // feature that's now off.
      useDataStore.setState({ syncStatus: 'idle', lastSyncedAt: null })
      return
    }
    if (!backupDir) return // guarded by the disabled toggle — a folder is required first
    setMultiDeviceEnabled(true)
    setMultiDeviceOn(true)
    try {
      const id = await getDeviceId()
      const blob = await storage.exportBlob()
      await createFolderProvider(id).upload(blob) // S-16: publish this device's file immediately
    } catch {
      // non-fatal — the debounced mutation path will retry the write
    }
    await runPeerSync()
    await refreshDeviceList()
  }

  async function handleMultiDeviceSyncNow() {
    await runPeerSync()
    await refreshDeviceList()
  }

  function handlePollIntervalChange(minutes: SyncPollIntervalMinutes) {
    setSyncPollIntervalMinutes(minutes)
    setPollIntervalMinutes(minutes)
    rescheduleSyncPolling()
  }

  // Product decision (2026-07-25): Nível 2 is a single-choice pick, not two independent
  // switches — this dispatcher is the only place that changes which transport is active.
  // Derived, not stored: `activeSyncMode` always reflects the same precedence the store itself
  // applies (runPeerSync/_triggerLocalBackup — Google Drive wins if both were ever active).
  const activeSyncMode: 'none' | 'folder' | 'google' = googleConnected
    ? 'google'
    : multiDeviceOn
      ? 'folder'
      : 'none'
  const [confirmSwitchTarget, setConfirmSwitchTarget] = useState<'none' | 'folder' | null>(null)

  async function handleSelectSyncMode(target: 'none' | 'folder' | 'google') {
    if (target === activeSyncMode) return

    if (activeSyncMode === 'google') {
      if (target === 'google') return // unreachable — target === activeSyncMode is handled above
      // Leaving Google Drive revokes access — never silent, always a confirm step first.
      if (confirmSwitchTarget !== target) {
        setConfirmSwitchTarget(target)
        return
      }
      setConfirmSwitchTarget(null)
      await handleDisconnectGoogle()
      if (target === 'folder') {
        if (!backupDir) return
        await handleToggleMultiDevice() // was off (Google was active) — turns it on
      }
      return
    }

    if (target === 'google') {
      if (multiDeviceOn) await handleToggleMultiDevice() // turn off folder mode first — non-destructive
      await handleConnectGoogle() // navigates away; resumes via the OAuth-callback effect above
      return
    }

    if (target === 'folder') {
      if (!backupDir) return
      await handleToggleMultiDevice() // activeSyncMode was 'none' here — turns it on
      return
    }

    // target === 'none', activeSyncMode === 'folder'
    await handleToggleMultiDevice() // turns it off
  }

  async function handleRemoveDevice(peerDeviceId: string) {
    if (!selfDeviceId) return
    try {
      await createFolderProvider(selfDeviceId).removePeer(peerDeviceId)
    } catch {
      // folder unreachable — nothing to do, the list will just show it again next refresh
    }
    await refreshDeviceList()
  }

  function handleSaveVaultName() {
    if (!data) return
    updateUser({ name: vaultName })
  }

  async function handleSaveDeviceName() {
    if (!data) return
    await setDeviceName(deviceName.trim())
    setDeviceNameSaved(true)
    setTimeout(() => setDeviceNameSaved(false), 2000)
  }

  function handleLocaleChange(locale: Locale) {
    setLocale(locale)
    void i18n.changeLanguage(locale)
  }

  async function handleImportDb(file: File) {
    setImportResult(null)
    try {
      await storage.importBlob(file)
      // CS-47: o cofre local foi substituído, então tudo o que o sync "já viu" deixou de valer.
      // Sem isto, a marca d'água por peer continua dizendo "já mesclei essa versão" e o app pula
      // para sempre justamente o peer que tem o dado que o import acabou de descartar — e o cache
      // de "último publicado" faria o dispositivo anunciar um manifesto que não descreve mais o
      // seu conteúdo.
      clearDriveTreeSyncState()
      const imported = await storage.loadDataFile()
      if (imported) {
        loadData(imported)
        // Import never goes through App.tsx's boot effect, o único outro lugar que chama isto —
        // sem isto, uma série/lote atrasado só seria corrigido no próximo reload completo (mesma
        // lacuna que o CS-34 já achou pra table_hashes, agora pro B-22/BX-07).
        refreshRecurrenceHorizons()
        ensureQuadrantesBatch()
      }
      setImportResult({ status: 'success' })
    } catch (err) {
      // SEC-05: a partir daqui o cofre atual está garantidamente intacto — o import só toca
      // `gimbo.db` depois de a cópia recebida provar que abre, migra e contém dados legíveis.
      const tooNew = hasErrorMarker(err, ERR_SCHEMA_TOO_NEW)
      setImportResult({
        status: 'error',
        message: tooNew ? t('settings.importErrorNewerSchema') : t('settings.importErrorCorrupt'),
        code: tooNew ? IMPORT_ERROR_CODES.NEWER_SCHEMA : IMPORT_ERROR_CODES.CORRUPT,
      })
    }
  }

  function handleSaveAccount(
    name: string,
    type: AccountType,
    includeInBalance: boolean,
    initialBalance: number,
    creditMetadata?: CreditMetadata,
    issuerIcon?: string,
    archived?: boolean,
    loanMetadata?: LoanMetadata,
    reserveMetadata?: ReserveMetadata
  ) {
    if (modal.open && modal.account) {
      updateAccount({
        ...modal.account,
        name,
        type,
        balance: initialBalance,
        includeInBalance,
        creditMetadata,
        issuerIcon,
        archived,
        loanMetadata,
        reserveMetadata,
      })
    } else {
      addAccount({
        id: uuid(),
        name,
        type,
        balance: initialBalance,
        includeInBalance,
        creditMetadata,
        issuerIcon,
        archived,
        loanMetadata,
        reserveMetadata,
      })
    }
    setModal({ open: false })
  }

  // M-42: reactivate an archived account from the collapsible "Archived" section.
  function handleReactivateAccount(account: Account) {
    updateAccount({ ...account, archived: false })
  }

  function handleDeleteAccount(id: string) {
    deleteAccount(id)
    setModal({ open: false })
  }

  function handleSaveCategory(
    name: string,
    icon: string,
    parentId: string | null,
    type: CategoryType,
    color: string
  ) {
    if (categoryModal.open && categoryModal.category) {
      updateCategory({ ...categoryModal.category, name, icon, parentId, type, color })
    } else {
      addCategory({ id: uuid(), name, icon, parentId, type, color })
    }
    setCategoryModal({ open: false })
  }

  function handleDeleteCategory(id: string) {
    deleteCategory(id)
    setCategoryModal({ open: false })
  }

  function handleSaveTag(name: string, color: string) {
    if (tagModal.open && tagModal.tag) {
      updateTag({ ...tagModal.tag, name, color })
    } else {
      addTag({ id: uuid(), name, color })
    }
    setTagModal({ open: false })
  }

  function handleDeleteTag(id: string) {
    deleteTag(id)
    setTagModal({ open: false })
  }

  // ── Computed account balances from transactions ───────────────────────────
  // For CREDIT accounts with creditMetadata: available limit = limit − current invoice balance.
  // For CREDIT accounts without creditMetadata: 0.
  // For all other account types: standard flow (INCOME+, EXPENSE−, TRANSFER−).
  const accountBalances = useMemo<Record<string, number>>(() => {
    if (!data) return {}

    // HY-0: mesmo motor único do Dashboard (`computeAccountBalances`) — este bloco era cópia
    // literal daquele, e as duas divergiriam na primeira correção feita só de um lado.
    const map: Record<string, number> = {}
    const seeds = new Map(
      data.accounts.filter((a) => a.type !== 'CREDIT').map((a) => [a.id, a.balance] as const)
    )
    for (const [id, balance] of computeAccountBalances(data.transactions, seeds)) {
      map[id] = balance
    }

    // CREDIT accounts: available limit = creditMetadata.limit − current invoice balance
    data.accounts
      .filter((a) => a.type === 'CREDIT')
      .forEach((account) => {
        map[account.id] = account.creditMetadata
          ? account.creditMetadata.limit - getOpenCreditBalance(data.transactions, account)
          : 0
      })

    return map
  }, [data])

  const isUnlimited = data?.settings.auditLogRetentionLimit === null

  function handleRetentionToggle() {
    setRetentionLimit(isUnlimited ? AUDIT_RETENTION_DEFAULT : null)
  }

  if (!data) return null

  // Audit log in reverse chronological order
  const auditLog = [...data.auditLog].reverse()

  // Group audit entries by date
  const auditGroups = auditLog.reduce<Map<string, typeof auditLog>>((map, entry) => {
    const key = entry.timestamp.slice(0, 10)
    if (!map.has(key)) map.set(key, [])
    map.get(key)!.push(entry)
    return map
  }, new Map())

  // M-97: friendly name when the device has named itself (synced — works for any device, not
  // just this one), falling back to the short id (CS-16) it always had.
  function deviceLabel(deviceId: string): string {
    // A cleared name saves as '', which must fall back to the short id too — ?? wouldn't catch it.
    // eslint-disable-next-line @typescript-eslint/prefer-nullish-coalescing
    return data?.devices.find((d) => d.id === deviceId)?.name || deviceId.slice(0, 6)
  }

  function dateGroupLabel(dateKey: string) {
    const d = new Date(dateKey + 'T12:00:00')
    const today = new Date()
    const yesterday = new Date(today)
    yesterday.setDate(today.getDate() - 1)
    if (d.toDateString() === today.toDateString()) return t('audit.today')
    if (d.toDateString() === yesterday.toDateString()) return t('audit.yesterday')
    return d.toLocaleDateString('pt-BR', { day: '2-digit', month: 'long', year: 'numeric' })
  }

  return (
    <>
      <div className="mx-auto max-w-5xl px-4 sm:px-6 py-6 sm:py-8">
        <div className="flex items-center justify-between">
          <h1 className="text-2xl font-bold text-on-surface mb-1">{t('settings.title')}</h1>
          {/* MB-16 (follow-up): back link sits beside the title, not stacked below it — mobile
              only, and only once a section is open. */}
          {sectionParam && (
            <Link
              to="/settings"
              className="sm:hidden inline-flex items-center gap-1 text-sm text-on-surface/50 transition-colors hover:text-on-surface"
            >
              <ChevronLeft size={16} />
              {t('settings.backToList')}
            </Link>
          )}
        </div>

        {/* ── MB-16: mobile section list — shown only at a bare /settings (no section
            chosen yet). Replaces the old horizontal-scroll pill bar, whose 4 of 7 options
            fell off-screen with no hint there was more. ── */}
        {!sectionParam && (
          <div className="sm:hidden mt-4">
            <SidebarGroup label={t('settings.financialRoutine')}>
              {ROUTINE_SECTIONS.map((s) => (
                <SidebarItem
                  key={s.key}
                  icon={s.icon}
                  label={t(s.labelKey)}
                  active={false}
                  trailing={<ChevronRight size={16} className="text-on-surface/30" />}
                  onClick={() => void navigate('/settings/' + s.key)}
                />
              ))}
            </SidebarGroup>

            <SidebarGroup label={t('settings.wealth')} className="mt-4">
              {WEALTH_SECTIONS.map((s) => (
                <SidebarItem
                  key={s.key}
                  icon={s.icon}
                  label={t(s.labelKey)}
                  active={false}
                  trailing={<ChevronRight size={16} className="text-on-surface/30" />}
                  onClick={() => void navigate('/settings/' + s.key)}
                />
              ))}
            </SidebarGroup>

            <SidebarGroup label={t('settings.appSettings')} className="mt-4">
              {APP_SECTIONS.map((s) => (
                <SidebarItem
                  key={s.key}
                  icon={s.icon}
                  label={t(s.labelKey)}
                  active={false}
                  trailing={<ChevronRight size={16} className="text-on-surface/30" />}
                  onClick={() => void navigate('/settings/' + s.key)}
                />
              ))}
            </SidebarGroup>

            <a
              href={GITHUB_REPO_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-6 inline-flex items-center gap-1.5 px-3 text-[11px] text-on-surface/25 transition-colors hover:text-on-surface/50"
            >
              <GithubIcon size={12} />
              <span>v{__APP_VERSION__}</span>
            </a>
            <a
              href={`mailto:${CONTACT_EMAIL}`}
              className="mt-1 inline-flex items-center px-3 text-[11px] text-on-surface/25 transition-colors hover:text-on-surface/50"
            >
              {CONTACT_EMAIL}
            </a>
          </div>
        )}

        <div className="mt-4 sm:mt-6 sm:flex sm:gap-6">
          {/* ── Sidebar — desktop only, unchanged; now navigates instead of setState ── */}
          <aside className="hidden sm:block w-52 shrink-0">
            <SidebarGroup label={t('settings.financialRoutine')}>
              {ROUTINE_SECTIONS.map((s) => (
                <SidebarItem
                  key={s.key}
                  icon={s.icon}
                  label={t(s.labelKey)}
                  active={activeSection === s.key}
                  onClick={() => void navigate('/settings/' + s.key)}
                />
              ))}
            </SidebarGroup>

            <SidebarGroup label={t('settings.wealth')} className="mt-4">
              {WEALTH_SECTIONS.map((s) => (
                <SidebarItem
                  key={s.key}
                  icon={s.icon}
                  label={t(s.labelKey)}
                  active={activeSection === s.key}
                  onClick={() => void navigate('/settings/' + s.key)}
                />
              ))}
            </SidebarGroup>

            <SidebarGroup label={t('settings.appSettings')} className="mt-4">
              {APP_SECTIONS.map((s) => (
                <SidebarItem
                  key={s.key}
                  icon={s.icon}
                  label={t(s.labelKey)}
                  active={activeSection === s.key}
                  onClick={() => void navigate('/settings/' + s.key)}
                />
              ))}
            </SidebarGroup>

            <a
              href={GITHUB_REPO_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-6 inline-flex items-center gap-1.5 px-3 text-[11px] text-on-surface/25 transition-colors hover:text-on-surface/50"
            >
              <GithubIcon size={12} />
              <span>v{__APP_VERSION__}</span>
            </a>
            <a
              href={`mailto:${CONTACT_EMAIL}`}
              className="mt-1 inline-flex items-center px-3 text-[11px] text-on-surface/25 transition-colors hover:text-on-surface/50"
            >
              {CONTACT_EMAIL}
            </a>
          </aside>

          {/* ── Content — desktop always, mobile only once a section is chosen ── */}
          <div className={cn('flex-1 min-w-0 mt-4 sm:mt-0', !sectionParam && 'hidden sm:block')}>
            {/* Accounts & Cards */}
            {activeSection === 'accounts' &&
              (() => {
                // M-83: this screen is now scoped to day-to-day cash flow — only RETAIL/SAVINGS
                // (+ CREDIT in its own column). ASSET/STOCKS/CRYPTO/FOREX/OTHER/LOAN live in the
                // Ativos e Passivos screen below (different update cadence, different mental model).
                const dayToDayAccounts = data.accounts.filter(
                  (a) => DAY_TO_DAY_ACCOUNT_TYPES.includes(a.type) && !a.archived
                )
                const creditAccounts = data.accounts.filter(
                  (a) => a.type === 'CREDIT' && !a.archived
                )
                const archivedDayToDayAccounts = data.accounts.filter(
                  (a) => DAY_TO_DAY_ACCOUNT_TYPES.includes(a.type) && a.archived
                )
                const archivedCreditAccounts = data.accounts.filter(
                  (a) => a.type === 'CREDIT' && a.archived
                )
                return (
                  <Section title={t('settings.accountsAndCards')}>
                    {/* M-39: accounts | cards side by side on large screens; stacked below lg */}
                    <div className="grid gap-6 lg:grid-cols-2 items-start">
                      <AccountColumn
                        label={t('settings.accounts')}
                        addLabel={t('settings.newAccount')}
                        onAdd={() =>
                          setModal({
                            open: true,
                            account: null,
                            allowedTypes: DAY_TO_DAY_ACCOUNT_TYPES,
                          })
                        }
                        accounts={dayToDayAccounts}
                        archivedAccounts={archivedDayToDayAccounts}
                        archivedOpen={showArchivedAccounts}
                        onToggleArchived={() => setShowArchivedAccounts((v) => !v)}
                        onEditAccount={(acc) => setModal({ open: true, account: acc })}
                        onReactivateAccount={handleReactivateAccount}
                        accountBalances={accountBalances}
                      />

                      {/* ── Credit cards (CREDIT) ────────────────────────────── */}
                      <div className="min-w-0">
                        <div className="flex items-center justify-between mb-3">
                          <p className="text-[11px] font-semibold uppercase tracking-widest text-on-surface/40">
                            {t('settings.creditCards')}
                          </p>
                          <button
                            onClick={() =>
                              setModal({
                                open: true,
                                account: null,
                                defaultType: 'CREDIT',
                                allowedTypes: ['CREDIT'],
                              })
                            }
                            className="flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-medium text-on-surface/50 hover:bg-surface-container-high hover:text-on-surface transition-colors active:scale-[0.97]"
                          >
                            <Plus size={13} strokeWidth={2.5} />
                            {t('settings.newCreditCard')}
                          </button>
                        </div>
                        <div className="space-y-2">
                          {creditAccounts.length === 0 && (
                            <p className="py-4 text-center text-sm text-on-surface/40">
                              {t('common.noData')}
                            </p>
                          )}
                          {creditAccounts.map((acc) => {
                            const issuerColor =
                              (acc.issuerIcon && acc.issuerIcon !== 'generic'
                                ? CREDIT_ISSUERS.find((i) => i.key === acc.issuerIcon)?.color
                                : undefined) ?? '#1F2937'
                            return (
                              <button
                                key={acc.id}
                                onClick={() => setModal({ open: true, account: acc })}
                                className="flex w-full items-center gap-4 rounded-2xl bg-surface-container px-5 py-4 text-left hover:bg-surface-container-high transition-colors"
                              >
                                <div
                                  className="flex h-10 w-10 items-center justify-center rounded-xl text-white"
                                  style={{ backgroundColor: issuerColor }}
                                >
                                  <CreditCard size={20} strokeWidth={1.5} />
                                </div>
                                <div className="flex-1 min-w-0">
                                  <p className="text-sm font-semibold text-on-surface">
                                    {acc.name}
                                  </p>
                                  <p className="text-xs text-on-surface/40">
                                    {t(`accounts.${acc.type.toLowerCase()}`)}
                                  </p>
                                </div>
                                <div className="text-right">
                                  <p className="text-[10px] text-on-surface/40 uppercase tracking-wide">
                                    {t('accounts.availableLimit')}
                                  </p>
                                  <span className="text-sm font-bold text-on-surface">
                                    {formatCurrency(accountBalances[acc.id] ?? 0)}
                                  </span>
                                </div>
                              </button>
                            )
                          })}
                        </div>
                        <ArchivedAccountsSection
                          accounts={archivedCreditAccounts}
                          open={showArchivedCards}
                          onToggle={() => setShowArchivedCards((v) => !v)}
                          onEdit={(acc) => setModal({ open: true, account: acc })}
                          onReactivate={handleReactivateAccount}
                          onViewCard={(acc) => void navigate(`/credit-card/${acc.id}`)}
                          accountBalances={accountBalances}
                          isCredit={true}
                        />
                      </div>
                    </div>
                  </Section>
                )
              })()}

            {/* M-83: Ativos e Passivos — wealth-management accounts, split from the day-to-day
                Contas e Cartões screen above (ASSET/STOCKS/CRYPTO/FOREX/OTHER + LOAN). */}
            {activeSection === 'wealth' &&
              (() => {
                const assetAccounts = data.accounts.filter(
                  (a) => WEALTH_ASSET_TYPES.includes(a.type) && !a.archived
                )
                const loanAccounts = data.accounts.filter((a) => a.type === 'LOAN' && !a.archived)
                const archivedAssetAccounts = data.accounts.filter(
                  (a) => WEALTH_ASSET_TYPES.includes(a.type) && a.archived
                )
                const archivedLoanAccounts = data.accounts.filter(
                  (a) => a.type === 'LOAN' && a.archived
                )
                return (
                  <Section title={t('settings.wealthAccounts')}>
                    <div className="grid gap-6 lg:grid-cols-2 items-start">
                      <AccountColumn
                        label={t('settings.assets')}
                        addLabel={t('settings.newAsset')}
                        onAdd={() =>
                          setModal({
                            open: true,
                            account: null,
                            defaultType: 'ASSET',
                            allowedTypes: WEALTH_ASSET_TYPES,
                          })
                        }
                        accounts={assetAccounts}
                        archivedAccounts={archivedAssetAccounts}
                        archivedOpen={showArchivedAssets}
                        onToggleArchived={() => setShowArchivedAssets((v) => !v)}
                        onEditAccount={(acc) => setModal({ open: true, account: acc })}
                        onReactivateAccount={handleReactivateAccount}
                        accountBalances={accountBalances}
                      />
                      <AccountColumn
                        label={t('settings.loans')}
                        addLabel={t('settings.newLoan')}
                        hint={t('settings.loansHint')}
                        onAdd={() =>
                          setModal({
                            open: true,
                            account: null,
                            defaultType: 'LOAN',
                            allowedTypes: ['LOAN'],
                          })
                        }
                        accounts={loanAccounts}
                        archivedAccounts={archivedLoanAccounts}
                        archivedOpen={showArchivedLoans}
                        onToggleArchived={() => setShowArchivedLoans((v) => !v)}
                        onEditAccount={(acc) => setModal({ open: true, account: acc })}
                        onReactivateAccount={handleReactivateAccount}
                        accountBalances={accountBalances}
                      />
                    </div>
                  </Section>
                )
              })()}

            {/* Categories */}
            {activeSection === 'categories' &&
              (() => {
                // Income | expense categories side by side on large screens; stacked below lg —
                // same layout as accounts/cards above (M-39).
                const incomeCategories = data.categories.filter(
                  (c) => !c.parentId && c.type === 'INCOME'
                )
                const expenseCategories = data.categories.filter(
                  (c) => !c.parentId && c.type === 'EXPENSE'
                )
                return (
                  <Section title={t('settings.categories')}>
                    <div className="grid gap-6 lg:grid-cols-2 items-start">
                      <CategoryColumn
                        label={t('settings.categoryTypeIncome')}
                        categories={incomeCategories}
                        allCategories={data.categories}
                        onAdd={() =>
                          setCategoryModal({ open: true, category: null, defaultType: 'INCOME' })
                        }
                        onSelect={(category) => setCategoryModal({ open: true, category })}
                      />
                      <CategoryColumn
                        label={t('settings.categoryTypeExpense')}
                        categories={expenseCategories}
                        allCategories={data.categories}
                        onAdd={() =>
                          setCategoryModal({ open: true, category: null, defaultType: 'EXPENSE' })
                        }
                        onSelect={(category) => setCategoryModal({ open: true, category })}
                      />
                    </div>
                  </Section>
                )
              })()}

            {/* Tags */}
            {activeSection === 'tags' && (
              <Section title={t('settings.tags')}>
                <div className="flex flex-wrap gap-2 mb-6">
                  {data.tags.length === 0 && (
                    <p className="text-sm text-on-surface/40">{t('common.noData')}</p>
                  )}
                  {data.tags.map((tag) => (
                    <button
                      key={tag.id}
                      onClick={() => setTagModal({ open: true, tag })}
                      className="rounded-full px-4 py-1.5 text-sm font-medium text-white hover:brightness-90 transition-all"
                      style={{ backgroundColor: tag.color }}
                    >
                      #{tag.name}
                    </button>
                  ))}
                </div>
                <button
                  onClick={() => setTagModal({ open: true, tag: null })}
                  className="flex w-full items-center justify-center gap-2 rounded-2xl bg-primary py-3 text-sm font-semibold text-white hover:brightness-110 transition-all active:scale-[0.97]"
                >
                  <Plus size={16} strokeWidth={2.5} />
                  {t('settings.newTag')}
                </button>
              </Section>
            )}

            {/* Vault */}
            {activeSection === 'vault' && (
              <Section title={t('settings.vault')}>
                <div className="space-y-4">
                  <div>
                    <label className="label text-on-surface/40 block mb-1.5">
                      {t('onboarding.name')}
                    </label>
                    <input
                      type="text"
                      value={vaultName}
                      onChange={(e) => setVaultName(e.target.value)}
                      maxLength={40}
                      className="w-full rounded-xl bg-surface-container-high px-4 py-3 text-sm text-on-surface outline-none focus:ring-2 focus:ring-primary/30"
                    />
                  </div>
                  <button
                    onClick={handleSaveVaultName}
                    className="rounded-2xl bg-primary px-6 py-3 text-sm font-semibold text-white hover:brightness-110 transition-all active:scale-[0.97]"
                  >
                    {t('settings.saveVaultName')}
                  </button>

                  {/* M-97: optional — only meaningful once more than one device is in play, but
                      shown unconditionally (same as vault name) rather than gated behind
                      multi-device mode, since naming a device before enabling sync is fine too. */}
                  <div className="pt-2">
                    <label className="label text-on-surface/40 block mb-1.5">
                      {t('settings.deviceName')}
                    </label>
                    <p className="text-xs text-on-surface/40 mb-2">
                      {t('settings.deviceNameHint')}
                    </p>
                    <input
                      type="text"
                      value={deviceName}
                      onChange={(e) => setDeviceNameInput(e.target.value)}
                      placeholder={t('settings.deviceNamePlaceholder')}
                      maxLength={40}
                      className="w-full rounded-xl bg-surface-container-high px-4 py-3 text-sm text-on-surface outline-none focus:ring-2 focus:ring-primary/30"
                    />
                  </div>
                  <button
                    onClick={() => void handleSaveDeviceName()}
                    className="rounded-2xl bg-primary px-6 py-3 text-sm font-semibold text-white hover:brightness-110 transition-all active:scale-[0.97]"
                  >
                    {deviceNameSaved ? t('settings.deviceNameSaved') : t('settings.saveDeviceName')}
                  </button>
                </div>
              </Section>
            )}

            {/* Preferences */}
            {activeSection === 'preferences' && (
              <Section title={t('settings.preferences')}>
                <div className="space-y-3">
                  <SettingRow label={t('settings.language')}>
                    <select
                      value={workspace.locale}
                      onChange={(e) => handleLocaleChange(e.target.value as Locale)}
                      className="appearance-none rounded-xl bg-surface-container-high px-4 py-2.5 text-sm text-on-surface outline-none focus:ring-2 focus:ring-primary/30"
                    >
                      <option value="pt-BR">Português (Brasil)</option>
                      <option value="en-US">English (US)</option>
                    </select>
                  </SettingRow>

                  <SettingRow label={t('settings.currency')}>
                    <select
                      value={workspace.currency}
                      onChange={(e) => setCurrency(e.target.value as Currency)}
                      className="appearance-none rounded-xl bg-surface-container-high px-4 py-2.5 text-sm text-on-surface outline-none focus:ring-2 focus:ring-primary/30"
                    >
                      <option value="BRL">{t('settings.currencyBRL')}</option>
                      <option value="USD">{t('settings.currencyUSD')}</option>
                    </select>
                  </SettingRow>

                  <SettingRow label={t('settings.theme')}>
                    <select
                      value={workspace.theme}
                      onChange={(e) => setTheme(e.target.value as Theme)}
                      className="appearance-none rounded-xl bg-surface-container-high px-4 py-2.5 text-sm text-on-surface outline-none focus:ring-2 focus:ring-primary/30"
                    >
                      <option value="system">{t('settings.themeSystem')}</option>
                      <option value="light">{t('settings.themeLight')}</option>
                      <option value="dark">{t('settings.themeDark')}</option>
                    </select>
                  </SettingRow>

                  <SettingRow label={t('settings.incomeWindowMonths')}>
                    <select
                      value={workspace.incomeWindowMonths}
                      onChange={(e) =>
                        setIncomeWindowMonths(Number(e.target.value) as IncomeWindowMonths)
                      }
                      className="appearance-none rounded-xl bg-surface-container-high px-4 py-2.5 text-sm text-on-surface outline-none focus:ring-2 focus:ring-primary/30"
                    >
                      <option value={3}>{t('health.months', { count: 3 })}</option>
                      <option value={6}>{t('health.months', { count: 6 })}</option>
                      <option value={9}>{t('health.months', { count: 9 })}</option>
                      <option value={12}>{t('health.months', { count: 12 })}</option>
                    </select>
                  </SettingRow>

                  <SettingRow label={t('settings.reserveTargetMonths')}>
                    <select
                      value={workspace.reserveTargetMonths}
                      onChange={(e) =>
                        setReserveTargetMonths(Number(e.target.value) as IncomeWindowMonths)
                      }
                      className="appearance-none rounded-xl bg-surface-container-high px-4 py-2.5 text-sm text-on-surface outline-none focus:ring-2 focus:ring-primary/30"
                    >
                      <option value={3}>{t('health.months', { count: 3 })}</option>
                      <option value={6}>{t('health.months', { count: 6 })}</option>
                      <option value={9}>{t('health.months', { count: 9 })}</option>
                      <option value={12}>{t('health.months', { count: 12 })}</option>
                    </select>
                  </SettingRow>

                  <SettingRow label={t('settings.budgetSortBy')}>
                    <select
                      value={workspace.budgetSortBy}
                      onChange={(e) => setBudgetSortBy(e.target.value as BudgetSortBy)}
                      className="appearance-none rounded-xl bg-surface-container-high px-4 py-2.5 text-sm text-on-surface outline-none focus:ring-2 focus:ring-primary/30"
                    >
                      <option value="createdAt">{t('budgets.sortCreatedAt')}</option>
                      <option value="deadline">{t('budgets.sortDeadline')}</option>
                      <option value="progress">{t('budgets.sortProgress')}</option>
                      <option value="name">{t('budgets.sortName')}</option>
                    </select>
                  </SettingRow>

                  {/* F-30/BX-13: lista de receitas — hoje 1 item (Quadrantes), já iterando
                      sobre um array em vez de JSX fixo (plan/domain/BUDGETS.md §5.9.2) */}
                  {RECIPES.map((recipe) => (
                    <div key={recipe.slug} className="rounded-2xl bg-surface-container px-5 py-4">
                      <div className="flex items-center justify-between gap-3">
                        <div className="min-w-0">
                          <p className="text-sm text-on-surface">{t(recipe.labelKey)}</p>
                          <p className="text-xs text-on-surface/40 mt-0.5">{t(recipe.hintKey)}</p>
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          {recipe.hasConfig && (
                            <Link
                              to={`/settings/recipes/${recipe.slug}`}
                              aria-label={t('budgets.recipeSettings')}
                              className="flex h-8 w-8 items-center justify-center rounded-xl text-on-surface/40 transition-colors hover:bg-surface-container-high hover:text-on-surface"
                            >
                              <SettingsIcon size={16} strokeWidth={1.5} />
                            </Link>
                          )}
                          <button
                            onClick={() => setQuadrantesEnabled(!data?.settings.quadrantesEnabled)}
                            aria-label={t(recipe.labelKey)}
                            aria-pressed={data?.settings.quadrantesEnabled ?? false}
                            className={cn(
                              'relative inline-flex h-6 w-11 shrink-0 rounded-full transition-colors duration-200',
                              data?.settings.quadrantesEnabled
                                ? 'bg-primary'
                                : 'bg-surface-container-high'
                            )}
                          >
                            <span
                              className={cn(
                                'pointer-events-none inline-block h-5 w-5 rounded-full bg-white shadow transition-transform duration-200 mt-0.5',
                                data?.settings.quadrantesEnabled
                                  ? 'translate-x-5'
                                  : 'translate-x-0.5'
                              )}
                            />
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}

                  {/* Audit log retention toggle */}
                  <div className="rounded-2xl bg-surface-container px-5 py-4 space-y-3">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-sm text-on-surface">{t('audit.retentionLabel')}</p>
                        <p className="text-xs text-on-surface/40 mt-0.5">
                          {t('audit.retentionDefault')}
                        </p>
                      </div>
                      <button
                        onClick={handleRetentionToggle}
                        className={cn(
                          'relative inline-flex h-6 w-11 shrink-0 rounded-full transition-colors duration-200',
                          isUnlimited ? 'bg-primary' : 'bg-surface-container-high'
                        )}
                      >
                        <span
                          className={cn(
                            'pointer-events-none inline-block h-5 w-5 rounded-full bg-white shadow transition-transform duration-200 mt-0.5',
                            isUnlimited ? 'translate-x-5' : 'translate-x-0.5'
                          )}
                        />
                      </button>
                    </div>
                    {isUnlimited && (
                      <div className="flex items-start gap-2 rounded-xl bg-tertiary/8 px-3 py-2.5">
                        <AlertTriangle
                          size={14}
                          className="text-tertiary shrink-0 mt-0.5"
                          strokeWidth={2}
                        />
                        <p className="text-xs text-tertiary">{t('audit.retentionHint')}</p>
                      </div>
                    )}
                  </div>

                  {/* Bug report */}
                  <div className="rounded-2xl bg-surface-container px-5 py-4">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-sm text-on-surface">{t('bugReport.title')}</p>
                        <p className="mt-0.5 text-xs text-on-surface/40">
                          {t('bugReport.settingsHint')}
                        </p>
                      </div>
                      <button
                        onClick={() => setBugReportOpen(true)}
                        className="rounded-xl px-3 py-1.5 text-xs font-semibold text-on-surface hover:bg-surface-container-high"
                      >
                        {t('bugReport.openButton')}
                      </button>
                    </div>
                  </div>
                </div>
              </Section>
            )}

            {/* Backup & Sync */}
            {activeSection === 'backup' && (
              <Section title={t('settings.backupManualTitle')}>
                <div className="space-y-6">
                  {/* ── Backup manual — exportar/importar um único arquivo .db ─ */}
                  <div className="rounded-2xl bg-surface-container p-5 space-y-3">
                    <p className="text-sm text-on-surface/60">{t('settings.manualBackupDesc')}</p>
                    <button
                      onClick={() => void handleExportDb()}
                      className="flex w-full items-center justify-center gap-2 rounded-xl bg-primary py-2.5 text-sm font-semibold text-on-primary hover:opacity-90 transition-opacity"
                    >
                      <Download size={14} strokeWidth={2} />
                      {t('settings.exportDb')}
                    </button>
                    <input
                      ref={manualImportInputRef}
                      type="file"
                      accept=".db"
                      className="hidden"
                      onChange={(e) => {
                        const file = e.target.files?.[0]
                        if (file) handleManualImportFileSelected(file)
                        e.target.value = ''
                      }}
                    />
                    {pendingManualImport ? (
                      <div className="flex items-center justify-between gap-3 rounded-xl bg-tertiary/10 px-4 py-3 text-xs text-tertiary">
                        <span>{t('settings.backupRestoreConfirm')}</span>
                        <div className="flex shrink-0 gap-2">
                          <button
                            onClick={() => void handleConfirmManualImport()}
                            className="rounded-md bg-tertiary/15 px-2.5 py-1 font-semibold hover:bg-tertiary/25 transition-colors"
                          >
                            {t('settings.manualImportConfirm')}
                          </button>
                          <button
                            onClick={() => setPendingManualImport(null)}
                            className="rounded-md px-2.5 py-1 font-semibold hover:bg-tertiary/10 transition-colors"
                          >
                            {t('settings.manualImportCancel')}
                          </button>
                        </div>
                      </div>
                    ) : (
                      <button
                        onClick={() => manualImportInputRef.current?.click()}
                        className="flex w-full items-center justify-center gap-2 rounded-xl bg-surface-container-low py-2.5 text-sm font-semibold text-on-surface/60 hover:bg-surface-container-high transition-colors"
                      >
                        <Upload size={14} strokeWidth={2} />
                        {t('settings.importDb')}
                      </button>
                    )}
                    {importResult?.status === 'error' && (
                      <p className="text-xs text-tertiary">{importResult.message}</p>
                    )}
                    {importResult?.status === 'success' && (
                      <Toast
                        message={t('settings.importSuccess')}
                        onDismiss={() => setImportResult(null)}
                      />
                    )}
                  </div>

                  <div>
                    <hr className="mb-6 border-t border-surface-container-high" />
                    <p className="text-base font-semibold text-on-surface">
                      {t('settings.syncSectionTitle')}
                    </p>
                  </div>

                  {/* ── Nível 1 — Backup neste computador ───────────────────── */}
                  <div>
                    <LevelHeader
                      n={1}
                      title={t('settings.level1Title')}
                      subtitle={t('settings.level1Subtitle')}
                    />
                    <div className="rounded-2xl bg-surface-container p-5 space-y-4">
                      <p className="text-sm text-on-surface/60">{t('settings.backupLocalDesc')}</p>

                      {backupDir ? (
                        <div className="space-y-3">
                          <div className="flex items-center gap-3 rounded-xl bg-surface-container-low px-4 py-3">
                            <FolderOpen
                              size={16}
                              strokeWidth={1.5}
                              className="text-primary shrink-0"
                            />
                            <span className="flex-1 text-sm font-medium text-on-surface truncate">
                              {backupDir.name}
                            </span>
                            <button
                              onClick={() => void handleRemoveBackupDir()}
                              className="text-xs text-tertiary hover:underline shrink-0"
                            >
                              {t('settings.backupRemove')}
                            </button>
                          </div>
                          <button
                            onClick={() => void handleSyncNow()}
                            disabled={syncState === 'syncing'}
                            className="flex w-full items-center justify-center gap-2 rounded-xl bg-primary py-2.5 text-sm font-semibold text-on-primary hover:opacity-90 transition-opacity disabled:opacity-60"
                          >
                            <RefreshCw
                              size={14}
                              strokeWidth={2}
                              className={cn(syncState === 'syncing' && 'animate-spin')}
                            />
                            {t('settings.backupSyncNow')}
                          </button>
                          {syncState === 'error' && (
                            <p className="text-xs text-tertiary">{t('settings.backupSyncError')}</p>
                          )}
                          {backupLastSaved && (
                            <p className="text-xs text-on-surface/40">
                              {t('settings.backupLastSaved')}{' '}
                              {new Date(backupLastSaved).toLocaleString()}
                            </p>
                          )}
                          {syncState === 'done' && (
                            <Toast
                              message={t('settings.backupSyncDone')}
                              onDismiss={() => setSyncState('idle')}
                            />
                          )}
                          <button
                            onClick={() => void handleRestoreFromBackupDir()}
                            className={cn(
                              'flex w-full items-center justify-center gap-2 rounded-xl py-2.5 text-sm font-semibold transition-colors',
                              confirmFolderRestore
                                ? 'bg-tertiary/10 text-tertiary hover:bg-tertiary/20'
                                : 'bg-surface-container-low text-on-surface/60 hover:bg-surface-container-high'
                            )}
                          >
                            <Upload size={14} strokeWidth={2} />
                            {confirmFolderRestore
                              ? t('settings.backupRestoreConfirm')
                              : t('settings.backupRestoreFolder')}
                          </button>
                        </div>
                      ) : (
                        <button
                          onClick={() => void handleConfigureBackupDir()}
                          className="flex w-full items-center justify-center gap-2 rounded-xl bg-primary py-2.5 text-sm font-semibold text-on-primary hover:opacity-90 transition-opacity"
                        >
                          <FolderOpen size={15} strokeWidth={2} />
                          {t('settings.backupConfigure')}
                        </button>
                      )}

                      <button
                        onClick={() => void navigate('/docs/backup-local')}
                        className="flex items-center gap-1.5 text-xs text-primary hover:underline"
                      >
                        <ExternalLink size={12} strokeWidth={2} />
                        {t('settings.backupLearnMore')}
                      </button>
                    </div>
                  </div>

                  {/* ── Nível 2 — Sincronizar entre dispositivos ────────────── */}
                  <div>
                    <LevelHeader
                      n={2}
                      title={t('settings.level2Title')}
                      subtitle={t('settings.level2Subtitle')}
                    />
                    <div
                      role="radiogroup"
                      aria-label={t('settings.level2Title')}
                      className="space-y-3"
                    >
                      <SyncModeCard
                        selected={activeSyncMode === 'none'}
                        icon={<Laptop size={16} strokeWidth={1.5} className="text-on-surface/50" />}
                        title={t('settings.syncModeNoneTitle')}
                        description={t('settings.syncModeNoneDesc')}
                        onClick={() => void handleSelectSyncMode('none')}
                      />

                      <SyncModeCard
                        selected={activeSyncMode === 'folder'}
                        disabled={activeSyncMode !== 'folder' && !backupDir}
                        icon={
                          <HardDrive size={16} strokeWidth={1.5} className="text-on-surface/50" />
                        }
                        title={t('settings.syncModeFolderTitle')}
                        description={
                          activeSyncMode !== 'folder' && !backupDir
                            ? t('settings.multiDeviceRequiresFolder')
                            : t('settings.syncModeFolderDesc')
                        }
                        badge={t('settings.syncModeBadgeDesktop')}
                        onClick={() => void handleSelectSyncMode('folder')}
                      >
                        <div className="space-y-3">
                          <p className="text-xs text-on-surface/40">
                            {t('settings.multiDeviceFolderHint')}
                          </p>
                          <button
                            onClick={() => void handleMultiDeviceSyncNow()}
                            disabled={syncStatus === 'syncing'}
                            className="flex w-full items-center justify-center gap-2 rounded-xl bg-surface-container-low py-2.5 text-sm font-semibold text-on-surface hover:bg-surface-container-high transition-colors disabled:opacity-60"
                          >
                            <RefreshCw
                              size={14}
                              strokeWidth={2}
                              className={cn(syncStatus === 'syncing' && 'animate-spin')}
                            />
                            {t('settings.multiDeviceSyncNow')}
                          </button>

                          <div className="flex items-center justify-between gap-3">
                            <label
                              htmlFor="multiDevicePollInterval"
                              className="text-xs text-on-surface/60"
                            >
                              {t('settings.multiDevicePollIntervalLabel')}
                            </label>
                            <select
                              id="multiDevicePollInterval"
                              value={pollIntervalMinutes}
                              onChange={(e) =>
                                handlePollIntervalChange(
                                  Number(e.target.value) as SyncPollIntervalMinutes
                                )
                              }
                              className="rounded-lg bg-surface-container-low px-2.5 py-1.5 text-xs font-medium text-on-surface outline-none"
                            >
                              {SYNC_POLL_INTERVAL_OPTIONS_MINUTES.map((minutes) => (
                                <option key={minutes} value={minutes}>
                                  {formatPollInterval(minutes)}
                                </option>
                              ))}
                            </select>
                          </div>

                          {syncStatus === 'offline' && (
                            <p className="text-xs text-tertiary">
                              {t('settings.multiDeviceStatusOffline')}
                            </p>
                          )}
                          {syncStatus === 'error' && (
                            <p className="text-xs text-tertiary">
                              {t('settings.multiDeviceStatusError')}
                            </p>
                          )}
                          {lastSyncedAt && (
                            <p className="text-xs text-on-surface/40">
                              {t('settings.multiDeviceLastSynced')}{' '}
                              {new Date(lastSyncedAt).toLocaleString()}
                            </p>
                          )}

                          <div className="space-y-2">
                            {selfDeviceId && (
                              <div className="flex items-center gap-3 rounded-xl bg-surface-container-low px-4 py-3">
                                <HardDrive
                                  size={16}
                                  strokeWidth={1.5}
                                  className="text-primary shrink-0"
                                />
                                <span className="flex-1 truncate text-sm font-medium text-on-surface">
                                  {deviceLabel(selfDeviceId)} —{' '}
                                  {t('settings.multiDeviceThisDevice')}
                                </span>
                              </div>
                            )}
                            {deviceList.length === 0 && (
                              <p className="text-xs text-on-surface/40">
                                {t('settings.multiDeviceNoPeers')}
                              </p>
                            )}
                            {deviceList.map((peer) => {
                              const stale = isStaleDevice(peer.lastModified)
                              return (
                                <div
                                  key={peer.deviceId}
                                  className="flex items-center gap-3 rounded-xl bg-surface-container-low px-4 py-3"
                                >
                                  <HardDrive
                                    size={16}
                                    strokeWidth={1.5}
                                    className="text-on-surface/40 shrink-0"
                                  />
                                  <div className="min-w-0 flex-1">
                                    <p className="truncate text-sm font-medium text-on-surface">
                                      {deviceLabel(peer.deviceId)}
                                      {stale && (
                                        <span className="ml-2 text-xs text-tertiary">
                                          {t('settings.multiDeviceStale')}
                                        </span>
                                      )}
                                    </p>
                                    <p className="text-xs text-on-surface/40">
                                      {new Date(peer.lastModified).toLocaleString()}
                                    </p>
                                  </div>
                                  <button
                                    onClick={() => void handleRemoveDevice(peer.deviceId)}
                                    className="shrink-0 text-xs text-tertiary hover:underline"
                                  >
                                    {t('settings.multiDeviceRemoveDevice')}
                                  </button>
                                </div>
                              )
                            })}
                          </div>
                        </div>
                      </SyncModeCard>

                      <SyncModeCard
                        selected={activeSyncMode === 'google'}
                        disabled={!isGoogleSyncConfigured()}
                        icon={<Cloud size={16} strokeWidth={1.5} className="text-on-surface/50" />}
                        title="Google Drive"
                        description={
                          !isGoogleSyncConfigured()
                            ? t('settings.backupCloudComingSoon')
                            : t('settings.syncModeGoogleDesc')
                        }
                        badge={
                          isGoogleSyncConfigured() ? t('settings.syncModeBadgeMobile') : undefined
                        }
                        onClick={() => void handleSelectSyncMode('google')}
                      >
                        <div className="space-y-3">
                          <div className="flex items-center gap-3 rounded-xl bg-surface-container-low px-4 py-3">
                            <Cloud size={16} strokeWidth={1.5} className="text-primary shrink-0" />
                            <span className="flex-1 truncate text-sm font-medium text-on-surface">
                              {t('settings.googleConnected')}
                              {googleEmail && ` (${googleEmail})`}
                            </span>
                            <button
                              onClick={() => void handleDisconnectGoogle()}
                              className="text-xs text-tertiary hover:underline shrink-0"
                            >
                              {t('settings.googleDisconnect')}
                            </button>
                          </div>
                          <button
                            onClick={() => void handleGoogleSyncNow()}
                            disabled={syncStatus === 'syncing'}
                            className="flex w-full items-center justify-center gap-2 rounded-xl bg-surface-container-low py-2.5 text-sm font-semibold text-on-surface hover:bg-surface-container-high transition-colors disabled:opacity-60"
                          >
                            <RefreshCw
                              size={14}
                              strokeWidth={2}
                              className={cn(syncStatus === 'syncing' && 'animate-spin')}
                            />
                            {t('settings.multiDeviceSyncNow')}
                          </button>
                          {syncStatus === 'offline' && (
                            <p className="text-xs text-tertiary">
                              {t('settings.googleStatusOffline')}
                            </p>
                          )}
                          {syncStatus === 'error' && (
                            <p className="text-xs text-tertiary">
                              {t('settings.googleStatusError')}
                            </p>
                          )}
                          {lastSyncedAt && (
                            <p className="text-xs text-on-surface/40">
                              {t('settings.multiDeviceLastSynced')}{' '}
                              {new Date(lastSyncedAt).toLocaleString()}
                            </p>
                          )}
                        </div>
                      </SyncModeCard>

                      {confirmSwitchTarget && (
                        <div className="flex items-center justify-between gap-3 rounded-xl bg-tertiary/10 px-4 py-3 text-xs text-tertiary">
                          <span>{t('settings.syncModeConfirmSwitchFromGoogle')}</span>
                          <div className="flex shrink-0 gap-2">
                            <button
                              onClick={() => void handleSelectSyncMode(confirmSwitchTarget)}
                              className="rounded-md bg-tertiary/15 px-2.5 py-1 font-semibold hover:bg-tertiary/25 transition-colors"
                            >
                              {t('settings.syncModeConfirmButton')}
                            </button>
                            <button
                              onClick={() => setConfirmSwitchTarget(null)}
                              className="rounded-md px-2.5 py-1 font-semibold hover:bg-tertiary/10 transition-colors"
                            >
                              {t('settings.syncModeCancelButton')}
                            </button>
                          </div>
                        </div>
                      )}
                      {googleOAuthError && (
                        <p className="text-xs text-tertiary">{googleOAuthError}</p>
                      )}

                      <button
                        onClick={() => void navigate('/docs/cloud-sync')}
                        className="flex items-center gap-1.5 text-xs text-primary hover:underline"
                      >
                        <ExternalLink size={12} strokeWidth={2} />
                        {t('settings.backupLearnMore')}
                      </button>
                    </div>
                  </div>
                </div>
              </Section>
            )}

            {/* Modification history */}
            {activeSection === 'history' && (
              <Section title={t('audit.title')} subtitle={t('audit.subtitle')}>
                {auditLog.length === 0 ? (
                  <div className="rounded-2xl bg-surface-container py-12 text-center">
                    <History
                      size={32}
                      className="mx-auto text-on-surface/20 mb-3"
                      strokeWidth={1}
                    />
                    <p className="text-sm text-on-surface/40">{t('audit.noEntries')}</p>
                  </div>
                ) : (
                  <div className="space-y-6">
                    {Array.from(auditGroups.entries()).map(([dateKey, entries]) => (
                      <div key={dateKey}>
                        <p className="label text-xs font-semibold text-on-surface/40 uppercase mb-2">
                          {dateGroupLabel(dateKey)}
                        </p>
                        <div className="rounded-2xl bg-surface-container overflow-hidden">
                          {entries.map((entry, i) => (
                            <div
                              key={entry.id}
                              className={cn(
                                'flex items-center gap-3 px-5 py-3.5',
                                i < entries.length - 1 && 'border-b border-surface-container-low'
                              )}
                            >
                              <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-surface-container-low">
                                {ACTION_ICON[entry.action]}
                              </div>
                              <div className="flex-1 min-w-0">
                                <p className="text-sm text-on-surface truncate">{entry.summary}</p>
                                {/* M-96: absent on entries from before this field existed — no
                                    subtitle line for those, not "dispositivo desconhecido". */}
                                {entry.deviceId && (
                                  <p className="text-xs text-on-surface/30 truncate">
                                    {entry.deviceId === selfDeviceId
                                      ? t('settings.multiDeviceThisDevice')
                                      : deviceLabel(entry.deviceId)}
                                  </p>
                                )}
                              </div>
                              <span
                                className="text-xs text-on-surface/30 shrink-0"
                                title={new Date(entry.timestamp).toLocaleString(i18n.language, {
                                  dateStyle: 'long',
                                  timeStyle: 'short',
                                })}
                              >
                                {relativeTime(entry.timestamp)}
                              </span>
                            </div>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </Section>
            )}
          </div>
        </div>
      </div>

      {/* ── Add / Edit Account Modal ─────────────────────────────────────────── */}
      {modal.open && (
        <AddAccountModal
          account={modal.account}
          defaultType={modal.defaultType}
          allowedTypes={modal.allowedTypes}
          onSave={handleSaveAccount}
          onDelete={handleDeleteAccount}
          onClose={() => setModal({ open: false })}
        />
      )}

      {/* ── Add / Edit Category Modal ────────────────────────────────────────── */}
      {categoryModal.open && (
        <AddCategoryModal
          category={categoryModal.category}
          defaultType={categoryModal.defaultType}
          topLevelCategories={data.categories.filter((c) => !c.parentId)}
          defaultColor={TAG_COLORS[data.categories.length % TAG_COLORS.length]}
          onSave={handleSaveCategory}
          onDelete={handleDeleteCategory}
          onClose={() => setCategoryModal({ open: false })}
        />
      )}

      {/* ── Add / Edit Tag Modal ─────────────────────────────────────────────── */}
      {tagModal.open && (
        <AddTagModal
          tag={tagModal.tag}
          onSave={handleSaveTag}
          onDelete={handleDeleteTag}
          onClose={() => setTagModal({ open: false })}
        />
      )}

      {/* ── Bug Report Dialog ────────────────────────────────────────────────── */}
      <BugReportDialog isOpen={bugReportOpen} onClose={() => setBugReportOpen(false)} />
    </>
  )
}

// ─── AddAccountModal ──────────────────────────────────────────────────────────

function AddAccountModal({
  account,
  defaultType = 'RETAIL',
  allowedTypes,
  onSave,
  onDelete,
  onClose,
}: {
  account: Account | null
  defaultType?: AccountType
  // M-83: restricts the type dropdown to the scope the modal was opened from (Contas e Cartões
  // vs. Ativos e Passivos). Undefined (the edit-mode default) shows every type.
  allowedTypes?: AccountType[]
  onSave: (
    name: string,
    type: AccountType,
    includeInBalance: boolean,
    initialBalance: number,
    creditMetadata?: CreditMetadata,
    issuerIcon?: string,
    archived?: boolean,
    loanMetadata?: LoanMetadata,
    reserveMetadata?: ReserveMetadata
  ) => void
  onDelete: (id: string) => void
  onClose: () => void
}) {
  const { t } = useTranslation()
  const isEdit = account !== null

  const [name, setName] = useState(account?.name ?? '')
  const [type, setType] = useState<AccountType>(account?.type ?? defaultType)
  // CC-11: CREDIT accounts default to excluded from balance; respect saved value in edit mode
  // HE-05: LOAN accounts behave like CREDIT here — they aren't liquid funds.
  const [includeInBalance, setIncludeInBalance] = useState(
    account?.includeInBalance ?? (defaultType === 'CREDIT' || defaultType === 'LOAN' ? false : true)
  )
  const [confirmDelete, setConfirmDelete] = useState(false)
  // M-42: "Ativa" toggle — default to active for new accounts; respect saved value in edit mode
  const [archived, setArchived] = useState(account?.archived ?? false)
  // M-23: issuer icon — no longer editable in the modal (simplified form); preserved as-is for
  // existing accounts (edit mode), always 'generic' (no branding) for accounts created from now on.
  const [issuerIcon] = useState<string>(account?.issuerIcon ?? 'generic')
  // M-33: initial balance — only for non-CREDIT accounts; pre-filled from account.balance in edit mode
  const [initialBalance, setInitialBalance] = useState<string>(
    account && account.type !== 'CREDIT' && account.balance !== 0 ? String(account.balance) : ''
  )

  // ── Credit metadata state ──────────────────────────────────────────────────
  const [creditLimit, setCreditLimit] = useState<string>(
    account?.creditMetadata?.limit !== undefined ? String(account.creditMetadata.limit) : ''
  )
  const [closingDay, setClosingDay] = useState<string>(
    account?.creditMetadata?.closingDay !== undefined
      ? String(account.creditMetadata.closingDay)
      : ''
  )
  const [dueDay, setDueDay] = useState<string>(
    account?.creditMetadata?.dueDay !== undefined ? String(account.creditMetadata.dueDay) : ''
  )

  // ── Loan metadata state (HE-05) ────────────────────────────────────────────
  const [outstandingBalance, setOutstandingBalance] = useState<string>(
    account?.loanMetadata?.outstandingBalance !== undefined
      ? String(account.loanMetadata.outstandingBalance)
      : ''
  )
  const [monthlyPayment, setMonthlyPayment] = useState<string>(
    account?.loanMetadata?.monthlyPayment !== undefined
      ? String(account.loanMetadata.monthlyPayment)
      : ''
  )
  const [remainingInstallments, setRemainingInstallments] = useState<string>(
    account?.loanMetadata?.remainingInstallments !== undefined
      ? String(account.loanMetadata.remainingInstallments)
      : ''
  )
  const [interestRate, setInterestRate] = useState<string>(
    account?.loanMetadata?.interestRate !== undefined
      ? String(account.loanMetadata.interestRate)
      : ''
  )

  // ── Reserve metadata state (HE-14) ─────────────────────────────────────────
  const [isReserve, setIsReserve] = useState<boolean>(account?.reserveMetadata !== undefined)

  function handleTypeSelect(selected: AccountType) {
    setType(selected)
    // CC-11/HE-05: auto-deselect "include in balance" for CREDIT and LOAN accounts
    if (selected === 'CREDIT' || selected === 'LOAN') {
      setIncludeInBalance(false)
    } else {
      // Restore default for other types when switching (only on create)
      if (!isEdit) setIncludeInBalance(true)
      // M-34: issuerIcon (institution) applies to all types, so it is kept across type changes.
    }
    // HE-14: reserveMetadata only makes sense for RETAIL/SAVINGS — clear it otherwise.
    if (!RESERVE_ELIGIBLE_TYPES.includes(selected)) setIsReserve(false)
  }

  function handleSave() {
    const trimmed = name.trim()
    if (!trimmed) return

    // M-33: parse initial balance; CREDIT/LOAN accounts always use 0 (tracked via metadata).
    // B-12: the field is now free text (inputMode=decimal), so accept a comma decimal separator.
    const resolvedInitialBalance =
      type !== 'CREDIT' && type !== 'LOAN' ? parseFloat(initialBalance.replace(',', '.')) || 0 : 0

    let creditMetadata: CreditMetadata | undefined
    if (type === 'CREDIT') {
      const limit = parseFloat(creditLimit.replace(',', '.')) || 0 // B-12: accept comma decimal
      const closing = parseInt(closingDay, 10)
      const due = parseInt(dueDay, 10)
      if (
        !Number.isNaN(closing) &&
        closing >= 1 &&
        closing <= 31 &&
        !Number.isNaN(due) &&
        due >= 1 &&
        due <= 31
      ) {
        creditMetadata = { limit, closingDay: closing, dueDay: due }
      }
    }

    // HE-05: loanMetadata — outstandingBalance is user-maintained (mirrors Valuation pattern).
    let loanMetadata: LoanMetadata | undefined
    if (type === 'LOAN') {
      const outstanding = parseFloat(outstandingBalance.replace(',', '.')) || 0
      const payment = parseFloat(monthlyPayment.replace(',', '.')) || 0
      const remaining = parseInt(remainingInstallments, 10)
      const rate = parseFloat(interestRate.replace(',', '.'))
      loanMetadata = {
        outstandingBalance: outstanding,
        monthlyPayment: payment,
        remainingInstallments: Number.isNaN(remaining) ? 0 : remaining,
        ...(interestRate.trim() && !Number.isNaN(rate) ? { interestRate: rate } : {}),
      }
    }

    // M-34: institution branding applies to every account type; 'generic' means "no institution".
    const resolvedIssuerIcon = issuerIcon !== 'generic' ? issuerIcon : undefined

    // HE-14: reserveMetadata — presence is the signal, no fields in v1.
    const reserveMetadata: ReserveMetadata | undefined =
      RESERVE_ELIGIBLE_TYPES.includes(type) && isReserve ? {} : undefined

    onSave(
      trimmed,
      type,
      includeInBalance,
      resolvedInitialBalance,
      creditMetadata,
      resolvedIssuerIcon,
      archived,
      loanMetadata,
      reserveMetadata
    )
  }

  function handleDelete() {
    if (!account) return
    if (!confirmDelete) {
      setConfirmDelete(true)
      return
    }
    onDelete(account.id)
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 px-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose()
      }}
    >
      <div className="w-full max-w-sm rounded-3xl bg-surface-container-low p-6 shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between mb-5">
          <h2 className="text-base font-semibold text-on-surface">
            {isEdit
              ? type === 'CREDIT'
                ? t('settings.editCard')
                : t('settings.editAccount')
              : type === 'CREDIT'
                ? t('settings.addCard')
                : t('settings.addAccount')}
          </h2>
          <button
            onClick={onClose}
            className="flex h-8 w-8 items-center justify-center rounded-full hover:bg-surface-container-low transition-colors text-on-surface/40"
          >
            <X size={16} strokeWidth={2} />
          </button>
        </div>

        {/* Account Name */}
        <div className="mb-5">
          <label className="block text-[11px] font-semibold uppercase tracking-widest text-on-surface/40 mb-2">
            {t('settings.accountName')}
          </label>
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') handleSave()
            }}
            placeholder={t('settings.accountNamePlaceholder')}
            className="w-full rounded-xl bg-surface-container-high px-4 py-3 text-sm text-on-surface outline-none focus:ring-2 focus:ring-primary/30"
            autoFocus
          />
        </div>

        {/* Account type */}
        <div className="mb-5">
          <label className="block text-[11px] font-semibold uppercase tracking-widest text-on-surface/40 mb-3">
            {t('settings.accountType')}
          </label>
          <select
            value={type}
            onChange={(e) => handleTypeSelect(e.target.value as AccountType)}
            className="w-full appearance-none rounded-xl bg-surface-container-high px-4 py-3 text-sm text-on-surface outline-none focus:ring-2 focus:ring-primary/30"
          >
            {ACCOUNT_TYPES.filter(({ type: t_ }) => !allowedTypes || allowedTypes.includes(t_)).map(
              ({ type: t_ }) => (
                <option key={t_} value={t_}>
                  {t(`accounts.${t_.toLowerCase()}`)}
                </option>
              )
            )}
          </select>

          {/* M-33/HE-05: Initial balance — shown only for non-CREDIT, non-LOAN accounts */}
          {type !== 'CREDIT' && type !== 'LOAN' && (
            <div className="mt-4">
              <label className="block text-[11px] font-semibold uppercase tracking-widest text-on-surface/40 mb-2">
                {t('accounts.initialBalance')}
              </label>
              <input
                type="text"
                inputMode="decimal"
                value={initialBalance}
                onChange={(e) => setInitialBalance(e.target.value)}
                placeholder="R$ 0,00"
                className="w-full rounded-xl bg-surface-container-high px-4 py-3 text-sm text-on-surface outline-none focus:ring-2 focus:ring-primary/30"
              />
            </div>
          )}

          {/* Credit metadata fields — shown only when type === CREDIT */}
          {type === 'CREDIT' && (
            <div className="mt-4 space-y-3">
              <div>
                <label className="block text-[11px] font-semibold uppercase tracking-widest text-on-surface/40 mb-2">
                  {t('accounts.creditLimit')}
                </label>
                <input
                  type="text"
                  inputMode="decimal"
                  value={creditLimit}
                  onChange={(e) => setCreditLimit(e.target.value)}
                  placeholder="R$ 0,00"
                  className="w-full rounded-xl bg-surface-container-high px-4 py-3 text-sm text-on-surface outline-none focus:ring-2 focus:ring-primary/30"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-semibold uppercase tracking-widest text-on-surface/40 mb-2">
                    {t('accounts.closingDay')}
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={31}
                    step={1}
                    value={closingDay}
                    onChange={(e) => setClosingDay(e.target.value)}
                    placeholder="1–31"
                    className="w-full rounded-xl bg-surface-container-high px-4 py-3 text-sm text-on-surface outline-none focus:ring-2 focus:ring-primary/30"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold uppercase tracking-widest text-on-surface/40 mb-2">
                    {t('accounts.dueDay')}
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={31}
                    step={1}
                    value={dueDay}
                    onChange={(e) => setDueDay(e.target.value)}
                    placeholder="1–31"
                    className="w-full rounded-xl bg-surface-container-high px-4 py-3 text-sm text-on-surface outline-none focus:ring-2 focus:ring-primary/30"
                  />
                </div>
              </div>
            </div>
          )}

          {/* Loan metadata fields (HE-05) — shown only when type === LOAN */}
          {type === 'LOAN' && (
            <div className="mt-4 space-y-3">
              <div>
                <label className="block text-[11px] font-semibold uppercase tracking-widest text-on-surface/40 mb-2">
                  {t('accounts.outstandingBalance')}
                </label>
                <input
                  type="text"
                  inputMode="decimal"
                  value={outstandingBalance}
                  onChange={(e) => setOutstandingBalance(e.target.value)}
                  placeholder="R$ 0,00"
                  className="w-full rounded-xl bg-surface-container-high px-4 py-3 text-sm text-on-surface outline-none focus:ring-2 focus:ring-primary/30"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-semibold uppercase tracking-widest text-on-surface/40 mb-2">
                    {t('accounts.monthlyPayment')}
                  </label>
                  <input
                    type="text"
                    inputMode="decimal"
                    value={monthlyPayment}
                    onChange={(e) => setMonthlyPayment(e.target.value)}
                    placeholder="R$ 0,00"
                    className="w-full rounded-xl bg-surface-container-high px-4 py-3 text-sm text-on-surface outline-none focus:ring-2 focus:ring-primary/30"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold uppercase tracking-widest text-on-surface/40 mb-2">
                    {t('accounts.remainingInstallments')}
                  </label>
                  <input
                    type="number"
                    min={0}
                    step={1}
                    value={remainingInstallments}
                    onChange={(e) => setRemainingInstallments(e.target.value)}
                    placeholder="0"
                    className="w-full rounded-xl bg-surface-container-high px-4 py-3 text-sm text-on-surface outline-none focus:ring-2 focus:ring-primary/30"
                  />
                </div>
              </div>
              <div>
                <label className="block text-[11px] font-semibold uppercase tracking-widest text-on-surface/40 mb-2">
                  {t('accounts.interestRate')}
                </label>
                <input
                  type="text"
                  inputMode="decimal"
                  value={interestRate}
                  onChange={(e) => setInterestRate(e.target.value)}
                  placeholder="0,00%"
                  className="w-full rounded-xl bg-surface-container-high px-4 py-3 text-sm text-on-surface outline-none focus:ring-2 focus:ring-primary/30"
                />
              </div>
            </div>
          )}

          {/* Reserve metadata toggle (HE-14) — shown only for RETAIL/SAVINGS accounts */}
          {RESERVE_ELIGIBLE_TYPES.includes(type) && (
            <div className="mt-4 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Umbrella size={14} strokeWidth={1.5} className="text-on-surface/40" />
                <span className="text-sm text-on-surface/70">{t('accounts.emergencyReserve')}</span>
              </div>
              <button
                onClick={() => setIsReserve((v) => !v)}
                className={cn(
                  'relative inline-flex h-6 w-11 shrink-0 rounded-full transition-colors duration-200',
                  isReserve ? 'bg-primary' : 'bg-surface-container-high'
                )}
              >
                <span
                  className={cn(
                    'pointer-events-none inline-block h-5 w-5 rounded-full bg-white shadow transition-transform duration-200 mt-0.5',
                    isReserve ? 'translate-x-5' : 'translate-x-0.5'
                  )}
                />
              </button>
            </div>
          )}
        </div>

        {/* Include in balance toggle — hidden for CREDIT and LOAN accounts (HE-05) */}
        {type !== 'CREDIT' && type !== 'LOAN' && (
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center gap-2">
              <span className="text-sm text-on-surface/70">{t('settings.includeInBalance')}</span>
            </div>
            <button
              onClick={() => setIncludeInBalance((v) => !v)}
              className={cn(
                'relative inline-flex h-6 w-11 shrink-0 rounded-full transition-colors duration-200',
                includeInBalance ? 'bg-primary' : 'bg-surface-container-high'
              )}
            >
              <span
                className={cn(
                  'pointer-events-none inline-block h-5 w-5 rounded-full bg-white shadow transition-transform duration-200 mt-0.5',
                  includeInBalance ? 'translate-x-5' : 'translate-x-0.5'
                )}
              />
            </button>
          </div>
        )}

        {/* M-42: Active toggle — archiving hides the account from selectors/lists without
            affecting balances/totals */}
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-2">
            <span className="text-sm text-on-surface/70">{t('accounts.active')}</span>
          </div>
          <button
            aria-label={t('accounts.active')}
            onClick={() => setArchived((v) => !v)}
            className={cn(
              'relative inline-flex h-6 w-11 shrink-0 rounded-full transition-colors duration-200',
              !archived ? 'bg-primary' : 'bg-surface-container-high'
            )}
          >
            <span
              className={cn(
                'pointer-events-none inline-block h-5 w-5 rounded-full bg-white shadow transition-transform duration-200 mt-0.5',
                !archived ? 'translate-x-5' : 'translate-x-0.5'
              )}
            />
          </button>
        </div>

        {/* Actions */}
        <button
          onClick={handleSave}
          disabled={!name.trim()}
          className="mb-2 flex w-full items-center justify-center rounded-2xl bg-primary py-3 text-sm font-semibold text-white hover:brightness-110 transition-all active:scale-[0.97] disabled:opacity-40 disabled:cursor-not-allowed"
        >
          {type === 'CREDIT' ? t('settings.saveCard') : t('settings.saveAccount')}
        </button>
        <button
          onClick={onClose}
          className="flex w-full items-center justify-center rounded-2xl bg-surface-container-low py-3 text-sm font-semibold text-on-surface/70 hover:bg-surface-container-high transition-all"
        >
          {t('common.cancel')}
        </button>

        {/* Delete (edit mode only) */}
        {isEdit && (
          <button
            onClick={handleDelete}
            className={cn(
              'mt-4 flex w-full items-center justify-center text-sm font-semibold transition-colors',
              confirmDelete ? 'text-tertiary underline' : 'text-tertiary/60 hover:text-tertiary'
            )}
          >
            {confirmDelete
              ? `Confirmar exclusão de "${account.name}"`
              : t('settings.deleteAccount')}
          </button>
        )}
      </div>
    </div>
  )
}

// ─── AddTagModal ──────────────────────────────────────────────────────────────

function AddTagModal({
  tag,
  onSave,
  onDelete,
  onClose,
}: {
  tag: Tag | null
  onSave: (name: string, color: string) => void
  onDelete: (id: string) => void
  onClose: () => void
}) {
  const { t } = useTranslation()
  const isEdit = tag !== null

  const [name, setName] = useState(tag?.name ?? '')
  const [color, setColor] = useState(tag?.color ?? TAG_COLORS[0])
  const [confirmDelete, setConfirmDelete] = useState(false)

  function handleSave() {
    const trimmed = name.trim()
    if (!trimmed) return
    onSave(trimmed, color)
  }

  function handleDelete() {
    if (!tag) return
    if (!confirmDelete) {
      setConfirmDelete(true)
      return
    }
    onDelete(tag.id)
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 px-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose()
      }}
    >
      <div className="w-full max-w-sm rounded-3xl bg-surface-container-low p-6 shadow-2xl">
        {/* Header */}
        <div className="flex items-start justify-between mb-5">
          <div>
            <h2 className="text-base font-semibold text-on-surface">
              {isEdit ? t('settings.editTag') : t('settings.addTag')}
            </h2>
            <p className="text-[10px] font-bold uppercase tracking-widest text-on-surface/30 mt-0.5">
              {t('settings.newTag')}
            </p>
          </div>
          <button
            onClick={onClose}
            className="flex h-8 w-8 items-center justify-center rounded-full hover:bg-surface-container-low transition-colors text-on-surface/40"
          >
            <X size={16} strokeWidth={2} />
          </button>
        </div>

        {/* Tag Name */}
        <div className="mb-5">
          <label className="block text-[11px] font-semibold uppercase tracking-widest text-on-surface/40 mb-2">
            {t('settings.tagName')}
          </label>
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') handleSave()
            }}
            placeholder={t('settings.tagNamePlaceholder')}
            className="w-full rounded-xl bg-surface-container-high px-4 py-3 text-sm text-on-surface outline-none focus:ring-2 focus:ring-primary/30"
            autoFocus
          />
        </div>

        {/* Accent Color */}
        <div className="mb-6">
          <label className="block text-[11px] font-semibold uppercase tracking-widest text-on-surface/40 mb-3">
            {t('settings.accentColor')}
          </label>
          <div className="flex gap-3">
            {TAG_COLORS.map((c) => (
              <button
                key={c}
                onClick={() => setColor(c)}
                className="h-8 w-8 rounded-full transition-transform hover:scale-110"
                style={{
                  backgroundColor: c,
                  outline: color === c ? `2px solid ${c}` : 'none',
                  outlineOffset: '3px',
                }}
              />
            ))}
          </div>
        </div>

        {/* Actions */}
        <div className="flex items-center gap-3">
          {isEdit && (
            <button
              onClick={handleDelete}
              className={cn(
                'text-sm font-semibold transition-colors',
                confirmDelete ? 'text-tertiary underline' : 'text-tertiary/60 hover:text-tertiary'
              )}
            >
              {confirmDelete ? 'Confirmar?' : t('settings.deleteTag')}
            </button>
          )}
          <div className="flex flex-1 gap-2 justify-end">
            <button
              onClick={onClose}
              className="rounded-2xl bg-surface-container-low px-5 py-2.5 text-sm font-semibold text-on-surface/70 hover:bg-surface-container-high transition-all"
            >
              {t('common.cancel')}
            </button>
            <button
              onClick={handleSave}
              disabled={!name.trim()}
              className="rounded-2xl bg-primary px-5 py-2.5 text-sm font-semibold text-white hover:brightness-110 transition-all active:scale-[0.97] disabled:opacity-40 disabled:cursor-not-allowed"
            >
              {t('common.save')}
            </button>
          </div>
        </div>

        {/* Footer hint */}
        <div className="mt-4 flex items-start gap-2">
          <div className="mt-0.5 h-2 w-2 shrink-0 rounded-full bg-primary" />
          <p className="text-[11px] text-on-surface/40">{t('settings.tagHint')}</p>
        </div>
      </div>
    </div>
  )
}

// ─── CategoryColumn ─────────────────────────────────────────────────────────────

function CategoryColumn({
  label,
  categories,
  allCategories,
  onAdd,
  onSelect,
}: {
  label: string
  categories: Category[]
  allCategories: Category[]
  onAdd: () => void
  onSelect: (category: Category) => void
}) {
  const { t } = useTranslation()
  return (
    <div className="min-w-0">
      <div className="flex items-center justify-between mb-3">
        <p className="text-[11px] font-semibold uppercase tracking-widest text-on-surface/40">
          {label}
        </p>
        <button
          onClick={onAdd}
          className="flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-medium text-on-surface/50 hover:bg-surface-container-high hover:text-on-surface transition-colors active:scale-[0.97]"
        >
          <Plus size={13} strokeWidth={2.5} />
          {t('settings.newCategory')}
        </button>
      </div>
      <div className="space-y-2">
        {categories.length === 0 && (
          <p className="py-4 text-center text-sm text-on-surface/40">{t('common.noData')}</p>
        )}
        {categories.map((parent) => (
          <div key={parent.id}>
            <button
              onClick={() => onSelect(parent)}
              className="flex w-full items-center gap-3 rounded-2xl bg-surface-container px-5 py-4 text-left hover:bg-surface-container-high transition-colors"
            >
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary/10">
                <span className="text-primary">
                  <CategoryIcon name={parent.icon} />
                </span>
              </div>
              <div className="flex-1">
                <p className="text-sm font-semibold text-on-surface">{parent.name}</p>
              </div>
            </button>
            {allCategories
              .filter((c) => c.parentId === parent.id)
              .map((child) => (
                <button
                  key={child.id}
                  onClick={() => onSelect(child)}
                  className="ml-6 mt-1 flex w-full items-center gap-3 rounded-xl bg-surface-container-low px-4 py-3 text-left hover:bg-surface-container-high transition-colors"
                >
                  <div className="h-1.5 w-1.5 rounded-full bg-on-surface/20" />
                  <p className="text-sm text-on-surface/70">{child.name}</p>
                </button>
              ))}
          </div>
        ))}
      </div>
    </div>
  )
}

// ─── AddCategoryModal ─────────────────────────────────────────────────────────

function AddCategoryModal({
  category,
  defaultType = 'EXPENSE',
  topLevelCategories,
  defaultColor,
  onSave,
  onDelete,
  onClose,
}: {
  category: Category | null
  defaultType?: CategoryType
  topLevelCategories: Category[]
  defaultColor: string
  onSave: (
    name: string,
    icon: string,
    parentId: string | null,
    type: CategoryType,
    color: string
  ) => void
  onDelete: (id: string) => void
  onClose: () => void
}) {
  const { t } = useTranslation()
  const isEdit = category !== null

  const [name, setName] = useState(category?.name ?? '')
  const [icon, setIcon] = useState(category?.icon ?? 'tag')
  const [parentId, setParentId] = useState<string | null>(category?.parentId ?? null)
  const [type, setType] = useState<CategoryType>(category?.type ?? defaultType)
  const [color, setColor] = useState(category?.color ?? defaultColor)
  const [confirmDelete, setConfirmDelete] = useState(false)

  function handleParentChange(value: string) {
    const pid = value === '' ? null : value
    setParentId(pid)
    if (pid) {
      const parent = topLevelCategories.find((c) => c.id === pid)
      if (parent) setType(parent.type)
    }
  }

  function handleSave() {
    const trimmed = name.trim()
    if (!trimmed) return
    onSave(trimmed, icon, parentId, type, color)
  }

  function handleDelete() {
    if (!category) return
    if (!confirmDelete) {
      setConfirmDelete(true)
      return
    }
    onDelete(category.id)
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 px-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose()
      }}
    >
      <div className="w-full max-w-sm rounded-3xl bg-surface-container-low p-6 shadow-2xl">
        {/* Header */}
        <div className="flex items-start justify-between mb-5">
          <div>
            <h2 className="text-base font-semibold text-on-surface">
              {isEdit ? t('settings.editCategory') : t('settings.addCategory')}
            </h2>
            <p className="text-xs text-on-surface/40 mt-0.5">{t('settings.addCategorySub')}</p>
          </div>
          <button
            onClick={onClose}
            className="flex h-8 w-8 items-center justify-center rounded-full hover:bg-surface-container-low transition-colors text-on-surface/40"
          >
            <X size={16} strokeWidth={2} />
          </button>
        </div>

        {/* Category Name */}
        <div className="mb-5">
          <label className="block text-[11px] font-semibold uppercase tracking-widest text-on-surface/40 mb-2">
            {t('settings.categoryName')}
          </label>
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') handleSave()
            }}
            placeholder={t('settings.categoryNamePlaceholder')}
            className="w-full rounded-xl bg-surface-container-high px-4 py-3 text-sm text-on-surface outline-none focus:ring-2 focus:ring-primary/30"
            autoFocus
          />
        </div>

        {/* Icon Picker */}
        <div className="mb-5">
          <label className="block text-[11px] font-semibold uppercase tracking-widest text-on-surface/40 mb-3">
            {t('settings.iconPicker')}
          </label>
          <div className="grid grid-cols-6 gap-2">
            {CATEGORY_ICON_NAMES.map((iconName) => (
              <button
                key={iconName}
                onClick={() => setIcon(iconName)}
                className={cn(
                  'flex items-center justify-center rounded-2xl p-3 transition-all',
                  icon === iconName
                    ? 'bg-primary text-white'
                    : 'bg-surface-container-low text-on-surface/50 hover:bg-surface-container-high'
                )}
              >
                <CategoryIcon name={iconName} />
              </button>
            ))}
          </div>
        </div>

        {/* Color Picker (M-37) */}
        <div className="mb-5">
          <label className="block text-[11px] font-semibold uppercase tracking-widest text-on-surface/40 mb-3">
            {t('settings.accentColor')}
          </label>
          <div className="flex gap-3">
            {TAG_COLORS.map((c) => (
              <button
                key={c}
                onClick={() => setColor(c)}
                className="h-8 w-8 rounded-full transition-transform hover:scale-110"
                style={{
                  backgroundColor: c,
                  outline: color === c ? `2px solid ${c}` : 'none',
                  outlineOffset: '3px',
                }}
              />
            ))}
          </div>
        </div>

        {/* Parent Category */}
        <div className="mb-5">
          <label className="block text-[11px] font-semibold uppercase tracking-widest text-on-surface/40 mb-2">
            {t('settings.parentCategory')}
          </label>
          <select
            value={parentId ?? ''}
            onChange={(e) => handleParentChange(e.target.value)}
            className="w-full appearance-none rounded-xl bg-surface-container-high px-4 py-3 text-sm text-on-surface outline-none focus:ring-2 focus:ring-primary/30"
          >
            <option value="">{t('settings.noneTopLevel')}</option>
            {topLevelCategories
              .filter((c) => !isEdit || c.id !== category?.id)
              .map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
          </select>
        </div>

        {/* Type toggle (top-level only) */}
        {parentId === null && (
          <div className="mb-5">
            <div className="flex overflow-hidden rounded-xl">
              <button
                onClick={() => setType('EXPENSE')}
                className={cn(
                  'flex-1 py-2.5 text-sm font-medium transition-colors',
                  type === 'EXPENSE'
                    ? 'bg-primary text-white'
                    : 'bg-surface text-on-surface/50 hover:bg-surface-container-low'
                )}
              >
                {t('settings.categoryTypeExpense')}
              </button>
              <button
                onClick={() => setType('INCOME')}
                className={cn(
                  'flex-1 py-2.5 text-sm font-medium transition-colors',
                  type === 'INCOME'
                    ? 'bg-primary text-white'
                    : 'bg-surface text-on-surface/50 hover:bg-surface-container-low'
                )}
              >
                {t('settings.categoryTypeIncome')}
              </button>
            </div>
          </div>
        )}

        {/* Actions */}
        <button
          onClick={handleSave}
          disabled={!name.trim()}
          className="mb-2 flex w-full items-center justify-center rounded-2xl bg-primary py-3 text-sm font-semibold text-white hover:brightness-110 transition-all active:scale-[0.97] disabled:opacity-40 disabled:cursor-not-allowed"
        >
          {t('common.save')}
        </button>
        <button
          onClick={onClose}
          className="flex w-full items-center justify-center rounded-2xl bg-surface-container-low py-3 text-sm font-semibold text-on-surface/70 hover:bg-surface-container-high transition-all"
        >
          {t('common.cancel')}
        </button>

        {/* Delete (edit mode only) */}
        {isEdit && (
          <button
            onClick={handleDelete}
            className={cn(
              'mt-4 flex w-full items-center justify-center text-sm font-semibold transition-colors',
              confirmDelete ? 'text-tertiary underline' : 'text-tertiary/60 hover:text-tertiary'
            )}
          >
            {confirmDelete
              ? `Confirmar exclusão de "${category.name}"`
              : t('settings.deleteCategory')}
          </button>
        )}
      </div>
    </div>
  )
}

// ─── AccountColumn (M-83) ───────────────────────────────────────────────────────
// Shared by Contas e Cartões (RETAIL/SAVINGS) and Ativos e Passivos (ASSET/STOCKS/CRYPTO/
// FOREX/OTHER, LOAN) — every non-CREDIT account type renders the same row shape, LOAN's
// user-maintained outstandingBalance included, so one component covers all of them.

function AccountColumn({
  label,
  addLabel,
  hint,
  onAdd,
  accounts,
  archivedAccounts,
  archivedOpen,
  onToggleArchived,
  onEditAccount,
  onReactivateAccount,
  accountBalances,
}: {
  label: string
  addLabel: string
  hint?: string
  onAdd: () => void
  accounts: Account[]
  archivedAccounts: Account[]
  archivedOpen: boolean
  onToggleArchived: () => void
  onEditAccount: (acc: Account) => void
  onReactivateAccount: (acc: Account) => void
  accountBalances: Record<string, number>
}) {
  const { t } = useTranslation()
  return (
    <div className="min-w-0">
      <div className="flex items-center justify-between mb-3">
        <p className="text-[11px] font-semibold uppercase tracking-widest text-on-surface/40">
          {label}
        </p>
        <button
          onClick={onAdd}
          className="flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-medium text-on-surface/50 hover:bg-surface-container-high hover:text-on-surface transition-colors active:scale-[0.97]"
        >
          <Plus size={13} strokeWidth={2.5} />
          {addLabel}
        </button>
      </div>
      {/* M-85: explains why a loan already booked as installment transactions doesn't need
          a LOAN account too — that debt is already counted on /net-worth and /health. */}
      {hint && <p className="mb-3 text-xs text-on-surface/40">{hint}</p>}
      <div className="space-y-2">
        {accounts.length === 0 && (
          <p className="py-4 text-center text-sm text-on-surface/40">{t('common.noData')}</p>
        )}
        {accounts.map((acc) => {
          // M-34: institution branding — colored badge when an issuer is chosen.
          const issuerColor =
            acc.issuerIcon && acc.issuerIcon !== 'generic'
              ? CREDIT_ISSUERS.find((i) => i.key === acc.issuerIcon)?.color
              : undefined
          return (
            <button
              key={acc.id}
              onClick={() => onEditAccount(acc)}
              className="flex w-full items-center gap-4 rounded-2xl bg-surface-container px-5 py-4 text-left hover:bg-surface-container-high transition-colors"
            >
              <div
                className={cn(
                  'flex h-10 w-10 items-center justify-center rounded-xl',
                  !issuerColor && 'bg-primary/10'
                )}
                style={issuerColor ? { backgroundColor: issuerColor } : undefined}
              >
                <span className={issuerColor ? 'text-white' : 'text-primary'}>
                  {accountTypeIcon(acc.type)}
                </span>
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-1.5">
                  <p className="text-sm font-semibold text-on-surface truncate">{acc.name}</p>
                  {acc.reserveMetadata && (
                    <Umbrella size={12} strokeWidth={1.5} className="shrink-0 text-on-surface/30" />
                  )}
                </div>
                <p className="text-xs text-on-surface/40">
                  {t(`accounts.${acc.type.toLowerCase()}`)}
                </p>
              </div>
              <div className="text-right">
                {/* HE-05: LOAN balance is the user-maintained outstandingBalance, not the
                    derived cash-flow balance used by other account types */}
                <span className="text-sm font-bold tabular-nums text-on-surface">
                  {acc.type === 'LOAN'
                    ? formatCurrency(acc.loanMetadata?.outstandingBalance ?? 0)
                    : formatCurrency(accountBalances[acc.id] ?? 0)}
                </span>
              </div>
            </button>
          )
        })}
      </div>
      <ArchivedAccountsSection
        accounts={archivedAccounts}
        open={archivedOpen}
        onToggle={onToggleArchived}
        onEdit={onEditAccount}
        onReactivate={onReactivateAccount}
        onViewCard={() => {}}
        accountBalances={accountBalances}
        isCredit={false}
      />
    </div>
  )
}

// ─── ArchivedAccountsSection (M-42) ────────────────────────────────────────────

function ArchivedAccountsSection({
  accounts,
  open,
  onToggle,
  onEdit,
  onReactivate,
  onViewCard,
  accountBalances,
  isCredit,
}: {
  accounts: Account[]
  open: boolean
  onToggle: () => void
  onEdit: (acc: Account) => void
  onReactivate: (acc: Account) => void
  onViewCard: (acc: Account) => void
  accountBalances: Record<string, number>
  isCredit: boolean
}) {
  const { t } = useTranslation()
  if (accounts.length === 0) return null

  return (
    <div className="mt-3">
      <button
        onClick={onToggle}
        className="flex w-full items-center gap-1.5 rounded-xl px-1 py-2 text-[11px] font-semibold uppercase tracking-widest text-on-surface/40 hover:text-on-surface/60 transition-colors"
      >
        <ChevronDown
          size={14}
          strokeWidth={2.5}
          className={cn('transition-transform duration-200', !open && '-rotate-90')}
        />
        {t('accounts.archivedAccounts')} ({accounts.length})
      </button>
      {open && (
        <div className="mt-2 space-y-2">
          {accounts.map((acc) => (
            <div
              key={acc.id}
              className="flex w-full items-center gap-4 rounded-2xl bg-surface-container/50 px-5 py-4 text-left opacity-60"
            >
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-on-surface/5 text-on-surface/40">
                {isCredit ? <CreditCard size={20} strokeWidth={1.5} /> : accountTypeIcon(acc.type)}
              </div>
              <button
                onClick={() => onEdit(acc)}
                className="flex-1 min-w-0 text-left hover:opacity-80 transition-opacity"
              >
                <div className="flex items-center gap-1.5">
                  <p className="text-sm font-semibold text-on-surface truncate">{acc.name}</p>
                  {acc.reserveMetadata && (
                    <Umbrella size={12} strokeWidth={1.5} className="shrink-0 text-on-surface/30" />
                  )}
                </div>
                <p className="text-xs text-on-surface/40">
                  {t(`accounts.${acc.type.toLowerCase()}`)} ·{' '}
                  {acc.type === 'LOAN'
                    ? formatCurrency(acc.loanMetadata?.outstandingBalance ?? 0)
                    : formatCurrency(accountBalances[acc.id] ?? 0)}
                </p>
              </button>
              {isCredit && (
                <button
                  onClick={() => onViewCard(acc)}
                  className="flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-medium text-on-surface/50 hover:bg-surface-container-high hover:text-on-surface transition-colors active:scale-[0.97]"
                >
                  {t('accounts.viewCard')}
                </button>
              )}
              <button
                onClick={() => onReactivate(acc)}
                className="flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-medium text-on-surface/50 hover:bg-surface-container-high hover:text-on-surface transition-colors active:scale-[0.97]"
              >
                <RotateCcw size={13} strokeWidth={2.5} />
                {t('accounts.reactivate')}
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

// ─── Page sub-components ──────────────────────────────────────────────────────

function SidebarGroup({
  label,
  children,
  className,
}: {
  label: string
  children: React.ReactNode
  className?: string
}) {
  return (
    <div className={className}>
      <p className="label mb-2 px-3 text-on-surface/40">{label}</p>
      <div className="space-y-0.5">{children}</div>
    </div>
  )
}

function SidebarItem({
  icon,
  label,
  active,
  onClick,
  trailing,
}: {
  icon: React.ReactNode
  label: string
  active: boolean
  onClick: () => void
  // MB-16: optional trailing element (e.g. a chevron) — used by the mobile section list to
  // signal "taps into a sub-screen"; unused (and unaffected) by the desktop sidebar.
  trailing?: React.ReactNode
}) {
  return (
    <button
      onClick={onClick}
      className={cn(
        'flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-all text-left',
        active
          ? 'bg-primary/10 text-primary'
          : 'text-on-surface/50 hover:bg-surface-container-low hover:text-on-surface/80'
      )}
    >
      <span className={active ? 'text-primary' : 'text-on-surface/40'}>{icon}</span>
      <span className="flex-1">{label}</span>
      {trailing}
    </button>
  )
}

function Section({
  title,
  subtitle,
  children,
}: {
  title: string
  subtitle?: string
  children: React.ReactNode
}) {
  return (
    <div>
      <h2 className="text-base font-semibold text-on-surface">{title}</h2>
      {subtitle && <p className="text-xs text-on-surface/40 mt-0.5 mb-4">{subtitle}</p>}
      {!subtitle && <div className="mb-4" />}
      {children}
    </div>
  )
}

function SettingRow({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between rounded-2xl bg-surface-container px-5 py-4">
      <span className="text-sm text-on-surface">{label}</span>
      {children}
    </div>
  )
}

// Backup & Sync (CS-16/CS-08 redesign, 2026-07-25): "Nível N" headers make the two-tier product
// model explicit — Nível 1 (backup neste computador) is the base everything else builds on;
// Nível 2 (sincronizar entre dispositivos) is a single-choice pick, never both at once.
function LevelHeader({ n, title, subtitle }: { n: number; title: string; subtitle: string }) {
  return (
    <div className="mb-3 flex items-start gap-2.5">
      <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-primary/15 text-[11px] font-bold text-primary">
        {n}
      </span>
      <div>
        <p className="text-sm font-semibold text-on-surface">{title}</p>
        <p className="text-xs text-on-surface/40">{subtitle}</p>
      </div>
    </div>
  )
}

interface SyncModeCardProps {
  selected: boolean
  disabled?: boolean
  icon: React.ReactNode
  title: string
  description: string
  badge?: string
  onClick: () => void
  children?: React.ReactNode
}

// Radio-card, not a plain toggle: CS-16/CS-08 are mutually exclusive transports at runtime
// (Google Drive always wins if both were somehow active), so the UI now makes that structurally
// impossible to misread instead of showing two independent switches that could both look "on".
function SyncModeCard({
  selected,
  disabled,
  icon,
  title,
  description,
  badge,
  onClick,
  children,
}: SyncModeCardProps) {
  return (
    <div
      className={cn(
        'rounded-2xl border-2 p-4 transition-colors',
        selected ? 'border-primary bg-primary/5' : 'border-transparent bg-surface-container'
      )}
    >
      <button
        role="radio"
        aria-checked={selected}
        onClick={onClick}
        disabled={disabled}
        className="flex w-full items-start gap-3 text-left disabled:cursor-not-allowed disabled:opacity-40"
      >
        <span
          className={cn(
            'mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border-2 transition-colors',
            selected ? 'border-primary' : 'border-outline-variant'
          )}
        >
          {selected && <span className="h-2.5 w-2.5 rounded-full bg-primary" />}
        </span>
        <span className="min-w-0 flex-1">
          <span className="flex flex-wrap items-center gap-2">
            {icon}
            <span className="text-sm font-medium text-on-surface">{title}</span>
            {badge && (
              <span className="rounded-full bg-surface-container-high px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-on-surface/50">
                {badge}
              </span>
            )}
          </span>
          <span className="mt-0.5 block text-xs text-on-surface/50">{description}</span>
        </span>
      </button>
      {selected && children && <div className="mt-4 pl-8">{children}</div>}
    </div>
  )
}

void now
