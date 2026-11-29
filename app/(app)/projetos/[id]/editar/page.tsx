import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ProjetoForm } from '@/components/ProjetoForm';
import { db } from '@/lib/db';
import { listarClientes } from '@/lib/controles/cadastro';
import { carregarCompleto } from '@/lib/controles/projetos';
import { exigirEditor } from '@/lib/sessao';

export const metadata: Metadata = { title: 'Editar projeto' };

export default async function EditarProjetoPage({ params }: { params: Promise<{ id: string }> }) {
  const { editorId } = await exigirEditor();
  const id = Number((await params).id);
  const projeto = Number.isInteger(id) ? await carregarCompleto(db, editorId, id) : null;
  if (!projeto) notFound();
  const clientes = await listarClientes(db, editorId);

  return (
    <>
      <p className="trilha">
        <Link href="/projetos">Projetos</Link> › <Link href={`/projetos/${projeto.id}`}>{projeto.titulo}</Link> ›
        Editar
      </p>
      <h1>Editar projeto</h1>
      <ProjetoForm clientes={clientes} projeto={projeto} temBriefing={projeto.revisoes.length > 0} />
    </>
  );
}
