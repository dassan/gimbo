import { createHash } from 'node:crypto'
import { statSync } from 'node:fs'
import path from 'node:path'

/** Porta do checkout principal. O login do Google só aceita `localhost` nesta porta. */
export const MAIN_DEV_PORT = 5173

const WORKTREE_PORT_BASE = 5200
const WORKTREE_PORT_COUNT = 700

export interface DevServerInfo {
  port: number
  /**
   * Se os testes podem usar um servidor que já esteja na porta. Só no checkout principal: em
   * worktree, o servidor encontrado pode ser o de outra, e os testes passariam sem testar nada.
   */
  canReuse: boolean
}

/** Numa worktree criada por `git worktree add`, `.git` é um arquivo; no checkout principal, pasta. */
function isLinkedWorktree(repoRoot: string): boolean {
  return statSync(path.join(repoRoot, '.git'), { throwIfNoEntry: false })?.isFile() ?? false
}

/**
 * Porta do servidor de desenvolvimento deste checkout (V2-07). Usada pelo Vite e pelo Playwright,
 * para que o `npm run dev` de uma worktree também não ocupe a porta do checkout principal.
 *
 * `GIMBO_DEV_PORT` vence, para o caso raro de duas worktrees caírem na mesma porta.
 */
export function getDevServer(repoRoot: string, override?: string): DevServerInfo {
  if (override) {
    const port = Number(override)
    if (!Number.isInteger(port) || port < 1024 || port > 65535) {
      throw new Error(`GIMBO_DEV_PORT inválida: "${override}"`)
    }
    return { port, canReuse: false }
  }
  if (!isLinkedWorktree(repoRoot)) return { port: MAIN_DEV_PORT, canReuse: true }

  const hash = createHash('sha256').update(path.resolve(repoRoot)).digest().readUInt32BE(0)
  return { port: WORKTREE_PORT_BASE + (hash % WORKTREE_PORT_COUNT), canReuse: false }
}
