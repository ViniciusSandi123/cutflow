/** UC11 Manter projetos (RF03), UC02 Consultar projeto, UC17/UC18 Painel de prazos (RF16, RF17). */
import { and, asc, count, eq, notInArray } from 'drizzle-orm';
import type { Banco } from '../db';
import {
  projetos,
  revisoesBriefing,
  solicitacoes,
  usuarios,
  versoes,
  type Complexidade,
  type StatusProjeto,
} from '../db/schema';
import { diasEntre, hoje, situacaoPrazo, type SituacaoPrazo } from '../regras';
import { erro, ok, type Resultado } from './comum';

export type ProjetoResumo = {
  id: number;
  titulo: string;
  cliente: string;
  status: StatusProjeto;
  prazoEntrega: string;
  situacaoPrazo: SituacaoPrazo;
  diasRestantes: number;
  pendentes: number;
};

/** Painel (somenteEmAndamento = true): sem Entregue/Cancelado, ordenado pelo prazo, com o alerta calculado. */
export async function listarResumo(db: Banco, editorId: number, somenteEmAndamento: boolean): Promise<ProjetoResumo[]> {
  const pendentes = db
    .select({ projetoId: versoes.projetoId, qtd: count().as('qtd_pendentes') })
    .from(solicitacoes)
    .innerJoin(versoes, eq(versoes.id, solicitacoes.versaoId))
    .where(eq(solicitacoes.situacao, 'Pendente'))
    .groupBy(versoes.projetoId)
    .as('pendentes');

  const filtros = [eq(projetos.editorId, editorId)];
  if (somenteEmAndamento) filtros.push(notInArray(projetos.status, ['Entregue', 'Cancelado']));

  const linhas = await db
    .select({
      id: projetos.id,
      titulo: projetos.titulo,
      cliente: usuarios.nome,
      status: projetos.status,
      prazoEntrega: projetos.prazoEntrega,
      pendentes: pendentes.qtd,
    })
    .from(projetos)
    .innerJoin(usuarios, eq(usuarios.id, projetos.clienteId))
    .leftJoin(pendentes, eq(pendentes.projetoId, projetos.id))
    .where(and(...filtros))
    .orderBy(asc(projetos.prazoEntrega), asc(projetos.id));

  const dataHoje = hoje();
  return linhas.map((l) => ({
    ...l,
    pendentes: Number(l.pendentes ?? 0),
    situacaoPrazo: situacaoPrazo(l.prazoEntrega, l.status, dataHoje),
    diasRestantes: diasEntre(dataHoje, l.prazoEntrega),
  }));
}

/** UC02 Consultar projeto: o projeto com todas as composições (revisões, versões, pedidos, histórico). */
export async function carregarCompleto(db: Banco, editorId: number, id: number) {
  const nomeAutor = { autor: { columns: { nome: true } } } as const;
  const nomeCanal = { canalOrigem: { columns: { nome: true } } } as const;

  const projeto = await db.query.projetos.findFirst({
    where: and(eq(projetos.id, id), eq(projetos.editorId, editorId)),
    with: {
      cliente: { columns: { id: true, nome: true } },
      revisoes: { with: { ...nomeAutor, ...nomeCanal }, orderBy: (r, { desc }) => [desc(r.numero)] },
      mudancasStatus: { with: nomeAutor, orderBy: (m, { desc }) => [desc(m.dataHora), desc(m.id)] },
      versoes: {
        orderBy: (v, { desc }) => [desc(v.numero)],
        with: {
          ...nomeAutor,
          aprovacao: { with: { ...nomeAutor, ...nomeCanal } },
          solicitacoes: {
            orderBy: (s, { desc }) => [desc(s.dataHora), desc(s.id)],
            with: {
              ...nomeAutor,
              ...nomeCanal,
              mudancas: { with: nomeAutor, orderBy: (m, { asc }) => [asc(m.dataHora), asc(m.id)] },
            },
          },
        },
      },
    },
  });
  if (!projeto) return null;
  return { ...projeto, situacaoPrazo: situacaoPrazo(projeto.prazoEntrega, projeto.status) };
}

export type ProjetoCompleto = NonNullable<Awaited<ReturnType<typeof carregarCompleto>>>;

export type EntradaProjeto = {
  titulo: string;
  descricao: string;
  complexidade: Complexidade;
  prazoEntrega: string | null;
  clienteId: number | null;
};

async function validarProjeto(db: Banco, editorId: number, entrada: EntradaProjeto): Promise<string | null> {
  if (!entrada.titulo.trim()) return 'Informe o título do projeto.';
  if (!entrada.prazoEntrega) return 'Informe o prazo de entrega.';
  if (entrada.complexidade !== 'Simples' && entrada.complexidade !== 'Complexo') return 'Complexidade inválida.';
  if (entrada.clienteId == null) return 'Escolha um cliente válido.';
  const [cliente] = await db
    .select({ id: usuarios.id })
    .from(usuarios)
    .where(and(eq(usuarios.id, entrada.clienteId), eq(usuarios.tipo, 'Cliente'), eq(usuarios.editorId, editorId)));
  if (!cliente) return 'Escolha um cliente válido.'; // RB01
  return null;
}

export async function criarProjeto(db: Banco, editorId: number, entrada: EntradaProjeto): Promise<Resultado> {
  const falha = await validarProjeto(db, editorId, entrada);
  if (falha) return erro(falha);

  const [projeto] = await db
    .insert(projetos)
    .values({
      titulo: entrada.titulo.trim(),
      descricao: entrada.descricao.trim(),
      complexidade: entrada.complexidade,
      prazoEntrega: entrada.prazoEntrega!,
      status: 'Briefing',
      dataCriacao: hoje(),
      editorId,
      clienteId: entrada.clienteId!,
    })
    .returning({ id: projetos.id });
  return ok(projeto.id);
}

export async function atualizarProjeto(
  db: Banco,
  editorId: number,
  entrada: EntradaProjeto & { id: number },
): Promise<Resultado> {
  const [projeto] = await db
    .select({ id: projetos.id, prazoEntrega: projetos.prazoEntrega })
    .from(projetos)
    .where(and(eq(projetos.id, entrada.id), eq(projetos.editorId, editorId)));
  if (!projeto) return erro('Projeto não encontrado.');

  // O campo de prazo vem desabilitado (vazio) quando já existe briefing: mantém o atual.
  const [{ qtd }] = await db
    .select({ qtd: count() })
    .from(revisoesBriefing)
    .where(eq(revisoesBriefing.projetoId, entrada.id));
  const temBriefing = qtd > 0;
  const prazoEntrega = temBriefing && !entrada.prazoEntrega ? projeto.prazoEntrega : entrada.prazoEntrega;

  const falha = await validarProjeto(db, editorId, { ...entrada, prazoEntrega });
  if (falha) return erro(falha);

  // Restrição 5.3: depois que existe briefing, o prazo muda pelo briefing (fica registrado, RB04)
  if (temBriefing && prazoEntrega !== projeto.prazoEntrega) {
    return erro('Este projeto já tem briefing: altere o prazo pelo briefing, para a mudança ficar registrada.');
  }

  await db
    .update(projetos)
    .set({
      titulo: entrada.titulo.trim(),
      descricao: entrada.descricao.trim(),
      complexidade: entrada.complexidade,
      clienteId: entrada.clienteId!,
      prazoEntrega: prazoEntrega!,
    })
    .where(eq(projetos.id, entrada.id));
  return ok(entrada.id);
}
