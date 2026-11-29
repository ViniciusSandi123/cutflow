'use server';
/**
 * Ações chamadas pelas telas (a "fronteira" dos diagramas de sequência).
 * Cada ação confere o login, lê o formulário e repassa para o controle em lib/controles.
 */
import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { db } from '@/lib/db';
import type { Complexidade, SituacaoSolicitacao, StatusProjeto } from '@/lib/db/schema';
import { entrar, registrar } from '@/lib/controles/auth';
import { atualizarCanal, atualizarCliente, criarCanal, criarCliente } from '@/lib/controles/cadastro';
import type { Origem, Resultado } from '@/lib/controles/comum';
import {
  aprovarVersao,
  mudarSituacao,
  mudarStatus,
  registrarBriefing,
  registrarEntrega,
  registrarSolicitacao,
  registrarVersao,
} from '@/lib/controles/fluxo';
import { atualizarProjeto, criarProjeto } from '@/lib/controles/projetos';
import { encerrarSessao, exigirEditor, iniciarSessao } from '@/lib/sessao';

export type EstadoAcao = { erro?: string; sucesso?: string };

// ---------- Leitura do formulário ----------
const txt = (fd: FormData, campo: string) => {
  const valor = fd.get(campo);
  return typeof valor === 'string' ? valor : '';
};

const num = (fd: FormData, campo: string): number | null => {
  const valor = txt(fd, campo).trim();
  if (!valor) return null;
  const n = Number(valor);
  return Number.isInteger(n) ? n : null;
};

const origem = (fd: FormData): Origem => ({
  canalOrigemId: num(fd, 'canalOrigemId'),
  dataOrigem: txt(fd, 'dataOrigem') || null,
});

/** Converte o resultado do controle e atualiza a página do projeto. */
function concluir(resultado: Resultado, caminho: string, sucesso?: string): EstadoAcao {
  if ('erro' in resultado) return { erro: resultado.erro };
  revalidatePath(caminho);
  return { sucesso };
}

// ---------- UC01 Login ----------
export async function entrarAcao(fd: FormData): Promise<EstadoAcao> {
  const dados = { nome: txt(fd, 'nome'), email: txt(fd, 'email'), senha: txt(fd, 'senha') };
  const resultado = txt(fd, 'modo') === 'criar' ? await registrar(db, dados) : await entrar(db, dados);
  if ('erro' in resultado) return { erro: resultado.erro };

  await iniciarSessao(resultado);
  redirect('/');
}

export async function sairAcao() {
  await encerrarSessao();
  redirect('/login');
}

// ---------- UC19 Canais ----------
export async function criarCanalAcao(fd: FormData): Promise<EstadoAcao> {
  const { editorId } = await exigirEditor();
  return concluir(await criarCanal(db, editorId, { nome: txt(fd, 'nome') }), '/canais');
}

export async function atualizarCanalAcao(fd: FormData): Promise<EstadoAcao> {
  const { editorId } = await exigirEditor();
  const resultado = await atualizarCanal(db, editorId, {
    id: num(fd, 'id') ?? 0,
    nome: txt(fd, 'nome'),
    ativo: txt(fd, 'ativo') === 'true',
  });
  if ('erro' in resultado) return { erro: resultado.erro };
  revalidatePath('/', 'layout');
  redirect('/canais');
}

// ---------- UC10 Clientes ----------
export async function salvarClienteAcao(fd: FormData): Promise<EstadoAcao> {
  const { editorId } = await exigirEditor();
  const entrada = {
    nome: txt(fd, 'nome'),
    email: txt(fd, 'email'),
    telefone: txt(fd, 'telefone'),
    canalPreferidoId: num(fd, 'canalPreferidoId'),
  };
  const id = num(fd, 'id');
  const resultado =
    id == null ? await criarCliente(db, editorId, entrada) : await atualizarCliente(db, editorId, { ...entrada, id });
  if ('erro' in resultado) return { erro: resultado.erro };
  revalidatePath('/clientes');
  redirect('/clientes');
}

