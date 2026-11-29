/** Tela 4 · UC14 Registrar versão, UC06/UC07 Registrar pedido, UC15 Tratar pedido, UC08 Aprovar versão. */
import { aprovarAcao, situacaoAcao, solicitacaoAcao, versaoAcao } from '@/app/acoes';
import { FormAcao } from '@/components/FormAcao';
import { OrigemCampos } from '@/components/OrigemCampos';
import type { ProjetoCompleto } from '@/lib/controles/projetos';
import type { SituacaoSolicitacao } from '@/lib/db/schema';
import * as f from '@/lib/formato';
import { classeSituacao, encerrado, formatarTempo, rotuloSituacao } from '@/lib/regras';

type Canal = { id: number; nome: string; ativo: boolean };

function BotaoSituacao(props: {
  projetoId: number;
  solicitacaoId: number;
  nova: SituacaoSolicitacao;
  texto: string;
}) {
  return (
    <FormAcao acao={situacaoAcao} className="inline">
      <input type="hidden" name="projetoId" value={props.projetoId} />
      <input type="hidden" name="solicitacaoId" value={props.solicitacaoId} />
      <input type="hidden" name="nova" value={props.nova} />
      <button type="submit" className="botao pequeno">
        {props.texto}
      </button>
    </FormAcao>
  );
}

