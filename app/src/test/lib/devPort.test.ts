import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { getDevServer, MAIN_DEV_PORT } from '../../../devPort'

describe('getDevServer (V2-07)', () => {
  let root: string

  beforeEach(() => {
    root = mkdtempSync(path.join(tmpdir(), 'gimbo-port-'))
  })
  afterEach(() => {
    rmSync(root, { recursive: true, force: true })
  })

  function makeCheckout(name: string, kind: 'main' | 'worktree'): string {
    const dir = path.join(root, name)
    mkdirSync(dir)
    if (kind === 'main') mkdirSync(path.join(dir, '.git'))
    else writeFileSync(path.join(dir, '.git'), 'gitdir: /algum/lugar\n')
    return dir
  }

  it('mantém a 5173 e o reaproveitamento no checkout principal', () => {
    expect(getDevServer(makeCheckout('main', 'main'))).toEqual({
      port: MAIN_DEV_PORT,
      canReuse: true,
    })
  })

  it('dá a uma worktree uma porta própria, estável e sem reaproveitamento', () => {
    const dir = makeCheckout('wt', 'worktree')
    const first = getDevServer(dir)
    expect(first.port).toBeGreaterThanOrEqual(5200)
    expect(first.port).toBeLessThan(5900)
    expect(first.canReuse).toBe(false)
    expect(getDevServer(dir)).toEqual(first)
  })

  it('separa worktrees diferentes pelo caminho', () => {
    const ports = ['a', 'b', 'c', 'd', 'e'].map(
      (n) => getDevServer(makeCheckout(n, 'worktree')).port
    )
    // O caminho temporário muda a cada execução; uma colisão isolada é possível, todas não.
    expect(new Set(ports).size).toBeGreaterThan(1)
  })

  it('usa GIMBO_DEV_PORT quando informada, sem reaproveitar servidor', () => {
    expect(getDevServer(makeCheckout('main', 'main'), '5999')).toEqual({
      port: 5999,
      canReuse: false,
    })
  })

  it.each(['abc', '80', '70000', '5173.5'])('recusa a porta inválida %s', (value) => {
    expect(() => getDevServer(root, value)).toThrow(/GIMBO_DEV_PORT/)
  })
})
