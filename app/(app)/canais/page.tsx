import type { Metadata } from 'next';
import Link from 'next/link';
import { atualizarCanalAcao, criarCanalAcao } from '@/app/acoes';
import { FormAcao } from '@/components/FormAcao';
import { db } from '@/lib/db';
import { listarCanais } from '@/lib/controles/cadastro';
import { exigirEditor } from '@/lib/sessao';

export const metadata: Metadata = { title: 'Canais' };

/** UC19 Manter canais (RF18, RB17, RB18). */
export default async function CanaisPage({ searchParams }: { searchParams: Promise<{ renomear?: string }> }) {
  const { editorId } = await exigirEditor();
  const canais = await listarCanais(db, editorId);
  const renomeandoId = Number((await searchParams).renomear);

  return (
    <>
      <div className="cabecalho-pagina">
        <div>
          <h1>Canais de comunicação</h1>
          <p className="sub">
            Por onde seus clientes mandam pedidos. Um canal já usado não é apagado, só desativado (RB18).
          </p>
        </div>
      </div>

      <div className="cartao">
        <FormAcao acao={criarCanalAcao} className="linha" limpar>
          <input className="flex" name="nome" placeholder="Novo canal (ex.: Instagram, E-mail)" />
          <button type="submit" className="botao primario">
            Adicionar
          </button>
        </FormAcao>
      </div>

      <table className="tabela">
        <thead>
          <tr>
            <th>Canal</th>
            <th>Situação</th>
            <th></th>
          </tr>
        </thead>
        <tbody>
          {canais.map((c) => (
            <tr key={c.id}>
              <td>
                {renomeandoId === c.id ? (
                  <FormAcao acao={atualizarCanalAcao} className="linha">
                    <input type="hidden" name="id" value={c.id} />
                    <input type="hidden" name="ativo" value={String(c.ativo)} />
                    <input className="flex" name="nome" defaultValue={c.nome} autoFocus />
                    <button type="submit" className="botao pequeno primario">
                      Salvar
                    </button>
                    <Link className="botao pequeno" href="/canais">
                      Cancelar
                    </Link>
                  </FormAcao>
                ) : (
                  <strong>{c.nome}</strong>
                )}
              </td>
              <td>
                <span className={c.ativo ? 'chip ok' : 'chip'}>{c.ativo ? 'Ativo' : 'Desativado'}</span>
              </td>
              <td className="direita">
                <Link className="link" href={`/canais?renomear=${c.id}`}>
                  Renomear
                </Link>{' '}
                ·{' '}
                <FormAcao acao={atualizarCanalAcao} className="inline">
                  <input type="hidden" name="id" value={c.id} />
                  <input type="hidden" name="nome" value={c.nome} />
                  <input type="hidden" name="ativo" value={String(!c.ativo)} />
                  <button type="submit" className="link">
                    {c.ativo ? 'Desativar' : 'Reativar'}
                  </button>
                </FormAcao>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </>
  );
}
