/**
 * Os fluxos dos diagramas de sequência da Etapa 4.
 * Cada função faz o papel de um "Controle" (ControleBriefing, ControleVersao, ControleSolicitacao…):
 * recebe o pedido da tela, aplica as regras de negócio e grava os registros.
 */
import { and, count, desc, eq, max } from 'drizzle-orm';
import type { Banco } from '../db';
import {
  aprovacoes,
  mudancasSituacao,
  projetos,
  revisoesBriefing,
  solicitacoes,
  versoes,
  type SituacaoSolicitacao,
  type StatusProjeto,
} from '../db/schema';
import { dataValida, encerrado, hoje, lerLinhas, lerTempo, linkValido, SITUACOES, STATUS } from '../regras';
import { colunasOrigem, erro, ok, registrarMudancaStatus, validarOrigem, type Origem, type Resultado } from './comum';

async function buscarProjeto(db: Banco, editorId: number, projetoId: number) {
  const [projeto] = await db
    .select()
    .from(projetos)
    .where(and(eq(projetos.id, projetoId), eq(projetos.editorId, editorId)));
  return projeto ?? null;
}

/** Versão + projeto dono, só se o projeto for do editor. */
async function buscarVersao(db: Banco, editorId: number, versaoId: number) {
  const [linha] = await db
    .select({ versao: versoes, projeto: projetos })
    .from(versoes)
    .innerJoin(projetos, eq(projetos.id, versoes.projetoId))
    .where(and(eq(versoes.id, versaoId), eq(projetos.editorId, editorId)));
  return linha ?? null;
}

async function contarPendentes(db: Banco, projetoId: number) {
  const [{ qtd }] = await db
    .select({ qtd: count() })
    .from(solicitacoes)
    .innerJoin(versoes, eq(versoes.id, solicitacoes.versaoId))
    .where(and(eq(versoes.projetoId, projetoId), eq(solicitacoes.situacao, 'Pendente')));
  return qtd;
}

// ---------- UC13 Atualizar status do projeto (RF06, RB03) ----------
export async function mudarStatus(
  db: Banco,
  editorId: number,
  entrada: { projetoId: number; novo: StatusProjeto },
): Promise<Resultado> {
  const projeto = await buscarProjeto(db, editorId, entrada.projetoId);
  if (!projeto) return erro('Projeto não encontrado.');
  const { novo } = entrada;

  if (!STATUS.includes(novo)) return erro('Status inválido.');
  if (encerrado(projeto.status)) return erro('Projeto entregue ou cancelado não muda mais de status.');
  if (novo === projeto.status) return erro('O projeto já está nesse status.');
  if (novo === 'Aprovado') return erro('Para aprovar, use "Aprovar versão" na versão mais recente (RB12, RB16).');
  if (novo === 'Entregue') return erro('Para entregar, use "Registrar entrega" com o link final (RB13).');

  if (novo === 'EmEdicao') {
    const [{ qtd }] = await db
      .select({ qtd: count() })
      .from(revisoesBriefing)
      .where(eq(revisoesBriefing.projetoId, projeto.id));
    if (qtd === 0) {
      return erro('Registre o briefing (objetivo, estilo, duração e prazo) antes de iniciar a edição (RB03).');
    }
  }

  await db.transaction(async (tx) => {
    await registrarMudancaStatus(tx, projeto.id, projeto.status, novo, editorId);
    await tx.update(projetos).set({ status: novo }).where(eq(projetos.id, projeto.id));
  });
  return ok(projeto.id);
}

// ---------- UC04 / UC05 Registrar e alterar briefing (RF07, RF08, RB04, RB05) — ControleBriefing ----------
export type EntradaBriefing = Origem & {
  projetoId: number;
  objetivo: string;
  estilo: string;
  duracao: string;
  prazo: string | null;
  referencias: string;
  motivo: string;
};

