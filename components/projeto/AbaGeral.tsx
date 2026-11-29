import Link from 'next/link';
import type { ProjetoCompleto } from '@/lib/controles/projetos';
import * as f from '@/lib/formato';
import { rotuloStatus } from '@/lib/regras';

export function AbaGeral({ projeto }: { projeto: ProjetoCompleto }) {
  const atual = projeto.revisoes[0];
  const aba = (nome: string) => `/projetos/${projeto.id}?aba=${nome}`;

  return (
    <>
      <div className="grade-2">
        <div className="cartao">
          {!atual ? (
            <>
              <h3>Briefing</h3>
              <p className="sub">
                Ainda não há briefing. Registre objetivo, estilo, duração e prazo antes de iniciar a edição.
              </p>
              <Link className="botao primario" href={aba('briefing')}>
                Registrar briefing
              </Link>
            </>
          ) : (
            <>
              <h3>Briefing atual · revisão {atual.numero}</h3>
              <p>
                <strong>Objetivo:</strong> {atual.objetivo}
              </p>
              <p>
                <strong>Estilo:</strong> {atual.estilo}
              </p>
              <p>
                <strong>Duração:</strong> {atual.duracao}
              </p>
              <p>
                <strong>Prazo:</strong> {f.data(atual.prazo)}
              </p>
              <Link className="link" href={aba('briefing')}>
                Ver revisões · Alterar briefing
              </Link>
            </>
          )}
        </div>

        <div className="cartao">
          <h3>Versões</h3>
          {projeto.versoes.length === 0 && <p className="sub">Nenhuma versão enviada ainda.</p>}
          {projeto.versoes.map((v) => {
            const pendentes = v.solicitacoes.filter((s) => s.situacao === 'Pendente').length;
            return (
              <div className="item-lista" key={v.id}>
                <strong>
                  V{v.numero} · {f.dataHora(v.dataHora)}
                </strong>{' '}
                {v.aprovacao && <span className="chip ok">Aprovada</span>}
                <div className="mini">
                  {v.solicitacoes.length} pedido(s) · {pendentes} pendente(s)
                </div>
              </div>
            );
          })}
          <Link className="link" href={aba('versoes')}>
            Ver versões e pedidos
          </Link>
        </div>
      </div>

      <div className="cartao">
        <h3>Histórico de status</h3>
        {projeto.mudancasStatus.length === 0 && (
          <p className="sub">Criado em {f.data(projeto.dataCriacao)}, ainda em Briefing.</p>
        )}
        {projeto.mudancasStatus.map((m) => (
          <div className="item-lista mini" key={m.id}>
            {f.dataHora(m.dataHora)} · {m.autor.nome} · {rotuloStatus(m.anterior)} → <strong>{rotuloStatus(m.novo)}</strong>
          </div>
        ))}
      </div>
    </>
  );
}
