import { Routes, Route, Navigate } from 'react-router-dom'
import V2Layout from '@/v2/V2Layout'
import Home from '@/v2/screens/Home'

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
        <Route path="*" element={<Navigate to="/v2" replace />} />
      </Route>
    </Routes>
  )
}
