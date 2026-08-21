# Security Notes

## Escopo

Aurea Finance é **local-first / single-user**. Este documento registra o threat model e achados sem republicar segredos.

## O que NÃO deve ir para o Git

- `.env` / tokens / API keys
- `data/*.sqlite*` com dados reais
- `Money.xlsx` pessoal
- exports CSV/XLSX com movimentações reais
- backups em `backups/`

O `.gitignore` já cobre os casos principais.

## Achados desta revisão

### 1) Bootstrap com dados sensíveis (corrigido no HEAD; histórico pendente)

`lib/money-bootstrap.ts` continha registros financeiros reais/pessoais (instituições, nomes e narrativa de gastos de um workbook real).  
**Ação:** working tree substituída por dataset 100% sintético (`f28eeae`) — contas, cartões, faturas, reservas e posições fictícias, verificados por scan automatizado.  
**Pendente:** os commits antigos permanecem alcançáveis no histórico Git; remoção definitiva exige rewrite de histórico (gate humano — ver `HISTORY_REWRITE_PLAN.md`).

### 2) Sem autenticação (by design)

Server Actions e `POST /api/import/analyze` não exigem login.  
**Mitigação:** uso local; não expor porta publicamente; documentar em deploy.

### 3) Upload XLSX

Limites de tamanho/linhas em `lib/constants.ts`. Ainda assim, parsers `xlsx` têm histórico de CVEs — manter dependência atualizada e limites ativos.

### 4) Next.js advisory

`next@15.2.0` emitiu warning de vulnerabilidade conhecida no install.  
**Follow-up recomendado:** upgrade para patch seguro assim que validado com typecheck/build.

### 5) Segredos

Nenhum `.env` real commitado. `.env.example` só contém `DATABASE_URL` e nome público do app.

## Política de resposta

Se um segredo real for encontrado no histórico Git:

1. **Não** republicar o valor em issues/docs
2. Rotacionar credencial
3. Remover do histórico (`git filter-repo` / BFG) se necessário
4. Registrar aqui apenas o tipo do achado e a data
