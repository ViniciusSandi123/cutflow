/** UC19 Manter canais (RF18, RB17, RB18) e UC10 Manter clientes (RF02). */
import { and, asc, count, eq, ne } from 'drizzle-orm';
import type { Banco } from '../db';
import { canais, projetos, usuarios } from '../db/schema';
import { erro, ok, type Resultado } from './comum';

// ---------- Canais ----------
export function listarCanais(db: Banco, editorId: number) {
  return db
    .select({ id: canais.id, nome: canais.nome, ativo: canais.ativo })
    .from(canais)
    .where(eq(canais.editorId, editorId))
    .orderBy(asc(canais.nome));
}

async function nomeEmUso(db: Banco, editorId: number, nome: string, exceto?: number) {
  const filtros = [eq(canais.editorId, editorId), eq(canais.nome, nome)];
  if (exceto != null) filtros.push(ne(canais.id, exceto));
  const [achou] = await db.select({ id: canais.id }).from(canais).where(and(...filtros));
  return !!achou;
}

export async function criarCanal(db: Banco, editorId: number, entrada: { nome: string }): Promise<Resultado> {
  const nome = entrada.nome.trim();
  if (!nome) return erro('Informe o nome do canal.');
  if (await nomeEmUso(db, editorId, nome)) return erro('Você já tem um canal com esse nome.');

  const [canal] = await db.insert(canais).values({ nome, editorId }).returning({ id: canais.id });
  return ok(canal.id);
}

/** Sem exclusão: um canal só é renomeado ou desativado/reativado (RB18). */
export async function atualizarCanal(
  db: Banco,
  editorId: number,
  entrada: { id: number; nome: string; ativo: boolean },
): Promise<Resultado> {
  const [canal] = await db
    .select({ id: canais.id })
    .from(canais)
    .where(and(eq(canais.id, entrada.id), eq(canais.editorId, editorId)));
  if (!canal) return erro('Canal não encontrado.');

  const nome = entrada.nome.trim();
  if (!nome) return erro('Informe o nome do canal.');
  if (await nomeEmUso(db, editorId, nome, entrada.id)) return erro('Você já tem um canal com esse nome.');

  await db.update(canais).set({ nome, ativo: entrada.ativo }).where(eq(canais.id, entrada.id));
  return ok(entrada.id);
}

// ---------- Clientes ----------
export type EntradaCliente = { nome: string; email: string; telefone: string; canalPreferidoId: number | null };

export async function listarClientes(db: Banco, editorId: number) {
  const qtd = db
    .select({ clienteId: projetos.clienteId, qtd: count().as('qtd') })
    .from(projetos)
    .groupBy(projetos.clienteId)
    .as('qtd');

  const linhas = await db
    .select({
      id: usuarios.id,
      nome: usuarios.nome,
      email: usuarios.email,
      telefone: usuarios.telefone,
      canalPreferidoId: usuarios.canalPreferidoId,
      canalPreferido: canais.nome,
      qtdProjetos: qtd.qtd,
    })
    .from(usuarios)
    .leftJoin(canais, eq(canais.id, usuarios.canalPreferidoId))
    .leftJoin(qtd, eq(qtd.clienteId, usuarios.id))
    .where(and(eq(usuarios.tipo, 'Cliente'), eq(usuarios.editorId, editorId)))
    .orderBy(asc(usuarios.nome));

  return linhas.map((l) => ({ ...l, qtdProjetos: Number(l.qtdProjetos ?? 0) }));
}

async function validarCliente(db: Banco, editorId: number, entrada: EntradaCliente): Promise<string | null> {
  if (!entrada.nome.trim()) return 'Informe o nome do cliente.';
  if (entrada.canalPreferidoId != null) {
    const [canal] = await db
      .select({ id: canais.id })
      .from(canais)
      .where(and(eq(canais.id, entrada.canalPreferidoId), eq(canais.editorId, editorId)));
    if (!canal) return 'Canal preferido inválido.';
  }
  return null;
}

function colunasCliente(entrada: EntradaCliente) {
  return {
    nome: entrada.nome.trim(),
    email: entrada.email.trim().toLowerCase(),
    telefone: entrada.telefone.trim(),
    canalPreferidoId: entrada.canalPreferidoId,
  };
}

export async function criarCliente(db: Banco, editorId: number, entrada: EntradaCliente): Promise<Resultado> {
  const falha = await validarCliente(db, editorId, entrada);
  if (falha) return erro(falha);

  const [cliente] = await db
    .insert(usuarios)
    .values({ tipo: 'Cliente', ...colunasCliente(entrada), acessoAtivo: false, editorId })
    .returning({ id: usuarios.id });
  return ok(cliente.id);
}

export async function atualizarCliente(
  db: Banco,
  editorId: number,
  entrada: EntradaCliente & { id: number },
): Promise<Resultado> {
  const filtro = and(eq(usuarios.id, entrada.id), eq(usuarios.tipo, 'Cliente'), eq(usuarios.editorId, editorId));
  const [cliente] = await db.select({ id: usuarios.id }).from(usuarios).where(filtro);
  if (!cliente) return erro('Cliente não encontrado.');

  const falha = await validarCliente(db, editorId, entrada);
  if (falha) return erro(falha);

  await db.update(usuarios).set(colunasCliente(entrada)).where(filtro);
  return ok(entrada.id);
}
