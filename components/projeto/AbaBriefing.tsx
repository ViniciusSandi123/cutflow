import { BriefingForm } from '@/components/BriefingForm';
import type { ProjetoCompleto } from '@/lib/controles/projetos';
import * as f from '@/lib/formato';
import { encerrado, linkValido } from '@/lib/regras';

type Canal = { id: number; nome: string; ativo: boolean };

const diferente = (valor: string, anterior?: string) =>
  anterior !== undefined && valor !== anterior ? 'alterado' : undefined;

/** Tela 3 · UC04 / UC05: formulário + todas as revisões (nada é sobrescrito, RB04). */
export function AbaBriefing({ projeto, canais }: { projeto: ProjetoCompleto; canais: Canal[] }) {
  const atual = projeto.revisoes[0] ?? null;

  return (
    <>
      <div className="cartao">
        <h3>{atual ? `Alterar briefing · a nova será a revisão ${atual.numero + 1}` : 'Registrar briefing'}</h3>
        {encerrado(projeto.status) ? (
          <p className="sub">Projeto encerrado: o briefing não pode mais ser alterado.</p>
        ) : (
          <BriefingForm
            key={atual?.numero ?? 0}
            projetoId={projeto.id}
            atual={atual}
            prazoProjeto={projeto.prazoEntrega}
            motivoObrigatorio={!!atual && projeto.status !== 'Briefing'}
            canais={canais}
          />
        )}
      </div>

      {projeto.revisoes.length > 0 && (
        <div className="cartao">
          <h3>Revisões do briefing</h3>
          <p className="sub">Nada é sobrescrito: cada mudança vira uma revisão nova (RB04).</p>
          {projeto.revisoes.map((r, i) => {
            const anterior = projeto.revisoes[i + 1];
            return (
              <div className="revisao" key={r.id}>
                <div className="revisao-topo">
                  <strong>Revisão {r.numero}</strong>
                  <span className="mini">
                    {f.dataHora(r.dataHora)} · {r.autor.nome} · {f.origem(r.canalOrigem?.nome, r.dataOrigem)}
                  </span>
                </div>
                <p className={diferente(r.objetivo, anterior?.objetivo)}>
                  <strong>Objetivo:</strong> {r.objetivo}
                </p>
                <p className={diferente(r.estilo, anterior?.estilo)}>
                  <strong>Estilo:</strong> {r.estilo}
                </p>
                <p className={diferente(r.duracao, anterior?.duracao)}>
                  <strong>Duração:</strong> {r.duracao}
                </p>
                <p className={diferente(r.prazo, anterior?.prazo)}>
                  <strong>Prazo:</strong> {f.data(r.prazo)}
                </p>
                {r.referencias.length > 0 && (
                  <p>
                    <strong>Referências:</strong>{' '}
                    {r.referencias.map((link, j) => (
                      <span key={j}>
                        {linkValido(link) ? (
                          <a href={link} target="_blank" rel="noopener noreferrer">
                            {link}
                          </a>
                        ) : (
                          link
                        )}
                        <br />
                      </span>
                    ))}
                  </p>
                )}
                {r.motivo && (
                  <p className="motivo">
                    <strong>Motivo:</strong> {r.motivo}
                  </p>
                )}
              </div>
            );
          })}
        </div>
      )}
    </>
  );
}
