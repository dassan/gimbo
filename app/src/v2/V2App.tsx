import { lazy, Suspense } from 'react'
import { Routes, Route, Navigate } from 'react-router-dom'
import V2Layout from '@/v2/V2Layout'
import Home from '@/v2/screens/Home'

// Galeria de componentes (V2-10): fora do build de produção.
const Gallery = import.meta.env.DEV ? lazy(() => import('@/v2/dev/Gallery')) : null

/**
 * Ponto de entrada da interface v2, montado em `/v2/*` por `App.tsx` via `React.lazy` — quem
 * usa só a v1 não baixa este código. As rotas aqui são relativas a `/v2`.
 *
 * Regra de import (V2-03): a v2 nunca importa de `pages/` nem dos componentes visuais da v1;
 * só de `store/`, `lib/`, `services/`, `types/`, `hooks/` e `shell/`.
 */
export default function V2App() {
  return (
    <Routes>
      <Route element={<V2Layout />}>
        <Route index element={<Home />} />
        {Gallery && (
          <Route
            path="dev/ui"
            element={
              <Suspense fallback={null}>
                <Gallery />
              </Suspense>
            }
          />
        )}
        <Route path="*" element={<Navigate to="/v2" replace />} />
      </Route>
    </Routes>
  )
}