export async function registrarBriefing(db: Banco, editorId: number, entrada: EntradaBriefing): Promise<Resultado> {
  const projeto = await buscarProjeto(db, editorId, entrada.projetoId);
  if (!projeto) return erro('Projeto não encontrado.');

  if (encerrado(projeto.status)) return erro('Projeto entregue ou cancelado não aceita mudanças no briefing.');

  const objetivo = entrada.objetivo.trim();
  const estilo = entrada.estilo.trim();
  const duracao = entrada.duracao.trim();
  const motivo = entrada.motivo.trim();
  if (!objetivo || !estilo || !duracao || !dataValida(entrada.prazo)) {
    return erro('Objetivo, estilo, duração e prazo são obrigatórios.');
  }
  const prazo = entrada.prazo;
  const referencias = lerLinhas(entrada.referencias);

  const [anterior] = await db
    .select()
    .from(revisoesBriefing)
    .where(eq(revisoesBriefing.projetoId, projeto.id))
    .orderBy(desc(revisoesBriefing.numero))
    .limit(1);

  if (anterior) {
    const nadaMudou =
      anterior.objetivo === objetivo &&
      anterior.estilo === estilo &&
      anterior.duracao === duracao &&
      anterior.prazo === prazo &&
      anterior.referencias.length === referencias.length &&
      anterior.referencias.every((r, i) => r === referencias[i]);
    if (nadaMudou) return erro('Nenhum campo foi alterado.');

    if (projeto.status !== 'Briefing' && !motivo) {
      return erro('A edição já começou: informe o motivo da mudança (RB05).');
    }
  }

  const erroOrigem = await validarOrigem(db, editorId, entrada);
  if (erroOrigem) return erro(erroOrigem);

  await db.transaction(async (tx) => {
    // RB04: nunca sobrescreve, sempre cria uma nova revisão
    await tx.insert(revisoesBriefing).values({
      projetoId: projeto.id,
      numero: (anterior?.numero ?? 0) + 1,
      objetivo,
      estilo,
      duracao,
      prazo,
      referencias,
      motivo: motivo || null,
      autorId: editorId,
      ...colunasOrigem(entrada),
    });
    // Restrição 5.3: o prazo do projeto acompanha o briefing mais recente
    await tx.update(projetos).set({ prazoEntrega: prazo }).where(eq(projetos.id, projeto.id));
  });
  return ok(projeto.id);
}

// ---------- UC14 Registrar versão (RF09, RB06, RB07) — ControleVersao ----------
export async function registrarVersao(
  db: Banco,
  editorId: number,
  entrada: { projetoId: number; linkDrive: string; observacoes: string },
): Promise<Resultado> {
  const projeto = await buscarProjeto(db, editorId, entrada.projetoId);
  if (!projeto) return erro('Projeto não encontrado.');

  if (projeto.status !== 'EmEdicao' && projeto.status !== 'EmRevisao') {
    return erro('Só é possível registrar versão com o projeto Em edição ou Em revisão.');
  }
  if (!linkValido(entrada.linkDrive)) return erro('Informe um link válido (ex.: o link do Google Drive).');

  const id = await db.transaction(async (tx) => {
    const [{ ultimo }] = await tx
      .select({ ultimo: max(versoes.numero) })
      .from(versoes)
      .where(eq(versoes.projetoId, projeto.id));

    const [versao] = await tx
      .insert(versoes)
      .values({
        projetoId: projeto.id,
        numero: (ultimo ?? 0) + 1, // RB06
        linkDrive: entrada.linkDrive.trim(),
        observacoes: entrada.observacoes.trim(),
        autorId: editorId,
      })
      .returning({ id: versoes.id });

    // RB07: versão nova coloca o projeto Em revisão
    await registrarMudancaStatus(tx, projeto.id, projeto.status, 'EmRevisao', editorId);
    await tx.update(projetos).set({ status: 'EmRevisao' }).where(eq(projetos.id, projeto.id));
    return versao.id;
  });
  return ok(id);
}

// ---------- UC06 + UC07 Registrar solicitação de alteração (RF10, RB08, RB11, RB14) — ControleSolicitacao ----------
export type EntradaSolicitacao = Origem & { versaoId: number; descricao: string; tempoVideo: string };

export async function registrarSolicitacao(
  db: Banco,
  editorId: number,
  entrada: EntradaSolicitacao,
): Promise<Resultado> {
  const achou = await buscarVersao(db, editorId, entrada.versaoId);
  if (!achou) return erro('Versão não encontrada.');
  const { projeto } = achou;

  if (encerrado(projeto.status)) return erro('Projeto entregue ou cancelado não aceita pedidos (RB14).');
  if (projeto.status === 'Aprovado') {
    return erro('O projeto já foi aprovado. Para pedir mais alterações, volte o status para Em edição.');
  }
  const descricao = entrada.descricao.trim();
  if (!descricao) return erro('Descreva a alteração.');

  const segundos = lerTempo(entrada.tempoVideo);
  if (segundos === undefined) return erro('Use o formato mm:ss para o tempo do vídeo (ex.: 01:32).');

  const erroOrigem = await validarOrigem(db, editorId, entrada);
  if (erroOrigem) return erro(erroOrigem);

  const [solicitacao] = await db
    .insert(solicitacoes)
    .values({
      versaoId: entrada.versaoId,
      descricao,
      tempoVideoSegundos: segundos,
      situacao: 'Pendente',
      autorId: editorId,
      ...colunasOrigem(entrada),
    })
    .returning({ id: solicitacoes.id });
  return ok(solicitacao.id);
}

