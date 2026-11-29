import { and, eq } from 'drizzle-orm';
import type { Banco } from '../db';
import { canais, mudancasStatus, type StatusProjeto } from '../db/schema';
import { dataValida } from '../regras';

/** Toda operação devolve um erro (mensagem para a tela) ou ok, com o id criado quando houver. */
export type Resultado = { erro: string } | { ok: true; id?: number };

export const erro = (mensagem: string): Resultado => ({ erro: mensagem });
export const ok = (id?: number): Resultado => ({ ok: true, id });

export type Transacao = Parameters<Parameters<Banco['transaction']>[0]>[0];

/** Origem de um registro: vazio = no sistema; senão o canal e a data da mensagem original. */
export type Origem = { canalOrigemId: number | null; dataOrigem: string | null };

/** RB11: se veio por um canal, o canal tem que ser do editor e estar ativo, e a data da mensagem é obrigatória. */
export async function validarOrigem(db: Banco, editorId: number, origem: Origem): Promise<string | null> {
  if (origem.canalOrigemId == null) return null;
  const [canal] = await db
    .select({ id: canais.id })
    .from(canais)
    .where(and(eq(canais.id, origem.canalOrigemId), eq(canais.editorId, editorId), eq(canais.ativo, true)));
  if (!canal) return 'Canal de origem inválido ou desativado.';
  if (!dataValida(origem.dataOrigem)) return 'Informe a data da mensagem original (RB11).';
  return null;
}

/** Colunas de origem prontas para gravar (sem canal, não guarda data de origem). */
export function colunasOrigem(origem: Origem) {
  return {
    canalOrigemId: origem.canalOrigemId,
    dataOrigem: origem.canalOrigemId == null ? null : origem.dataOrigem,
  };
}

/** Registra a MudancaStatus (RF06). Quem chama atualiza o status do projeto. */
export async function registrarMudancaStatus(
  tx: Transacao,
  projetoId: number,
  anterior: StatusProjeto,
  novo: StatusProjeto,
  autorId: number,
) {
  if (anterior === novo) return;
  await tx.insert(mudancasStatus).values({ projetoId, anterior, novo, autorId });
}
