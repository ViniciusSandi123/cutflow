import type { Metadata } from 'next';
import Link from 'next/link';
import { LinhaLink } from '@/components/LinhaLink';
import { db } from '@/lib/db';
import { listarResumo } from '@/lib/controles/projetos';
import * as f from '@/lib/formato';
import { encerrado, rotuloStatus } from '@/lib/regras';
import { exigirEditor } from '@/lib/sessao';

export const metadata: Metadata = { title: 'Projetos' };

export default async function ProjetosPage({ searchParams }: { searchParams: Promise<{ encerrados?: string }> }) {
  const { editorId } = await exigirEditor();
  const mostrarEncerrados = (await searchParams).encerrados === '1';
  const projetos = (await listarResumo(db, editorId, false)).filter((p) => mostrarEncerrados || !encerrado(p.status));

  return (
    <>
      <div className="cabecalho-pagina">
        <div>
          <h1>Todos os projetos</h1>
          <Link className="check" href={mostrarEncerrados ? '/projetos' : '/projetos?encerrados=1'}>
            {mostrarEncerrados ? '☑' : '☐'} Mostrar entregues e cancelados
          </Link>
        </div>
        <Link className="botao primario" href="/projetos/novo">
          + Novo projeto
        </Link>
      </div>

      {projetos.length === 0 ? (
        <div className="vazio">
          <p>Nenhum projeto por aqui.</p>
          <Link className="botao primario" href="/projetos/novo">
            + Novo projeto
          </Link>
        </div>
      ) : (
        <table className="tabela">
          <thead>
            <tr>
              <th>Projeto</th>
              <th>Cliente</th>
              <th>Status</th>
              <th>Prazo</th>
              <th>Pendentes</th>
            </tr>
          </thead>
          <tbody>
            {projetos.map((p) => (
              <LinhaLink key={p.id} href={`/projetos/${p.id}`}>
                <td>
                  <Link href={`/projetos/${p.id}`}>
                    <strong>{p.titulo}</strong>
                  </Link>
                </td>
                <td>{p.cliente}</td>
                <td>{rotuloStatus(p.status)}</td>
                <td>{f.data(p.prazoEntrega)}</td>
                <td>{p.pendentes}</td>
              </LinhaLink>
            ))}
          </tbody>
        </table>
      )}
    </>
  );
}
