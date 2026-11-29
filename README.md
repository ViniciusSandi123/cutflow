# CutFlow · MVP (Next.js + TypeScript + Postgres)

Protótipo navegável do CutFlow para a validação da Etapa 5. Mesmas telas e regras do MVP em C#,
agora em Next.js, para publicar de graça na Vercel com um Postgres do Neon.

- **Stack:** Next.js 16 (App Router, Server Actions) · React 19 · TypeScript · Drizzle ORM · Postgres
- **Login:** só o editor faz login (cookie assinado). O cliente não entra no sistema no MVP:
  o editor registra o que o cliente mandou pelo WhatsApp, Discord ou outro canal.

## Como o código segue o trabalho

| Trabalho (Etapas 3 e 4) | Código |
|---|---|
| Diagrama de classes (5.1 e 5.2) | `lib/db/schema.ts` |
| `Usuario` abstrata → `Editor` / `Cliente` | tabela única `usuarios` com a coluna `tipo` |
| `Registro` abstrata | função `registro()`: colunas comuns copiadas em cada tabela filha |
| `/situacaoPrazo` (derivado) | calculado em `lib/regras.ts`, não é gravado |
| Controles dos diagramas de sequência | `lib/controles/fluxo.ts` (briefing, versão, solicitação, aprovação, entrega) |
| Fronteiras (telas) | `app/(app)/...` e `components/` |
| Regras RB01–RB18 | `lib/controles/*` (cada mensagem de erro cita a regra) |

## Publicar na Vercel (uma vez)

1. **Suba esta pasta para um repositório no GitHub** (pode ser o repositório do trabalho;
   nesse caso esta pasta fica como subpasta, ex.: `cutflow-next/`).
2. Na Vercel: **Add New… → Project → Import** o repositório.
   - Se o projeto estiver numa subpasta, em **Root Directory** escolha `cutflow-next`.
   - Framework: Next.js (detecta sozinho). Não precisa mudar comandos.
3. Em **Environment Variables**, crie `AUTH_SECRET` com um texto aleatório de 32+ caracteres
   (é a chave que assina o cookie de login; não precisa decorar).
4. Clique em **Deploy**. O primeiro deploy sobe mesmo sem banco (ele só avisa que pulou as migrações).
5. No projeto da Vercel: **Storage → Create Database → Neon (Postgres)** → plano gratuito →
   conecte ao projeto. A Vercel cria a variável `DATABASE_URL` sozinha.
6. **Deployments → ⋯ → Redeploy.** Agora o build roda `scripts/migrar.mjs` e cria as tabelas no Neon.
7. Abra o link `*.vercel.app`, clique em **Criar conta** e use.

> Sem GitHub? Na pasta do projeto: `npx vercel` (faz login e publica), depois
> `npx vercel env add AUTH_SECRET`, conecte o Neon pelo painel (passo 5) e rode `npx vercel --prod`.

## Rodar no seu computador

Precisa de Node 20+ e de um Postgres (pode ser o próprio Neon).

```bash
npm install
cp .env.example .env.local      # preencha DATABASE_URL e AUTH_SECRET
# ou, se já ligou o projeto na Vercel: npx vercel env pull .env.local
npm run db:migrar               # cria as tabelas
npm run dev                     # http://localhost:3000
```

## Mudou o modelo?

Edite `lib/db/schema.ts` e gere a migração: `npm run db:gerar`. Ela vai para `drizzle/` e é aplicada
no próximo build (ou com `npm run db:migrar`).

## Testes das regras

`scripts/testar-regras.ts` percorre o fluxo inteiro (briefing → versões → pedidos → aprovação → entrega)
e confere cada regra de negócio contra um banco de teste:

```bash
npx tsx --env-file=.env.local scripts/testar-regras.ts
```

Use um banco de teste: o script cria editores novos a cada execução.
