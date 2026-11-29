import type { Metadata } from 'next';
import Link from 'next/link';
import { LinhaLink } from '@/components/LinhaLink';
import { db } from '@/lib/db';
import { listarResumo } from '@/lib/controles/projetos';
import * as f from '@/lib/formato';
import { classePrazo, rotuloPrazo, rotuloStatus } from '@/lib/regras';
import { exigirEditor } from '@/lib/sessao';

export const metadata: Metadata = { title: 'Painel' };

/** Tela 1 · UC17 Visualizar painel de prazos + UC18 Calcular alertas (RF16, RF17). */
export default async function PainelPage() {
  const { editorId } = await exigirEditor();
  const projetos = await listarResumo(db, editorId, true);

  return (
    <>
      <div className="cabecalho-pagina">
        <div>
          <h1>Projetos em andamento</h1>
          <p className="sub">{projetos.length} projeto(s) · ordenados pelo prazo</p>
        </div>
        <Link className="botao primario" href="/projetos/novo">
          + Novo projeto
        </Link>
      </div>

      {projetos.length === 0 ? (
        <div className="vazio">
          <p>Nenhum projeto em andamento.</p>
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
              <th>Alerta</th>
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
                <td>
                  {f.data(p.prazoEntrega)}
                  <div className="mini">{f.dias(p.diasRestantes)}</div>
                </td>
                <td>{p.pendentes}</td>
                <td>
                  <span className={classePrazo(p.situacaoPrazo)}>{rotuloPrazo(p.situacaoPrazo)}</span>
                </td>
              </LinhaLink>
            ))}
          </tbody>
        </table>
      )}
    </>
  );
}
