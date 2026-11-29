import type { Metadata } from 'next';
import Link from 'next/link';
import { salvarClienteAcao } from '@/app/acoes';
import { FormAcao } from '@/components/FormAcao';
import { db } from '@/lib/db';
import { listarCanais, listarClientes } from '@/lib/controles/cadastro';
import { exigirEditor } from '@/lib/sessao';

export const metadata: Metadata = { title: 'Clientes' };

type Props = { searchParams: Promise<{ novo?: string; editar?: string }> };

/** UC10 Manter clientes (RF02). */
export default async function ClientesPage({ searchParams }: Props) {
  const { editorId } = await exigirEditor();
  const [clientes, canais] = await Promise.all([listarClientes(db, editorId), listarCanais(db, editorId)]);
  const busca = await searchParams;
  const editando = busca.editar ? clientes.find((c) => String(c.id) === busca.editar) : undefined;
  const mostrarForm = busca.novo === '1' || !!editando;

  return (
    <>
      <div className="cabecalho-pagina">
        <div>
          <h1>Clientes</h1>
          <p className="sub">No MVP, o cliente não faz login: você registra o que ele manda pelo chat.</p>
        </div>
        <Link className="botao primario" href="/clientes?novo=1">
          + Novo cliente
        </Link>
      </div>

      {mostrarForm && (
        <div className="cartao" key={editando?.id ?? 'novo'}>
          <h3>{editando ? 'Editar cliente' : 'Novo cliente'}</h3>
          <FormAcao acao={salvarClienteAcao} className="formulario">
            {editando && <input type="hidden" name="id" value={editando.id} />}
            <label>
              Nome *
              <input name="nome" defaultValue={editando?.nome} />
            </label>
            <label>
              E-mail
              <input type="email" name="email" defaultValue={editando?.email} />
            </label>
            <label>
              Telefone
              <input name="telefone" defaultValue={editando?.telefone} placeholder="(71) 99999-0000" />
            </label>
            <label>
              Canal preferido
              <select name="canalPreferidoId" defaultValue={editando?.canalPreferidoId ?? ''}>
                <option value="">Nenhum</option>
                {canais
                  .filter((c) => c.ativo || c.id === editando?.canalPreferidoId)
                  .map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.nome}
                    </option>
                  ))}
              </select>
            </label>
            <div className="acoes inteiro">
              <Link className="botao" href="/clientes">
                Cancelar
              </Link>
              <button type="submit" className="botao primario">
                Salvar
              </button>
            </div>
          </FormAcao>
        </div>
      )}

      {clientes.length === 0 ? (
        <div className="vazio">
          <p>Nenhum cliente cadastrado ainda.</p>
        </div>
      ) : (
        <table className="tabela">
          <thead>
            <tr>
              <th>Nome</th>
              <th>Contato</th>
              <th>Canal preferido</th>
              <th>Projetos</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {clientes.map((c) => (
              <tr key={c.id}>
                <td>
                  <strong>{c.nome}</strong>
                </td>
                <td>
                  {c.email}
                  <div className="mini">{c.telefone}</div>
                </td>
                <td>{c.canalPreferido ?? '—'}</td>
                <td>{c.qtdProjetos}</td>
                <td className="direita">
                  <Link className="link" href={`/clientes?editar=${c.id}`}>
                    Editar
                  </Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </>
  );
}
