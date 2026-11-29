import type { Metadata } from 'next';
import Link from 'next/link';
import { ProjetoForm } from '@/components/ProjetoForm';
import { db } from '@/lib/db';
import { listarClientes } from '@/lib/controles/cadastro';
import { exigirEditor } from '@/lib/sessao';

export const metadata: Metadata = { title: 'Novo projeto' };

export default async function NovoProjetoPage() {
  const { editorId } = await exigirEditor();
  const clientes = await listarClientes(db, editorId);

  return (
    <>
      <p className="trilha">
        <Link href="/projetos">Projetos</Link> › Novo projeto
      </p>
      <h1>Novo projeto</h1>
      {clientes.length === 0 ? (
        <div className="vazio">
          <p>Antes de criar um projeto, cadastre o cliente.</p>
          <Link className="botao primario" href="/clientes?novo=1">
            Cadastrar cliente
          </Link>
        </div>
      ) : (
        <ProjetoForm clientes={clientes} />
      )}
    </>
  );
}
