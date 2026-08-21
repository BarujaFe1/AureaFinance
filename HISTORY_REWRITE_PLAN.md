# HISTORY_REWRITE_PLAN.md

**STATUS: PLANO PREPARADO — NÃO EXECUTADO.**
`HISTORY_REWRITE_RECOMMENDED = YES`
`HISTORY_REWRITE_APPROVED = NO`

Este documento é um gate humano. Nenhum comando desta seção foi executado. A execução só ocorre após aprovação explícita do dono do repositório.

---

## 1. Por que é necessário

O repositório público `BarujaFe1/AureaFinance` contém, **alcançáveis no histórico Git**, registros financeiros reais/pessoais:

- Commit raiz `004e2cb` ("Initial clean import") introduziu `lib/money-bootstrap.ts` com ~3098 linhas de lançamentos com aparência pessoal: NuBank ×120, MercadoPago ×164, SmartFit, XP, "Mesada Olga", entre outros.
- `scripts/seed.ts` e serviços carregaram identificadores pessoais até a sanitização.
- `google-apps-script/export-to-csv.gs` expôs instituições reais + layout da planilha pessoal até `7a0d57d`.

A árvore atual (HEAD) está 100% sintética desde `f28eeae` — mas remover dados de uma commit não os remove das anteriores. Qualquer pessoa pode extrair os valores via `git log`/`git show` de commits antigos.

## 2. Inventário verificado (2026-08-21)

| Item | Valor |
|---|---|
| Refs afetadas | `main`, `fix/aurea-publication-hardening`, `chore/portfolio-quality-pass` (todas descendem do root contaminado) |
| Commits carregando padrões reais | ~7 por padrão (`git log --all -S` para NuBank/MercadoPago/SmartFit/Mesada Olga) |
| First Changed Commit | `004e2cb` (raiz) ⇒ **todo SHA posterior muda** |
| Branch | `fix/aurea-publication-hardening` @ `c579387` (24 commits) |
| Tags | 0 |
| Releases | 0 |
| PRs abertos/históricos | 0 |
| LFS | não utilizado |
| Forks/contribuidores externos | nenhum conhecido (repo solo) |

Consequência estrutural: como a contaminação está no commit raiz, qualquer purge reescreve 100% do histórico — todos os SHAs, incluindo os limpos, mudam.

## 3. Estratégias candidatas

### Opção A — `git filter-repo --replace-text` (preserva a forma da história)

Substitui strings sensíveis por equivalentes sintéticos em todos os blobs.

1. Backup completo (seção 4).
2. `rules.txt` (exemplos — lista final gerada por scan):
   ```text
   NuBank==>Banco Demo A
   MercadoPago==>Carteira Demo
   SmartFit==>Academia Demo
   Mesada Olga==>Bônus Demo
   felipebaruja@usp.br==>contato@example.com
   ```
3. Execução:
   ```bash
   git filter-repo --replace-text rules.txt --force
   ```
4. Re-adicionar remote e force-push de todas as refs (gate adicional).

Prós: mantém mensagens/datas/número de commits. Contras: exige varrer padrões residuais (valores numéricos permanecem mesmo após troca de nomes); risco de deixar resto.

### Opção B — Recomeço de história (orphan root sintético) — RECOMENDADA

Para repo de portfólio solo, mais simples e garantida:

1. Backup completo (seção 4).
2. Criar histórico órfão a partir da árvore atual já sintética:
   ```bash
   git checkout --orphan clean-root
   git commit -m "chore: synthetic portfolio baseline"
   # rebase/cherry-pick dos commits de valor OU squash único
   ```
3. Publicar como `main`; arquivar repo antigo como privado ou deletar após verificação.

Prós: impossível vazar resíduo (números, datas e padrões somem junto); custo zero de engenharia reversa. Contras: perde granularidade dos commits antigos (mitigado pelo backup + pela natureza de portfólio).

### Purga de paths independente da opção

Paths que nunca devem voltar ao público em nenhuma época:

```text
data/*.sqlite*        (banco local, hoje gitignored)
*.xlsx                (planilha real, hoje ausente)
backups/
```

## 4. Backups obrigatórios ANTES de executar

```bash
git bundle create aurea-pre-rewrite.bundle --all
git clone --mirror https://github.com/BarujaFe1/AureaFinance aurea-mirror.git
Get-FileHash aurea-pre-rewrite.bundle   # registrar SHA256 aqui quando executar
```

Guardar bundle+mirror offline (fora do repo e do Drive sincronizado). Sem estes checksums registrados, NÃO iniciar.

## 5. Limpeza server-side (GitHub)

Após force-push:

- Contato GitHub Support para invalidar views/caches de commits órfãos (dangling commits ficam acessíveis por SHA por tempo indeterminado).
- Se Opção B com repo novo: simplesmente publicar repo novo e tornar o antigo privado — elimina a superfície sem depender de Support.

## 6. Rollback

- Restaurar refs do mirror: `git fetch aurea-mirror && git reset --hard <sha>` por ref.
- Republicar do bundle se necessário.
- Janela de execução sugerida: única sessão, sem pushes paralelos.

## 7. Verificação pós-rewrite (obrigatória)

```bash
# em clone FRESCO do remote reescrito:
git log --all -S"NuBank" --oneline          # expect: vazio
git log --all -S"MercadoPago" --oneline     # expect: vazio
git log --all -S"SmartFit" --oneline        # expect: vazio
git log --all -S"Mesada Olga" --oneline     # expect: vazio
git log --all -S"felipebaruja@usp.br"       # decidir política de email antes
pnpm install --frozen-lockfile && pnpm db:migrate && pnpm db:seed
pnpm lint && pnpm typecheck && pnpm test && pnpm build    # expect: 116/116 + build ok
```

Critério de sucesso: zero matches de padrões em todas as refs + gates verdes no clone limpo + bundle pré-rewrite guardado.

## 8. Decisão pendente (humano)

- [ ] Escolher Opção A ou B
- [ ] Definir política do email do autor nos commits antigos
- [ ] Autorizar execução e force-push (gates adicionais)
