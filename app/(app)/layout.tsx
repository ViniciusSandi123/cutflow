import Link from 'next/link';
import { redirect } from 'next/navigation';
import type { ReactNode } from 'react';
import { sairAcao } from '@/app/acoes';
import { Menu } from '@/components/Menu';
import { db } from '@/lib/db';
import { buscarEditor } from '@/lib/controles/auth';
import { exigirEditor } from '@/lib/sessao';

export default async function AppLayout({ children }: { children: ReactNode }) {
  const sessao = await exigirEditor();
  const editor = await buscarEditor(db, sessao.editorId);
  if (!editor) redirect('/sair');

  return (
    <div className="app">
      <header className="topo">
        <Link className="logo" href="/">
          CutFlow
        </Link>
        <Menu />
        <span className="usuario">
          {editor.nome} (editor) ·{' '}
          <form action={sairAcao} className="inline">
            <button className="link" type="submit">
              Sair
            </button>
          </form>
        </span>
      </header>
      <main className="conteudo">{children}</main>
    </div>
  );
}
