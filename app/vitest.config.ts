import { defineConfig, mergeConfig } from 'vitest/config'
import viteConfig from './vite.config'

export default mergeConfig(
  viteConfig,
  defineConfig({
    test: {
      globals: true,
      environment: 'jsdom',
      setupFiles: ['./src/test/setup.ts'],
      exclude: ['node_modules', 'e2e'],
      reporters: ['default', 'json'],
      outputFile: { json: './coverage/unit-results.json' },
      coverage: {
        provider: 'v8',
        // Tudo em `lib/` entra na meta por padrão: um módulo novo não precisa ser registrado aqui.
        include: ['src/lib/**/*.ts', 'src/store/useDataStore.ts'],
        // Módulos que já estavam abaixo da meta quando ela passou a valer para `lib/` inteira
        // (V2-07). A lista só diminui: código novo não entra nela.
        exclude: [
          'src/lib/backupDir.ts',
          'src/lib/invoiceExport.ts',
          'src/lib/cloudSync/folderProvider.ts',
          'src/lib/cloudSync/multiDeviceMode.ts',
          'src/lib/cloudSync/secretStore.ts',
          'src/lib/storage/columnBenchReport.ts',
          'src/lib/storage/workspace.ts',
        ],
        reporter: ['text', 'html', 'json-summary'],
        // Por arquivo: na média geral, um módulo novo sem teste sumiria atrás de `utils.ts`.
        thresholds: { perFile: true, lines: 80, functions: 80 },
      },
    },
  })
)