export function AbaVersoes({ projeto, canais }: { projeto: ProjetoCompleto; canais: Canal[] }) {
  const fechado = encerrado(projeto.status);
  const podeRegistrarVersao = projeto.status === 'EmEdicao' || projeto.status === 'EmRevisao';
  const podePedir = !fechado && projeto.status !== 'Aprovado';
  const ultimoNumero = projeto.versoes[0]?.numero ?? 0; // já vem da mais nova para a mais antiga
  const pendentesTotal = projeto.versoes
    .flatMap((v) => v.solicitacoes)
    .filter((s) => s.situacao === 'Pendente').length;

  return (
    <>
      {podeRegistrarVersao && (
        <div className="cartao">
          <h3>Nova versão · V{ultimoNumero + 1}</h3>
          {pendentesTotal > 0 && (
            <p className="aviso">
              Ainda há {pendentesTotal} pedido(s) pendente(s) nas versões anteriores. Você pode registrar mesmo assim.
            </p>
          )}
          <FormAcao acao={versaoAcao} className="formulario" limpar>
            <input type="hidden" name="projetoId" value={projeto.id} />
            <label className="inteiro">
              Link do vídeo no Google Drive *
              <input name="linkDrive" placeholder="https://drive.google.com/…" />
            </label>
            <label className="inteiro">
              O que mudou nesta versão
              <input name="observacoes" placeholder="Ex.: primeiro corte, trilha nova…" />
            </label>
            <div className="acoes inteiro">
              <button type="submit" className="botao primario">
                Registrar versão
              </button>
            </div>
          </FormAcao>
        </div>
      )}
      {projeto.status === 'Briefing' && (
        <div className="cartao">
          <p className="sub">
            Para registrar versões, mude o status do projeto para <strong>Em edição</strong> (exige briefing, RB03).
          </p>
        </div>
      )}

      {projeto.versoes.length === 0 && (
        <div className="vazio">
          <p>Nenhuma versão registrada ainda.</p>
        </div>
      )}

      {projeto.versoes.map((v) => (
        <div className="cartao versao" key={v.id}>
          <div className="versao-topo">
            <div>
              <h3>Versão {v.numero}</h3>
              <span className="mini">Enviada em {f.dataHora(v.dataHora)}</span>
            </div>
            <a className="botao" href={v.linkDrive} target="_blank" rel="noopener noreferrer">
              Abrir no Google Drive ↗
            </a>
          </div>
          {v.observacoes && <p>{v.observacoes}</p>}
          {v.aprovacao && (
            <p>
              <span className="chip ok">Aprovada</span>{' '}
              <span className="mini">
                em {f.dataHora(v.aprovacao.dataHora)} por {v.aprovacao.autor.nome} ·{' '}
                {f.origem(v.aprovacao.canalOrigem?.nome, v.aprovacao.dataOrigem)}
              </span>
            </p>
          )}

          <h4>Pedidos de alteração ({v.solicitacoes.length})</h4>
          {v.solicitacoes.length === 0 && <p className="sub">Nenhum pedido nesta versão.</p>}
          {v.solicitacoes.map((s) => {
            const tempo = formatarTempo(s.tempoVideoSegundos);
            const justificativa = s.mudancas.at(-1)?.justificativa;
            return (
              <div key={s.id}>
                <div className="pedido">
                  <div className="pedido-texto">
                    <div>
                      {tempo && <span className="tempo">{tempo}</span>}
                      {s.descricao}
                    </div>
                    <div className="mini">
                      {s.autor.nome} · {f.origem(s.canalOrigem?.nome, s.dataOrigem)} · {f.dataHora(s.dataHora)}
                    </div>
                    {s.situacao === 'Recusada' && justificativa && (
                      <div className="mini">Justificativa: “{justificativa}”</div>
                    )}
                  </div>
                  <div className="pedido-acoes">
                    <span className={classeSituacao(s.situacao)}>{rotuloSituacao(s.situacao)}</span>
                    {!fechado &&
                      (s.situacao === 'Pendente' ? (
                        <>
                          <BotaoSituacao projetoId={projeto.id} solicitacaoId={s.id} nova="Feita" texto="Marcar feita" />
                          <details>
                            <summary className="botao pequeno">Recusar</summary>
                            <FormAcao acao={situacaoAcao} className="linha recusa">
                              <input type="hidden" name="projetoId" value={projeto.id} />
                              <input type="hidden" name="solicitacaoId" value={s.id} />
                              <input type="hidden" name="nova" value="Recusada" />
                              <input
                                className="flex"
                                name="justificativa"
                                placeholder="Justificativa da recusa (obrigatória, RB10)"
                              />
                              <button type="submit" className="botao pequeno perigo">
                                Confirmar recusa
                              </button>
                            </FormAcao>
                          </details>
                        </>
                      ) : (
                        <BotaoSituacao projetoId={projeto.id} solicitacaoId={s.id} nova="Pendente" texto="Reabrir" />
                      ))}
                  </div>
                </div>
              </div>
            );
          })}

          {podePedir && (
            <div className="novo-pedido">
              <FormAcao acao={solicitacaoAcao} className="formulario" limpar>
                <input type="hidden" name="projetoId" value={projeto.id} />
                <input type="hidden" name="versaoId" value={v.id} />
                <label className="inteiro">
                  Novo pedido nesta versão
                  <input name="descricao" placeholder="Descreva o que deve mudar" />
                </label>
                <label>
                  Tempo no vídeo (opcional)
                  <input name="tempoVideo" placeholder="mm:ss" />
                </label>
                <OrigemCampos canais={canais} rotulo="Pedido recebido" />
                <div className="acoes inteiro">
                  <button type="submit" className="botao primario">
                    Registrar pedido
                  </button>
                </div>
              </FormAcao>
            </div>
          )}

          {v.numero === ultimoNumero && !v.aprovacao && projeto.status === 'EmRevisao' && (
            <div className="aprovar">
              <h4>Aprovar esta versão</h4>
              {pendentesTotal > 0 ? (
                <p className="aviso">Bloqueado: há {pendentesTotal} pedido(s) pendente(s) no projeto (RB12).</p>
              ) : (
                <FormAcao acao={aprovarAcao} className="formulario">
                  <input type="hidden" name="projetoId" value={projeto.id} />
                  <input type="hidden" name="versaoId" value={v.id} />
                  <OrigemCampos canais={canais} rotulo="Aprovação recebida" />
                  <div className="acoes inteiro">
                    <button type="submit" className="botao primario">
                      Aprovar versão
                    </button>
                  </div>
                </FormAcao>
              )}
            </div>
          )}
        </div>
      ))}
    </>
  );
}
