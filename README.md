# Tessera

App pessoal de **repetição espaçada** para estudar **inglês e italiano**, com foco em repertório (saber o momento certo de usar cada expressão), banco de vocabulário, áudio, treino de gramática e streak.

## Princípios

- **Confiabilidade primeiro:** offline-first. Estudar nunca depende de internet; cada resposta é salva na hora.
- **Celular e computador:** PWA instalável, com progresso sincronizado.
- **Repetição espaçada com FSRS** (`ts-fsrs`), com sessões por tempo disponível (Ideal, Bom, Médio, Curtinho).
- **Conteúdo próprio:** currículo original em inglês e italiano, mais cartas criadas pelo usuário.

## Stack

Next.js 16 (App Router, PWA) · Tailwind 4 · Framer Motion · Supabase (auth + Postgres, RLS) · Vercel

## Rodando localmente

```bash
cp .env.example .env.local   # preencha com a URL e a chave publishable do Supabase
npm install
npm run dev
```

## Estrutura

- `app/` rotas: `/` apresentação, `/entrar` login/cadastro, `/(app)` área logada (início, repertório, palavras, progresso)
- `components/` marca animada, barra inferior, menu da conta
- `lib/` cliente Supabase e autenticação (sessão persistente: entra direto depois do primeiro login)
- `branding/` logos e ícones (SVG)

## Status

Fase 1 concluída: fundação, design, apresentação, login, casca do app. Próximo: motor FSRS, tela de estudo e sincronização offline.

## Testes

```bash
npm test   # FSRS, filas por modo de tempo, dia de estudo (virada às 4h) e streak
```

## Como funciona o offline

Tudo o que você estuda é gravado primeiro no aparelho (IndexedDB, via Dexie), na hora de cada resposta. Uma fila de envio leva os registros ao Supabase quando há internet; revisões são imutáveis e idempotentes, então reenviar nunca duplica nem perde nada.
