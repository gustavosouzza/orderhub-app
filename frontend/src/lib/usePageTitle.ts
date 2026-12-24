import { useEffect } from 'react'

/** Título da aba do navegador: "Meus pedidos · OrderHub". */
export function usePageTitle(title: string) {
  useEffect(() => {
    document.title = `${title} · OrderHub`
  }, [title])
}
