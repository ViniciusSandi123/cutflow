/** Regras de negócio puras (sem banco), usadas no servidor e nas telas. */
import type { Complexidade, SituacaoSolicitacao, StatusProjeto } from './db/schema';

export type SituacaoPrazo = 'NoPrazo' | 'PrazoProximo' | 'Atrasado';

/** RB15: prazo próximo = faltam 2 dias ou menos. */
export const DIAS_ALERTA = 2;

const FUSO = 'America/Sao_Paulo';

/** Data de hoje no horário de Brasília, como "AAAA-MM-DD" (o servidor da Vercel roda em UTC). */
export function hoje(agora: Date = new Date()): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: FUSO, year: 'numeric', month: '2-digit', day: '2-digit' }).format(
    agora,
  );
}

/** Diferença em dias entre duas datas "AAAA-MM-DD" (b - a). */
export function diasEntre(a: string, b: string): number {
  return Math.round((Date.parse(`${b}T00:00:00Z`) - Date.parse(`${a}T00:00:00Z`)) / 86_400_000);
}

export function encerrado(status: StatusProjeto): boolean {
  return status === 'Entregue' || status === 'Cancelado';
}

/** Atributo derivado /situacaoPrazo (RB15): calculado, nunca gravado. */
export function situacaoPrazo(prazo: string, status: StatusProjeto, dataHoje: string = hoje()): SituacaoPrazo {
  if (encerrado(status)) return 'NoPrazo';
  const dias = diasEntre(dataHoje, prazo);
  if (dias < 0) return 'Atrasado';
  if (dias <= DIAS_ALERTA) return 'PrazoProximo';
  return 'NoPrazo';
}

/** Tempo do vídeo guardado em segundos e mostrado como mm:ss. */
export function formatarTempo(segundos: number | null | undefined): string | null {
  if (segundos == null) return null;
  const mm = String(Math.floor(segundos / 60)).padStart(2, '0');
  const ss = String(segundos % 60).padStart(2, '0');
  return `${mm}:${ss}`;
}

/** Aceita vazio (sem tempo → null), "mm:ss" ou "h:mm:ss". Formato inválido → undefined. */
export function lerTempo(texto: string | null | undefined): number | null | undefined {
  if (!texto || !texto.trim()) return null;
  const partes = texto.trim().split(':');
  if (partes.length < 2 || partes.length > 3) return undefined;
  let total = 0;
  for (const parte of partes) {
    if (!/^\d+$/.test(parte)) return undefined;
    total = total * 60 + Number(parte);
  }
  return total;
}

export function linkValido(link: string | null | undefined): boolean {
  if (!link) return false;
  try {
    const url = new URL(link.trim());
    return url.protocol === 'http:' || url.protocol === 'https:';
  } catch {
    return false;
  }
}

export function dataValida(texto: string | null | undefined): texto is string {
  return !!texto && /^\d{4}-\d{2}-\d{2}$/.test(texto) && !Number.isNaN(Date.parse(`${texto}T00:00:00Z`));
}

/** Uma referência por linha, sem linhas vazias. */
export function lerLinhas(texto: string | null | undefined): string[] {
  return (texto ?? '')
    .split('\n')
    .map((l) => l.trim())
    .filter((l) => l.length > 0);
}

// ---------- Rótulos para as telas ----------
export const STATUS: StatusProjeto[] = ['Briefing', 'EmEdicao', 'EmRevisao', 'Aprovado', 'Entregue', 'Pausado', 'Cancelado'];
export const SITUACOES: SituacaoSolicitacao[] = ['Pendente', 'Feita', 'Recusada'];
export const COMPLEXIDADES: Complexidade[] = ['Simples', 'Complexo'];

const textoStatus: Record<StatusProjeto, string> = {
  Briefing: 'Briefing',
  EmEdicao: 'Em edição',
  EmRevisao: 'Em revisão',
  Aprovado: 'Aprovado',
  Entregue: 'Entregue',
  Pausado: 'Pausado',
  Cancelado: 'Cancelado',
};
export const rotuloStatus = (s: StatusProjeto) => textoStatus[s];

export const rotuloSituacao = (s: SituacaoSolicitacao) => s;
export const classeSituacao = (s: SituacaoSolicitacao) =>
  s === 'Pendente' ? 'chip alerta' : s === 'Recusada' ? 'chip critico' : 'chip ok';

export const rotuloComplexidade = (c: Complexidade) => c;

const textoPrazo: Record<SituacaoPrazo, string> = {
  NoPrazo: 'No prazo',
  PrazoProximo: 'Prazo próximo',
  Atrasado: 'Atrasado',
};
export const rotuloPrazo = (s: SituacaoPrazo) => textoPrazo[s];
export const classePrazo = (s: SituacaoPrazo) =>
  s === 'Atrasado' ? 'chip critico' : s === 'PrazoProximo' ? 'chip alerta' : 'chip ok';
