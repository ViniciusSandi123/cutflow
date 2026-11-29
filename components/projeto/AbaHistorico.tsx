/** Tela 5 · UC03 Consultar histórico de alterações (RF14 — sugestão do usuário na validação). */
import type { ProjetoCompleto } from '@/lib/controles/projetos';
import * as f from '@/lib/formato';
import { classeSituacao, formatarTempo, rotuloSituacao, SITUACOES } from '@/lib/regras';

type Props = { projeto: ProjetoCompleto; filtroVersao: string; filtroSituacao: string };

export function AbaHistorico({ projeto, filtroVersao, filtroSituacao }: Props) {
  const lista = projeto.versoes
    .flatMap((v) => v.solicitacoes.map((s) => ({ ...s, versaoNumero: v.numero })))
    .filter((s) => !filtroVersao || String(s.versaoId) === filtroVersao)
    .filter((s) => !filtroSituacao || s.situacao === filtroSituacao)
    .sort((a, b) => b.dataHora.getTime() - a.dataHora.getTime() || b.id - a.id);

  return (
    <div className="cartao">
      <div className="linha">
        <h3 className="flex">Histórico de alterações</h3>
        <form className="filtros" method="get">
          <input type="hidden" name="aba" value="historico" />
          <select name="versao" defaultValue={filtroVersao}>
            <option value="">Todas as versões</option>
            {projeto.versoes.map((v) => (
              <option key={v.id} value={v.id}>
                V{v.numero}
              </option>
            ))}
          </select>
          <select name="situacao" defaultValue={filtroSituacao}>
            <option value="">Todas as situações</option>
            {SITUACOES.map((s) => (
              <option key={s} value={s}>
                {rotuloSituacao(s)}
              </option>
            ))}
          </select>
          <button type="submit" className="botao pequeno">
            Filtrar
          </button>
        </form>
      </div>
      <p className="sub">{lista.length} pedido(s) · nenhum é apagado, só muda de situação (RB09)</p>

      {lista.length === 0 ? (
        <p>Nenhuma alteração solicitada ainda.</p>
      ) : (
        <table className="tabela">
          <thead>
            <tr>
              <th>Data</th>
              <th>Versão</th>
              <th>Tempo</th>
              <th>Pedido</th>
              <th>Autor · origem</th>
              <th>Situação</th>
            </tr>
          </thead>
          <tbody>
            {lista.map((s) => (
              <tr key={s.id}>
                <td>{f.dataHora(s.dataHora)}</td>
                <td>V{s.versaoNumero}</td>
                <td>{formatarTempo(s.tempoVideoSegundos) ?? '—'}</td>
                <td>
                  {s.descricao}
                  {s.mudancas.length > 0 && (
                    <details className="mini">
                      <summary>Detalhes ▾</summary>
                      {s.mudancas.map((m) => (
                        <div key={m.id}>
                          {f.dataHora(m.dataHora)} · {m.autor.nome} · {rotuloSituacao(m.anterior)} →{' '}
                          <strong>{rotuloSituacao(m.nova)}</strong>
                          {m.justificativa && <span> · Justificativa: “{m.justificativa}”</span>}
                        </div>
                      ))}
                    </details>
                  )}
                </td>
                <td>
                  {s.autor.nome} · {f.origem(s.canalOrigem?.nome, s.dataOrigem)}
                </td>
                <td>
                  <span className={classeSituacao(s.situacao)}>{rotuloSituacao(s.situacao)}</span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}
