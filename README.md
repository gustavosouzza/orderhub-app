# OrderHub

Plataforma de pedidos e pagamentos full stack, demonstrada como um delivery de lanchonete: o cliente monta o pedido pelo cardápio, paga no checkout do Stripe (modo teste) e acompanha do pagamento até a entrega. O admin cadastra os itens do cardápio, controla as unidades disponíveis e despacha os pedidos.

![CI](https://github.com/gustavosouzza/orderhub-app/actions/workflows/ci.yml/badge.svg)
![Java 21](https://img.shields.io/badge/Java-21-orange)
![Spring Boot 4](https://img.shields.io/badge/Spring%20Boot-4.1-6DB33F)
![React 19](https://img.shields.io/badge/React-19-61DAFB)
![Cobertura](https://img.shields.io/badge/cobertura-85%25-brightgreen)

**[Ver ao vivo](https://orderhub-app-six.vercel.app/)** · **[Swagger da API](https://orderhub-api-2cyr.onrender.com/swagger-ui.html)**

> A API roda no plano gratuito do Render, que dorme após 15 minutos sem acesso. A primeira requisição pode levar até 1 minuto; as seguintes são rápidas.

![Fluxo de compra](docs/orderhub-fluxo.gif)

## Teste em 1 minuto

| Conta | E-mail | Senha |
| --- | --- | --- |
| Cliente | `cliente@orderhub.dev` | `cliente123` |
| Admin | `admin@orderhub.dev` | `admin123` |

No checkout do Stripe, use o cartão de teste `4242 4242 4242 4242`, qualquer data futura e qualquer CVC. Nenhum valor é cobrado.

## Funcionalidades

- Cadastro e login com JWT (access token de 15 min + refresh token de 7 dias), perfis `CUSTOMER` e `ADMIN`
- Cardápio público com fotos reais dos itens, busca, filtro por categoria, ordenação e paginação
- Carrinho e pedido com preço e estoque validados no servidor
- Pagamento pelo Stripe Checkout, confirmado por webhook assinado
- Máquina de status do pedido, com histórico de quem mudou e quando
- Pedido não pago expira em 30 minutos e devolve o estoque
- E-mail para o cliente a cada etapa (pedido recebido, pagamento aprovado, saiu para entrega, entregue, cancelado, expirado), com template HTML, enviado depois do commit e em segundo plano
- Avaliação do pedido entregue, com nota de 1 a 5 estrelas e comentário, e uma aba de avaliações no painel admin
- Painel admin com indicadores (faturamento, ticket médio, pedidos para despachar), gestão do cardápio e despacho de pedidos
- Interface responsiva: barra de navegação inferior no celular, linha do tempo do pedido, skeletons de carregamento e avisos (toasts) a cada ação
- Erros no padrão RFC 7807 (`ProblemDetail`) e documentação no Swagger

## Arquitetura

```mermaid
flowchart LR
    F["Front React<br/>(Vercel)"] -- "1. cria pedido e pede checkout" --> A["API Spring Boot<br/>(Render, Docker)"]
    A -- "3. URL do checkout" --> F
    A <-- JPA / Flyway --> D[("PostgreSQL<br/>(Neon)")]
    A -- "2. cria sessão" --> S["Stripe Checkout<br/>(modo teste)"]
    F -- "4. cliente paga" --> S
    S -- "5. webhook assinado" --> A
```

A página de sucesso do front nunca confirma o pagamento sozinha: quem muda o pedido para Pago é o webhook, depois de validar a assinatura do Stripe.

### Status do pedido

```mermaid
stateDiagram-v2
    [*] --> PENDING_PAYMENT: cliente cria o pedido (estoque reservado)
    PENDING_PAYMENT --> PAID: webhook do gateway
    PENDING_PAYMENT --> CANCELLED: cliente cancela (estoque volta)
    PENDING_PAYMENT --> EXPIRED: 30 min sem pagamento (estoque volta)
    PAID --> SHIPPED: admin marca "saiu para entrega"
    SHIPPED --> DELIVERED: admin confirma entrega
```

### Organização do código

```
backend/src/main/java/com/orderhub
├── auth       JWT, cadastro, login, refresh
├── catalog    itens do cardápio e categorias
├── order      agregado Order, máquina de status, expiração agendada
├── payment    PaymentGateway (Stripe e simulador), webhook idempotente
├── common     erros (ProblemDetail), paginação
├── config     segurança, CORS, OpenAPI, propriedades
└── seed       dados de demonstração
frontend/src
├── pages      cardápio, carrinho, pedidos, checkout, admin
├── auth, cart contextos de sessão e carrinho
└── lib        cliente HTTP com renovação de token, tipos, formatação
```

## Stack

| Camada | Tecnologia | Por quê |
| --- | --- | --- |
| API | Java 21, Spring Boot 4.1 (Web MVC, Data JPA, Security, Validation, Actuator) | Base sólida, com Java moderno (records, switch expressions) |
| Banco | PostgreSQL 16 + Flyway | Schema versionado em migrations, `ddl-auto=validate` |
| Autenticação | Spring Security + JJWT | Stateless, sem ir ao banco a cada requisição |
| Pagamento | Stripe Checkout (modo teste) | Checkout hospedado: o sistema nunca toca em dados de cartão |
| Front | React 19, TypeScript, Vite, React Router, TanStack Query, Tailwind CSS 4 | Cache de requisições e estados de carregamento e erro sem boilerplate |
| Testes | JUnit 5, Mockito, AssertJ, Testcontainers, Vitest, Testing Library | Testes de integração contra um PostgreSQL de verdade |
| Infra | Docker multi-stage, docker compose, GitHub Actions, Render, Neon, Vercel | Tudo no plano gratuito |

## Decisões técnicas

- **Estoque reservado na criação do pedido, com lock otimista.** `Product` tem `@Version`; duas compras simultâneas da última unidade resultam em uma aprovada e outra recusada com HTTP 409. Há um teste que dispara as duas ao mesmo tempo. Cancelar ou expirar devolve as unidades.
- **Preço e nome copiados para o item.** Mudar o produto depois não altera pedidos antigos.
- **Status só muda pelo domínio.** `Order` expõe `markAsPaid`, `ship`, `deliver`, `cancel` e `expire`; cada um confere a transição e grava o histórico. Não existe `setStatus`.
- **Webhook idempotente.** O id de cada evento do gateway é gravado; um evento repetido é ignorado. Um pagamento que chega para um pedido já cancelado não reabre o pedido e fica registrado para estorno.
- **Porta `PaymentGateway`.** O Stripe é uma implementação; trocar por Mercado Pago é escrever outra, sem mexer em pedidos.
- **Simulador de pagamento.** Com `PAYMENT_PROVIDER=fake` (padrão local), o checkout é uma página da própria API e o botão Pagar dispara um webhook assinado com HMAC que passa pelo mesmo `PaymentService` do Stripe. Assim o projeto roda sem conta no Stripe.
- **Relógio injetável (`Clock`).** Regras de prazo são testadas sem `sleep`.
- **Pedido de outro cliente devolve 404, não 403**, para não revelar que o pedido existe.
- **Soft delete de produto**, para não quebrar pedidos antigos.

## Endpoints

Documentação completa no Swagger (`/swagger-ui.html`). Todas as rotas ficam em `/api/v1`.

| Método | Rota | Acesso | Descrição |
| --- | --- | --- | --- |
| POST | `/auth/register` | público | Cria conta de cliente |
| POST | `/auth/login` | público | Devolve access e refresh token |
| POST | `/auth/refresh` | público | Renova os tokens |
| GET | `/users/me` | logado | Usuário atual |
| GET | `/products` | público | Catálogo (`?category=`, `?q=`, `?sort=price,asc`, `?page=`) |
| GET | `/products/{id}` | público | Detalhe do produto |
| GET, POST | `/categories` | público, admin | Lista e cria categorias |
| POST | `/orders` | cliente | Cria pedido e reserva o estoque |
| GET | `/orders/me` | cliente | Meus pedidos |
| GET | `/orders/{id}` | dono ou admin | Detalhe com itens e histórico |
| POST | `/orders/{id}/cancel` | dono ou admin | Cancela pedido não pago |
| POST | `/orders/{id}/checkout` | dono | Abre o checkout e devolve a URL |
| POST | `/payments/webhook` | gateway | Webhook assinado do Stripe |
| GET, POST, PUT, DELETE | `/admin/products` | admin | CRUD de produtos |
| GET | `/admin/orders` | admin | Todos os pedidos (`?status=`) |
| GET | `/admin/orders/summary` | admin | Indicadores do painel (faturamento, ticket médio, pedidos por status) |
| PATCH | `/admin/orders/{id}/status` | admin | Avança para `SHIPPED` ou `DELIVERED` |

## Rodando localmente

Com Docker, em 3 comandos (cardápio em http://localhost:5173, API em http://localhost:8080, e-mails em http://localhost:8025):

```bash
git clone https://github.com/gustavosouzza/orderhub-app.git && cd orderhub-app
cp .env.example .env
docker compose up --build
```

Sem Docker para tudo (útil para desenvolver):

```bash
docker compose up -d db                 # só o PostgreSQL
cd backend && ./mvnw spring-boot:run    # ou: mvn spring-boot:run
cd frontend && npm install && npm run dev
```

O banco começa com as contas de demonstração e 12 itens de cardápio (lanches, porções, bebidas e sobremesas). O pagamento usa o simulador até você configurar o Stripe.

### E-mails do pedido

Cada mudança de status publica um evento (`OrderStatusChanged`). O `OrderEmailListener` escuta esse evento só depois do commit (`@TransactionalEventListener`) e em outra thread (`@Async`), monta o e-mail com Thymeleaf (`templates/email/order-status.html`) e envia por SMTP. Se o envio falhar, o erro vai para o log e o pedido segue normalmente.

No `docker compose`, os e-mails vão para o [Mailpit](https://mailpit.axllent.org/), um servidor de teste: abra http://localhost:8025 para ver a caixa de entrada. Nada sai para a internet. Para enviar de verdade, preencha as variáveis `MAIL_*` do `.env` com o SMTP de um provedor como Resend ou Brevo (exemplos no `.env.example`).

![E-mails do pedido](docs/emails.png)

### Usando o Stripe localmente

1. Crie uma conta no Stripe e copie a chave secreta de teste (`sk_test_...`) em Developers > API keys.
2. Instale o [Stripe CLI](https://docs.stripe.com/stripe-cli) e rode:
   ```bash
   stripe login
   stripe listen --events checkout.session.completed,checkout.session.async_payment_succeeded,checkout.session.expired \
                 --forward-to localhost:8080/api/v1/payments/webhook
   ```
3. Copie o `whsec_...` que o comando mostra e preencha o `.env`:
   ```
   PAYMENT_PROVIDER=stripe
   STRIPE_SECRET_KEY=sk_test_...
   STRIPE_WEBHOOK_SECRET=whsec_...
   ```

## Testes

```bash
cd backend && mvn verify      # 95 testes; precisa do Docker rodando (Testcontainers)
cd frontend && npm test       # 35 testes
```

| Tipo | Ferramentas | O que cobre |
| --- | --- | --- |
| Domínio | JUnit 5, AssertJ | Transições de status, total, reserva e devolução de estoque |
| Serviços | Mockito | Orquestração de pedidos e pagamentos, idempotência do webhook |
| Gateway | JUnit | Assinatura do Stripe válida, inválida e payload adulterado |
| Integração | `@SpringBootTest`, MockMvc, Testcontainers (PostgreSQL) | Fluxo completo pela API, 401/403/404/409, expiração, concorrência no estoque |
| E-mail | Testcontainers (Mailpit) | Um e-mail por etapa, destinatário e conteúdo conferidos na caixa do Mailpit |
| Front | Vitest, Testing Library | Carrinho, login, rotas por perfil, fechamento e cancelamento do pedido, volta do pagamento, cardápio do admin |

Cobertura de linhas do back end: 85% (relatório do JaCoCo em `backend/target/site/jacoco`, publicado como artefato no CI).

## Deploy gratuito

| Parte | Serviço |
| --- | --- |
| Banco | [Neon](https://neon.com) (PostgreSQL, plano gratuito) |
| API | [Render](https://render.com) (Docker, plano gratuito) |
| Front | [Vercel](https://vercel.com) |
| Pagamento | Stripe em modo teste |

1. **Neon:** crie um projeto e copie a connection string. Monte `DATABASE_URL` como `jdbc:postgresql://<host>/<banco>?sslmode=require` e separe usuário e senha.
2. **Render:** New > Blueprint, aponte para este repositório (ele lê o `render.yaml`). Preencha as variáveis: `DATABASE_URL`, `DATABASE_USERNAME`, `DATABASE_PASSWORD`, `STRIPE_SECRET_KEY`, `PUBLIC_API_URL` (a URL do próprio Render). O `JWT_SECRET` é gerado sozinho.
3. **Vercel:** importe o repositório com Root Directory `frontend` e a variável `VITE_API_URL` com a URL do Render.
4. **De volta ao Render:** preencha `FRONTEND_URL` e `CORS_ALLOWED_ORIGINS` com a URL da Vercel.
5. **Stripe:** em Developers > Webhooks, crie um endpoint `https://<sua-api>.onrender.com/api/v1/payments/webhook` com os eventos `checkout.session.completed`, `checkout.session.async_payment_succeeded` e `checkout.session.expired`. Copie o signing secret para `STRIPE_WEBHOOK_SECRET` no Render.
6. **E-mails (opcional):** no deploy eles começam desligados (`MAIL_ENABLED=false`). Para ligar, crie uma conta num provedor (Resend ou Brevo), verifique um domínio e preencha no Render `MAIL_ENABLED=true`, `MAIL_HOST`, `MAIL_PORT`, `MAIL_USERNAME`, `MAIL_PASSWORD`, `MAIL_SMTP_AUTH=true`, `MAIL_SMTP_STARTTLS=true` e `MAIL_FROM`. Atenção: o plano gratuito do Render bloqueia as portas SMTP comuns (25, 465 e 587). Use uma porta alternativa que o provedor ofereça (o Resend, por exemplo, documenta a 2587) ou um plano pago.

## Telas

| Cardápio | Carrinho |
| --- | --- |
| ![Cardápio](docs/01-loja.png) | ![Carrinho](docs/03-carrinho.png) |
| **Pedido com linha do tempo** | **Painel admin** |
| ![Pedido](docs/09-detalhe-com-historico.png) | ![Admin](docs/08-admin-pedidos.png) |
| **Checkout simulado** | **Celular** |
| ![Checkout simulado](docs/04-checkout-simulado.png) | ![Cardápio no celular](docs/12-loja-celular.png) |

## Escopo

Fora do escopo, por decisão: frete real, nota fiscal e múltiplos vendedores.

Próximos passos: cupom de desconto, reembolso pelo painel admin, cache do catálogo com Redis e upload de imagem de produto.

## Créditos das fotos

As fotos do cardápio ficam em `frontend/public/produtos/` e vêm do [Pexels](https://www.pexels.com/), sob a [licença Pexels](https://www.pexels.com/license/) (uso gratuito, inclusive comercial, sem exigir atribuição). Os créditos ficam aqui por boa prática. Nenhuma foto mostra marca ou loja real. Se uma imagem não carregar, o card volta a mostrar a ilustração.

| Item | Arquivo | Foto original |
|---|---|---|
| X-Burger artesanal | `x-burger.jpg` | [pexels.com/photo/30500751](https://www.pexels.com/photo/30500751/) |
| X-Bacon duplo | `x-bacon.jpg` | [pexels.com/photo/38895877](https://www.pexels.com/photo/38895877/) |
| Frango crispy | `frango-crispy.jpg` | [pexels.com/photo/5474836](https://www.pexels.com/photo/5474836/) |
| Veggie burger | `veggie-burger.jpg` | [pexels.com/photo/3607284](https://www.pexels.com/photo/3607284/) |
| Batata frita | `batata-frita.jpg` | [pexels.com/photo/3926126](https://www.pexels.com/photo/3926126/) |
| Onion rings | `onion-rings.jpg` | [pexels.com/photo/40646651](https://www.pexels.com/photo/40646651/) |
| Coxinha de frango | `coxinha.jpg` | [pexels.com/photo/4842865](https://www.pexels.com/photo/4842865/) |
| Refrigerante lata | `refrigerante.jpg` | [pexels.com/photo/8879617](https://www.pexels.com/photo/8879617/) |
| Suco natural de laranja | `suco-laranja.jpg` | [pexels.com/photo/30900665](https://www.pexels.com/photo/30900665/) |
| Milkshake de chocolate | `milkshake.jpg` | [pexels.com/photo/28525200](https://www.pexels.com/photo/28525200/) |
| Brownie com sorvete | `brownie.jpg` | [pexels.com/photo/683499](https://www.pexels.com/photo/683499/) |
| Petit gâteau | `petit-gateau.jpg` | [pexels.com/photo/27819686](https://www.pexels.com/photo/27819686/) |

