import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { entregaAcao, mudarStatusAcao } from '@/app/acoes';
import { FormAcao } from '@/components/FormAcao';
import { AbaBriefing } from '@/components/projeto/AbaBriefing';
import { AbaGeral } from '@/components/projeto/AbaGeral';
import { AbaHistorico } from '@/components/projeto/AbaHistorico';
import { AbaVersoes } from '@/components/projeto/AbaVersoes';
import { db } from '@/lib/db';
import { listarCanais } from '@/lib/controles/cadastro';
import { carregarCompleto } from '@/lib/controles/projetos';
import * as f from '@/lib/formato';
import { classePrazo, encerrado, rotuloComplexidade, rotuloPrazo, rotuloStatus, STATUS } from '@/lib/regras';
import { exigirEditor } from '@/lib/sessao';

type Props = {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ aba?: string; versao?: string; situacao?: string }>;
};

const ABAS = [
  { id: 'geral', texto: 'Visão geral' },
  { id: 'briefing', texto: 'Briefing' },
  { id: 'versoes', texto: 'Versões e pedidos' },
  { id: 'historico', texto: 'Histórico de alterações' },
];

async function carregar(params: Props['params']) {
  const { editorId } = await exigirEditor();
  const id = Number((await params).id);
  return Number.isInteger(id) ? carregarCompleto(db, editorId, id) : null;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const projeto = await carregar(params);
  return { title: projeto?.titulo ?? 'Projeto' };
}

/** Tela 2 · UC02 Consultar projeto, UC13 Atualizar status, UC16 Registrar entrega. */
export default async function ProjetoPage({ params, searchParams }: Props) {
  const { editorId } = await exigirEditor();
  const projeto = await carregar(params);
  if (!projeto) notFound();
  const canais = await listarCanais(db, editorId);
  const filtros = await searchParams;
  const aba = ABAS.some((a) => a.id === filtros.aba) ? filtros.aba! : 'geral';
  const fechado = encerrado(projeto.status);

  // Aprovado e Entregue só acontecem pelos fluxos próprios (RB12, RB13)
  const statusPermitidos = STATUS.filter((s) => s !== 'Aprovado' && s !== 'Entregue' && s !== projeto.status);

  return (
    <>
      <p className="trilha">
        <Link href="/projetos">Projetos</Link> › {projeto.titulo}
      </p>

      <div className="cabecalho-pagina">
        <div>
          <h1>{projeto.titulo}</h1>
          <p className="sub">
            Cliente: {projeto.cliente.nome} · Prazo: {f.data(projeto.prazoEntrega)} ·{' '}
            {rotuloComplexidade(projeto.complexidade)}
          </p>
          <p>
            <span className="chip status">{rotuloStatus(projeto.status)}</span>{' '}
            {!fechado && <span className={classePrazo(projeto.situacaoPrazo)}>{rotuloPrazo(projeto.situacaoPrazo)}</span>}
          </p>
        </div>

        {!fechado && (
          <div>
            <FormAcao acao={mudarStatusAcao} className="acoes-topo">
              <Link className="botao" href={`/projetos/${projeto.id}/editar`}>
                Editar
              </Link>
              <input type="hidden" name="projetoId" value={projeto.id} />
              <select name="novo" key={projeto.status}>
                {statusPermitidos.map((s) => (
                  <option key={s} value={s}>
                    {rotuloStatus(s)}
                  </option>
                ))}
              </select>
              <button type="submit" className="botao">
                Alterar status
              </button>
            </FormAcao>
          </div>
        )}
      </div>

      {projeto.status === 'Aprovado' && (
        <div className="cartao destaque">
          <h3>Registrar entrega</h3>
          <p className="sub">O projeto foi aprovado. Informe o link do arquivo final para marcar como entregue (RB13).</p>
          <FormAcao acao={entregaAcao} className="linha">
            <input type="hidden" name="projetoId" value={projeto.id} />
            <input className="flex" name="linkFinal" placeholder="https://drive.google.com/…" />
            <button type="submit" className="botao primario">
              Registrar entrega
            </button>
          </FormAcao>
        </div>
      )}
      {projeto.status === 'Entregue' && (
        <div className="cartao destaque">
          <h3>Entregue em {f.data(projeto.dataEntrega)}</h3>
          {projeto.linkFinal && (
            <p>
              <a href={projeto.linkFinal} target="_blank" rel="noopener noreferrer">
                Abrir arquivo final ↗
              </a>
            </p>
          )}
        </div>
      )}

      <div className="abas-pagina">
        {ABAS.map((a) => (
          <Link
            key={a.id}
            href={a.id === 'geral' ? `/projetos/${projeto.id}` : `/projetos/${projeto.id}?aba=${a.id}`}
            className={aba === a.id ? 'ativa' : undefined}
            scroll={false}
          >
            {a.texto}
          </Link>
        ))}
      </div>

      {aba === 'geral' && <AbaGeral projeto={projeto} />}
      {aba === 'briefing' && <AbaBriefing projeto={projeto} canais={canais} />}
      {aba === 'versoes' && <AbaVersoes projeto={projeto} canais={canais} />}
      {aba === 'historico' && (
        <AbaHistorico projeto={projeto} filtroVersao={filtros.versao ?? ''} filtroSituacao={filtros.situacao ?? ''} />
      )}
    </>
  );
}
