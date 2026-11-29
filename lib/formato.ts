/** Formatação para as telas (datas sempre no horário de Brasília). */

export function data(texto: string | null | undefined): string {
  if (!texto) return '—';
  const [a, m, d] = texto.split('-');
  return `${d}/${m}/${a}`;
}

const formatoDataHora = new Intl.DateTimeFormat('pt-BR', {
  timeZone: 'America/Sao_Paulo',
  day: '2-digit',
  month: '2-digit',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
});

export function dataHora(valor: Date | null | undefined): string {
  return valor ? formatoDataHora.format(valor).replace(',', '') : '—';
}

export function dias(n: number): string {
  if (n < -1) return `${-n} dias de atraso`;
  if (n === -1) return '1 dia de atraso';
  if (n === 0) return 'vence hoje';
  if (n === 1) return 'falta 1 dia';
  return `faltam ${n} dias`;
}

/** "via WhatsApp (07/12/2026)" ou "no sistema". */
export function origem(canal: string | null | undefined, dataOrigem: string | null | undefined): string {
  if (!canal) return 'no sistema';
  return `via ${canal}` + (dataOrigem ? ` (${data(dataOrigem)})` : '');
}
