import 'server-only';
import { jwtVerify, SignJWT } from 'jose';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';

const COOKIE = 'cutflow_sessao';
const DURACAO_DIAS = 30;

export type Sessao = { editorId: number; nome: string };

function chave() {
  const segredo = process.env.AUTH_SECRET;
  if (!segredo) {
    if (process.env.NODE_ENV === 'production') {
      throw new Error('AUTH_SECRET não definida: crie a variável de ambiente (veja o README).');
    }
    return new TextEncoder().encode('segredo-so-para-desenvolvimento-local-cutflow');
  }
  return new TextEncoder().encode(segredo);
}

/** UC01 Fazer login: grava o cookie assinado. */
export async function iniciarSessao(sessao: Sessao) {
  const token = await new SignJWT({ nome: sessao.nome })
    .setProtectedHeader({ alg: 'HS256' })
    .setSubject(String(sessao.editorId))
    .setIssuedAt()
    .setExpirationTime(`${DURACAO_DIAS}d`)
    .sign(chave());

  (await cookies()).set(COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    maxAge: DURACAO_DIAS * 24 * 60 * 60,
  });
}

export async function encerrarSessao() {
  (await cookies()).delete(COOKIE);
}

export async function lerSessao(): Promise<Sessao | null> {
  const token = (await cookies()).get(COOKIE)?.value;
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, chave(), { algorithms: ['HS256'] });
    const editorId = Number(payload.sub);
    if (!Number.isInteger(editorId)) return null;
    return { editorId, nome: String(payload.nome ?? '') };
  } catch {
    return null;
  }
}

/** Usado em toda página e ação: sem login, volta para /login. */
export async function exigirEditor(): Promise<Sessao> {
  const sessao = await lerSessao();
  if (!sessao) redirect('/login');
  return sessao;
}
