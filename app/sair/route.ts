import { cookies } from 'next/headers';
import { NextResponse, type NextRequest } from 'next/server';

/** Limpa um cookie de sessão que não vale mais (ex.: editor que não existe no banco). */
export async function GET(request: NextRequest) {
  (await cookies()).delete('cutflow_sessao');
  return NextResponse.redirect(new URL('/login', request.url));
}
