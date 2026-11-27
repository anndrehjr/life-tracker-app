<div align="center">

# 🏋️ Life Tracker

### Dieta, treinos e peso em um só painel, para cada cliente da sua plataforma.

Painel de saúde **multi-cliente**: cada conta enxerga apenas os próprios dados, isolados no banco por *Row-Level Security*. Funciona no celular e pode ser instalado como app (PWA).

![Painel do Life Tracker](docs/screenshots/01-painel.png)

</div>

> Todos os dados das capturas de tela são **fictícios** (gerados por `scripts/seed-demo.mjs`).

## O problema que resolve

Quem treina e controla a alimentação acaba com planilhas de peso, aplicativos de calorias e anotações de treino separados. O Life Tracker reúne tudo em um painel e ainda permite atender **vários clientes** (academias, nutricionistas, grupos) em uma única instalação, sem que um veja os dados do outro.

## O que ele faz

| | |
|---|---|
| ![Nutrição](docs/screenshots/02-nutricao.png) | **Nutrição.** Refeições do dia com calorias, proteínas, carboidratos e gorduras, catálogo de alimentos (global e próprio) e dashboard. |
| ![Treinos](docs/screenshots/03-treinos.png) | **Treinos.** Treino do dia, treinos ABC reutilizáveis, progressão de carga, metabolismo basal e **13 modalidades** (musculação, corrida, ciclismo, natação, yoga e outras), com gasto calórico por MET. |
| ![Suplementos](docs/screenshots/04-suplementos.png) | **Suplementos.** Cadastro, horários e check diário de vitaminas e suplementos. |

Também: **painel** com peso, IMC, sequência de dias, evolução do peso, meta e conquistas; **registro diário** de peso, calorias e déficit; **Painel Master** para criar, bloquear e auditar clientes; **conta** com troca de senha, exportação e pedido de exclusão dos dados (LGPD); páginas de termos e privacidade; **PWA** com página offline.

<img src="docs/screenshots/06-celular.png" width="260" alt="Painel no celular" />

## Como funciona

- **Isolamento por cliente (tenant).** Toda leitura e escrita nas tabelas de domínio passa por `withTenant()`, que define `app.current_tenant` na transação. As políticas de *Row-Level Security* (com `FORCE`) fecham por padrão: sem tenant, nenhuma linha é retornada.
- **Perfis:** `master` (gerencia clientes, sem tenant), `cliente_admin` e `member` (usuários do cliente).
- **Autenticação própria:** senhas com bcrypt, sessões em tabela com cookie `HttpOnly`, bloqueio por tentativas, rate limit, proteção CSRF por `Origin` e auditoria (`audit_logs`).
- **Validação** de todas as entradas com Zod.

![Tela de login](docs/screenshots/05-login.png)

## Tecnologias

| Camada | Tecnologia |
|---|---|
| Interface | Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS 4, Radix UI / shadcn/ui, Recharts |
| API e dados | Rotas do Next.js (Node), PostgreSQL 16 (`pg`), Zod, bcryptjs, Nodemailer |
| Testes | Vitest (48 unitários + 24 de integração) |
| Execução | Docker (`Dockerfile` multi-stage, saída `standalone`) |

## Executar localmente

Requisitos: **Node.js 20.9+** e **PostgreSQL 16** (testado no Windows com Node 22).

> ⚠️ Use um usuário de banco que **não seja superusuário**: a Row-Level Security não se aplica a superusuários.

```bash
# 1) Banco: crie um usuário comum e um banco (exemplo no psql)
#    CREATE ROLE lifetracker LOGIN PASSWORD 'troque-esta-senha';
#    CREATE DATABASE lifetracker OWNER lifetracker;

# 2) Dependências e variáveis
npm ci
cp .env.example .env.local        # ajuste DATABASE_URL (e APP_PUBLIC_ORIGIN, se mudar a porta)

# 3) Estrutura do banco (db/migrations/001..007) e conta Master
npm run db:migrate
MASTER_EMAIL=voce@exemplo.com MASTER_PASSWORD='uma-senha-longa-aqui' npm run create-master

# 4) Rodar
npm run build && npm start        # http://localhost:3000   (ou: npm run dev)
```

No PowerShell, troque `VAR=valor comando` por `$env:VAR='valor'; comando`.

Entre em `http://localhost:3000/login` com a conta Master para criar clientes em **Painel Master → Novo cliente**. Observação: o `npm start` emite um aviso do Next.js por causa da saída `standalone`; ele não impede a execução.

### Dados de demonstração (fictícios)

Com o app no ar e a conta Master criada:

```bash
MASTER_EMAIL=voce@exemplo.com MASTER_PASSWORD='uma-senha-longa-aqui' npm run seed:demo
```

Cria o cliente **Academia Exemplo** com a usuária fictícia `demo@exemplo.local` (senha em `demo-credenciais.json`, ignorado pelo Git), alimentos, suplementos, treinos e 22 dias de registros. O script recusa qualquer endereço que não seja local e respeita o limite de 60 gravações por minuto (leva cerca de 2 minutos).

### Variáveis de ambiente

| Variável | Para que serve |
|---|---|
| `DATABASE_URL` | Conexão PostgreSQL |
| `APP_PUBLIC_ORIGIN` | Origem pública do app, usada na proteção CSRF e nos links de e-mail (ex.: `http://localhost:3000`) |
| `SMTP_USER`, `SMTP_PASS`, `SMTP_FROM` | Opcionais. Sem elas, o envio de e-mail (redefinição de senha, convites) fica desativado |

## Testes

```bash
npm test                         # 48 testes unitários
cp .env.test.example .env.test   # ajuste a senha do Master
npm run test:integration         # 24 testes contra o app local em execução (TEST_BASE_URL)
```

Os testes de integração criam clientes de teste ("TESTE AUTOMATIZADO…"); rode-os só contra uma instância local ou de teste. Eles esgotam o limite de tentativas de login por IP: se repetir a execução em sequência, reinicie o app.

## Estrutura

```
app/             Páginas e rotas de API (App Router)
components/      Componentes de interface
lib/             Banco (withTenant), autenticação, validação (Zod), cálculos de metabolismo e treino
db/migrations/   001 esquema base · 002 multi-tenant e RLS · 003 papéis · 004–006 evoluções · 007 catálogo global
scripts/         migrate, create-master, seed-demo
tests/           unit/ e integration/
```
