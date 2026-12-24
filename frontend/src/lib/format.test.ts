import { describeActor, formatPrice } from './format'

describe('format', () => {
  it('formata preço em reais', () => {
    expect(formatPrice(1499).replace(/\s/g, ' ')).toBe('R$ 1.499,00')
  })

  it('descreve quem mudou o status', () => {
    expect(describeActor('gateway:stripe')).toBe('pagamento online')
    expect(describeActor('system')).toBe('sistema')
    expect(describeActor('admin@orderhub.dev')).toBe('admin@orderhub.dev')
  })

  it('não mostra ao cliente o e-mail de quem é da loja', () => {
    expect(describeActor('admin@orderhub.dev', 'cliente@orderhub.dev')).toBe('loja')
    expect(describeActor('cliente@orderhub.dev', 'cliente@orderhub.dev')).toBe('você')
  })
})