// ---------- UC11 Projetos ----------
export async function salvarProjetoAcao(fd: FormData): Promise<EstadoAcao> {
  const { editorId } = await exigirEditor();
  const entrada = {
    titulo: txt(fd, 'titulo'),
    descricao: txt(fd, 'descricao'),
    complexidade: txt(fd, 'complexidade') as Complexidade,
    prazoEntrega: txt(fd, 'prazoEntrega') || null,
    clienteId: num(fd, 'clienteId'),
  };
  const id = num(fd, 'id');
  const resultado =
    id == null ? await criarProjeto(db, editorId, entrada) : await atualizarProjeto(db, editorId, { ...entrada, id });
  if ('erro' in resultado) return { erro: resultado.erro };
  revalidatePath('/', 'layout');
  redirect(`/projetos/${resultado.id}`);
}

// ---------- Fluxos do projeto (Etapa 4) ----------
const caminhoProjeto = (fd: FormData) => `/projetos/${num(fd, 'projetoId')}`;

export async function mudarStatusAcao(fd: FormData): Promise<EstadoAcao> {
  const { editorId } = await exigirEditor();
  const resultado = await mudarStatus(db, editorId, {
    projetoId: num(fd, 'projetoId') ?? 0,
    novo: txt(fd, 'novo') as StatusProjeto,
  });
  return concluir(resultado, caminhoProjeto(fd));
}

export async function briefingAcao(fd: FormData): Promise<EstadoAcao> {
  const { editorId } = await exigirEditor();
  const resultado = await registrarBriefing(db, editorId, {
    projetoId: num(fd, 'projetoId') ?? 0,
    objetivo: txt(fd, 'objetivo'),
    estilo: txt(fd, 'estilo'),
    duracao: txt(fd, 'duracao'),
    prazo: txt(fd, 'prazo') || null,
    referencias: txt(fd, 'referencias'),
    motivo: txt(fd, 'motivo'),
    ...origem(fd),
  });
  return concluir(resultado, caminhoProjeto(fd), 'Briefing salvo.');
}

export async function versaoAcao(fd: FormData): Promise<EstadoAcao> {
  const { editorId } = await exigirEditor();
  const resultado = await registrarVersao(db, editorId, {
    projetoId: num(fd, 'projetoId') ?? 0,
    linkDrive: txt(fd, 'linkDrive'),
    observacoes: txt(fd, 'observacoes'),
  });
  return concluir(resultado, caminhoProjeto(fd), 'Versão registrada. O projeto foi para Em revisão.');
}

export async function solicitacaoAcao(fd: FormData): Promise<EstadoAcao> {
  const { editorId } = await exigirEditor();
  const resultado = await registrarSolicitacao(db, editorId, {
    versaoId: num(fd, 'versaoId') ?? 0,
    descricao: txt(fd, 'descricao'),
    tempoVideo: txt(fd, 'tempoVideo'),
    ...origem(fd),
  });
  return concluir(resultado, caminhoProjeto(fd), 'Pedido registrado.');
}

export async function situacaoAcao(fd: FormData): Promise<EstadoAcao> {
  const { editorId } = await exigirEditor();
  const resultado = await mudarSituacao(db, editorId, {
    solicitacaoId: num(fd, 'solicitacaoId') ?? 0,
    nova: txt(fd, 'nova') as SituacaoSolicitacao,
    justificativa: txt(fd, 'justificativa'),
  });
  return concluir(resultado, caminhoProjeto(fd));
}

export async function aprovarAcao(fd: FormData): Promise<EstadoAcao> {
  const { editorId } = await exigirEditor();
  const resultado = await aprovarVersao(db, editorId, { versaoId: num(fd, 'versaoId') ?? 0, ...origem(fd) });
  return concluir(resultado, caminhoProjeto(fd), 'Versão aprovada.');
}

export async function entregaAcao(fd: FormData): Promise<EstadoAcao> {
  const { editorId } = await exigirEditor();
  const resultado = await registrarEntrega(db, editorId, {
    projetoId: num(fd, 'projetoId') ?? 0,
    linkFinal: txt(fd, 'linkFinal'),
  });
  return concluir(resultado, caminhoProjeto(fd), 'Entrega registrada.');
}