// ---------- UC15 Tratar solicitação (RF11, RB09, RB10) ----------
export async function mudarSituacao(
  db: Banco,
  editorId: number,
  entrada: { solicitacaoId: number; nova: SituacaoSolicitacao; justificativa: string },
): Promise<Resultado> {
  const [linha] = await db
    .select({ solicitacao: solicitacoes, status: projetos.status })
    .from(solicitacoes)
    .innerJoin(versoes, eq(versoes.id, solicitacoes.versaoId))
    .innerJoin(projetos, eq(projetos.id, versoes.projetoId))
    .where(and(eq(solicitacoes.id, entrada.solicitacaoId), eq(projetos.editorId, editorId)));
  if (!linha) return erro('Pedido não encontrado.');

  const { solicitacao, status } = linha;
  const justificativa = entrada.justificativa.trim();

  if (!SITUACOES.includes(entrada.nova)) return erro('Situação inválida.');
  if (encerrado(status)) return erro('Projeto entregue ou cancelado não aceita mudanças.');
  if (entrada.nova === solicitacao.situacao) return erro('A solicitação já está nessa situação.');
  if (entrada.nova === 'Recusada' && !justificativa) return erro('Para recusar, escreva uma justificativa (RB10).');

  await db.transaction(async (tx) => {
    // RB09: nada é apagado, cada mudança vira um registro
    await tx.insert(mudancasSituacao).values({
      solicitacaoId: solicitacao.id,
      anterior: solicitacao.situacao,
      nova: entrada.nova,
      justificativa: justificativa || null,
      autorId: editorId,
    });
    await tx.update(solicitacoes).set({ situacao: entrada.nova }).where(eq(solicitacoes.id, solicitacao.id));
  });
  return ok(solicitacao.id);
}

// ---------- UC08 Aprovar versão (RF12, RB11, RB12, RB16) ----------
export async function aprovarVersao(
  db: Banco,
  editorId: number,
  entrada: Origem & { versaoId: number },
): Promise<Resultado> {
  const achou = await buscarVersao(db, editorId, entrada.versaoId);
  if (!achou) return erro('Versão não encontrada.');
  const { versao, projeto } = achou;

  const [jaAprovada] = await db.select({ id: aprovacoes.id }).from(aprovacoes).where(eq(aprovacoes.versaoId, versao.id));
  if (jaAprovada) return erro('Esta versão já foi aprovada.');
  if (projeto.status !== 'EmRevisao') return erro('Só é possível aprovar com o projeto Em revisão.');

  const [{ ultimo }] = await db
    .select({ ultimo: max(versoes.numero) })
    .from(versoes)
    .where(eq(versoes.projetoId, projeto.id));
  if (versao.numero !== ultimo) return erro('Só a versão mais recente pode ser aprovada (RB16).');

  const pendentes = await contarPendentes(db, projeto.id);
  if (pendentes > 0) {
    return erro(`Ainda há ${pendentes} pedido(s) pendente(s). Trate todos antes de aprovar (RB12).`);
  }

  const erroOrigem = await validarOrigem(db, editorId, entrada);
  if (erroOrigem) return erro(erroOrigem);

  await db.transaction(async (tx) => {
    await tx.insert(aprovacoes).values({ versaoId: versao.id, autorId: editorId, ...colunasOrigem(entrada) });
    await registrarMudancaStatus(tx, projeto.id, projeto.status, 'Aprovado', editorId);
    await tx.update(projetos).set({ status: 'Aprovado' }).where(eq(projetos.id, projeto.id));
  });
  return ok(versao.id);
}

// ---------- UC16 Registrar entrega (RF15, RB13) ----------
export async function registrarEntrega(
  db: Banco,
  editorId: number,
  entrada: { projetoId: number; linkFinal: string },
): Promise<Resultado> {
  const projeto = await buscarProjeto(db, editorId, entrada.projetoId);
  if (!projeto) return erro('Projeto não encontrado.');

  if (projeto.status !== 'Aprovado') return erro('Só é possível entregar um projeto Aprovado (RB13).');
  if (!linkValido(entrada.linkFinal)) return erro('Informe o link do arquivo final (RB13).');

  await db.transaction(async (tx) => {
    await registrarMudancaStatus(tx, projeto.id, projeto.status, 'Entregue', editorId);
    await tx
      .update(projetos)
      .set({ status: 'Entregue', linkFinal: entrada.linkFinal.trim(), dataEntrega: hoje() })
      .where(eq(projetos.id, projeto.id));
  });
  return ok(projeto.id);
}
