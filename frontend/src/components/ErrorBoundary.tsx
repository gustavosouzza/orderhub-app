import { Component, type ReactNode } from 'react'
import { Button } from './ui'

interface Props {
  children: ReactNode
  /** Quando muda (ex.: outra página), a tela de erro sai e o conteúdo é tentado de novo. */
  resetKey?: string
}

interface State {
  failed: boolean
  resetKey?: string
}

/** Troca uma falha inesperada de renderização por uma saída clara, em vez de tela em branco. */
export class ErrorBoundary extends Component<Props, State> {
  state: State = { failed: false, resetKey: this.props.resetKey }

  static getDerivedStateFromError(): Partial<State> {
    return { failed: true }
  }

  static getDerivedStateFromProps(props: Props, state: State): Partial<State> | null {
    return props.resetKey === state.resetKey ? null : { failed: false, resetKey: props.resetKey }
  }

  render() {
    if (!this.state.failed) return this.props.children
    return (
      <div className="card mx-auto my-10 max-w-lg p-6 text-center sm:p-10" role="alert">
        <h1 className="title-display text-3xl">Algo deu errado</h1>
        <p className="mt-2 text-muted">Não conseguimos mostrar esta página. Recarregar costuma resolver, e seu carrinho continua salvo.</p>
        <Button className="mt-6 min-h-11" onClick={() => window.location.reload()}>
          Recarregar a página
        </Button>
      </div>
    )
  }
}
