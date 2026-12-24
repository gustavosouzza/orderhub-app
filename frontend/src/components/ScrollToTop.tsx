import { useEffect } from 'react'
import { useLocation, useNavigationType } from 'react-router'

/** Página nova começa no topo. Em voltar e avançar, o navegador restaura a posição sozinho. */
export function ScrollToTop() {
  const { pathname } = useLocation()
  const navigation = useNavigationType()

  useEffect(() => {
    if (navigation !== 'POP') window.scrollTo(0, 0)
    // Só a troca de página conta; filtros mudam a URL sem mudar o pathname.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pathname])
  return null
}
