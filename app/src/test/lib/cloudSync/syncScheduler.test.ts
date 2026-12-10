import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const { runPeerSyncMock, storeState } = vi.hoisted(() => ({
  runPeerSyncMock: vi.fn(),
  storeState: { lastSyncedAt: null as string | null },
}))

vi.mock('@/store/useDataStore', () => ({
  useDataStore: {
    getState: () => ({ runPeerSync: runPeerSyncMock, lastSyncedAt: storeState.lastSyncedAt }),
  },
}))

const { isMultiDeviceEnabledMock, getSyncPollIntervalMinutesMock } = vi.hoisted(() => ({
  isMultiDeviceEnabledMock: vi.fn(),
  getSyncPollIntervalMinutesMock: vi.fn(),
}))

vi.mock('@/lib/cloudSync/multiDeviceMode', () => ({
  isMultiDeviceEnabled: isMultiDeviceEnabledMock,
  getSyncPollIntervalMinutes: getSyncPollIntervalMinutesMock,
}))

const { isGoogleConnectedMock } = vi.hoisted(() => ({ isGoogleConnectedMock: vi.fn() }))
vi.mock('@/lib/cloudSync/googleAuth', () => ({ isGoogleConnected: isGoogleConnectedMock }))

const { startSyncPolling, rescheduleSyncPolling, stopSyncPolling } =
  await import('@/lib/cloudSync/syncScheduler')

function setVisibility(state: 'visible' | 'hidden') {
  Object.defineProperty(document, 'visibilityState', { configurable: true, value: state })
}

beforeEach(() => {
  vi.useFakeTimers()
  runPeerSyncMock.mockReset().mockResolvedValue(undefined)
  isMultiDeviceEnabledMock.mockReset().mockReturnValue(true)
  isGoogleConnectedMock.mockReset().mockReturnValue(false)
  getSyncPollIntervalMinutesMock.mockReset().mockReturnValue(60)
  setVisibility('visible')
  storeState.lastSyncedAt = null
})

afterEach(() => {
  stopSyncPolling()
  vi.useRealTimers()
})

describe('syncScheduler', () => {
  it('does not sync before the configured interval elapses', async () => {
    startSyncPolling()
    await vi.advanceTimersByTimeAsync(59 * 60_000)
    expect(runPeerSyncMock).not.toHaveBeenCalled()
  })

  it('syncs once the configured interval elapses, while enabled and visible', async () => {
    startSyncPolling()
    await vi.advanceTimersByTimeAsync(60 * 60_000)
    expect(runPeerSyncMock).toHaveBeenCalledTimes(1)
  })

  it('reschedules after each tick (keeps polling)', async () => {
    startSyncPolling()
    await vi.advanceTimersByTimeAsync(60 * 60_000)
    await vi.advanceTimersByTimeAsync(60 * 60_000)
    expect(runPeerSyncMock).toHaveBeenCalledTimes(2)
  })

  it('skips the sync call when neither transport is configured', async () => {
    isMultiDeviceEnabledMock.mockReturnValue(false)
    startSyncPolling()
    await vi.advanceTimersByTimeAsync(60 * 60_000)
    expect(runPeerSyncMock).not.toHaveBeenCalled()
  })

  it('polls when Google Drive is connected, even with folder mode off', async () => {
    isMultiDeviceEnabledMock.mockReturnValue(false)
    isGoogleConnectedMock.mockReturnValue(true)
    startSyncPolling()
    await vi.advanceTimersByTimeAsync(60 * 60_000)
    expect(runPeerSyncMock).toHaveBeenCalledTimes(1)
  })

  it('skips the sync call when the tab is hidden', async () => {
    setVisibility('hidden')
    startSyncPolling()
    await vi.advanceTimersByTimeAsync(60 * 60_000)
    expect(runPeerSyncMock).not.toHaveBeenCalled()
  })

  it('rescheduleSyncPolling applies a newly configured interval immediately', async () => {
    startSyncPolling()
    await vi.advanceTimersByTimeAsync(30 * 60_000) // 30 of the original 60 min elapsed

    getSyncPollIntervalMinutesMock.mockReturnValue(10) // user tightens it to 10 min
    rescheduleSyncPolling()

    await vi.advanceTimersByTimeAsync(10 * 60_000)
    expect(runPeerSyncMock).toHaveBeenCalledTimes(1)
  })

  it('passes announceNewTransactions on the polling tick', async () => {
    startSyncPolling()
    await vi.advanceTimersByTimeAsync(60 * 60_000)
    expect(runPeerSyncMock).toHaveBeenCalledWith({ announceNewTransactions: true })
  })
})

describe('syncScheduler — retorno ao app (M-111)', () => {
  const fire = {
    focus: () => window.dispatchEvent(new Event('focus')),
    online: () => window.dispatchEvent(new Event('online')),
    visibilitychange: () => document.dispatchEvent(new Event('visibilitychange')),
  }
  const agoMs = (ms: number) => new Date(Date.now() - ms).toISOString()

  it.each(['focus', 'online', 'visibilitychange'] as const)(
    '%s dentro da janela de 5 min não sincroniza',
    (evt) => {
      storeState.lastSyncedAt = agoMs(4 * 60_000)
      startSyncPolling()
      fire[evt]()
      expect(runPeerSyncMock).not.toHaveBeenCalled()
    }
  )

  it.each(['focus', 'online', 'visibilitychange'] as const)(
    '%s com último sync há 5 min ou mais sincroniza uma vez',
    (evt) => {
      storeState.lastSyncedAt = agoMs(5 * 60_000)
      startSyncPolling()
      fire[evt]()
      expect(runPeerSyncMock).toHaveBeenCalledTimes(1)
      expect(runPeerSyncMock).toHaveBeenCalledWith({ announceNewTransactions: true })
    }
  )

  it('lastSyncedAt nulo sincroniza', () => {
    startSyncPolling()
    fire.focus()
    expect(runPeerSyncMock).toHaveBeenCalledTimes(1)
  })

  it('rajada de eventos com o sync pendente gera uma única chamada', async () => {
    let resolve!: () => void
    runPeerSyncMock.mockReturnValue(new Promise<void>((r) => (resolve = r)))
    startSyncPolling()
    fire.visibilitychange()
    fire.focus()
    fire.online()
    expect(runPeerSyncMock).toHaveBeenCalledTimes(1)
    resolve()
    await vi.advanceTimersByTimeAsync(0)
    fire.focus()
    expect(runPeerSyncMock).toHaveBeenCalledTimes(2)
  })

  it('não sincroniza com a aba oculta', () => {
    setVisibility('hidden')
    startSyncPolling()
    fire.visibilitychange()
    fire.focus()
    fire.online()
    expect(runPeerSyncMock).not.toHaveBeenCalled()
  })

  it('não sincroniza sem transporte configurado', () => {
    isMultiDeviceEnabledMock.mockReturnValue(false)
    startSyncPolling()
    fire.focus()
    expect(runPeerSyncMock).not.toHaveBeenCalled()
  })

  it('stopSyncPolling remove os listeners', () => {
    startSyncPolling()
    stopSyncPolling()
    fire.focus()
    fire.online()
    fire.visibilitychange()
    expect(runPeerSyncMock).not.toHaveBeenCalled()
  })

  it('startSyncPolling duplo não duplica listeners', () => {
    startSyncPolling()
    startSyncPolling()
    fire.focus()
    expect(runPeerSyncMock).toHaveBeenCalledTimes(1)
  })
})
