/** UC01 Fazer login (RF01). No MVP, só o editor faz login. */
import { and, eq } from 'drizzle-orm';
import type { Banco } from '../db';
import { canais, usuarios } from '../db/schema';
import { conferirSenha, gerarHash } from '../senha';

type Entrada = { nome?: string; email: string; senha: string };
type Saida = { erro: string } | { editorId: number; nome: string };

export async function registrar(db: Banco, { nome, email, senha }: Entrada): Promise<Saida> {
  nome = (nome ?? '').trim();
  email = email.trim().toLowerCase();
  if (!nome || !email) return { erro: 'Preencha nome e e-mail.' };
  if (senha.length < 6) return { erro: 'A senha precisa ter pelo menos 6 caracteres.' };

  const [existe] = await db
    .select({ id: usuarios.id })
    .from(usuarios)
    .where(and(eq(usuarios.tipo, 'Editor'), eq(usuarios.email, email)));
  if (existe) return { erro: 'Já existe um editor com esse e-mail.' };

  const senhaHash = await gerarHash(senha);
  return db.transaction(async (tx) => {
    const [editor] = await tx
      .insert(usuarios)
      .values({ tipo: 'Editor', nome, email, senhaHash })
      .returning({ id: usuarios.id, nome: usuarios.nome });

    // RB17: todo editor começa com WhatsApp e Discord (e pode cadastrar outros canais depois)
    await tx.insert(canais).values([
      { nome: 'WhatsApp', editorId: editor.id },
      { nome: 'Discord', editorId: editor.id },
    ]);
    return { editorId: editor.id, nome: editor.nome };
  });
}

export async function entrar(db: Banco, { email, senha }: Entrada): Promise<Saida> {
  const [editor] = await db
    .select()
    .from(usuarios)
    .where(and(eq(usuarios.tipo, 'Editor'), eq(usuarios.email, email.trim().toLowerCase())));

  if (!editor?.senhaHash || !(await conferirSenha(senha, editor.senhaHash))) {
    return { erro: 'E-mail ou senha inválidos.' };
  }
  return { editorId: editor.id, nome: editor.nome };
}

export async function buscarEditor(db: Banco, editorId: number) {
  const [editor] = await db
    .select({ id: usuarios.id, nome: usuarios.nome, email: usuarios.email })
    .from(usuarios)
    .where(and(eq(usuarios.id, editorId), eq(usuarios.tipo, 'Editor')));
  return editor ?? null;
}
