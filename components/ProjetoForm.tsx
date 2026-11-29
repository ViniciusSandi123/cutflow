/** UC11 Manter projetos (RF03): formulário de novo projeto e de edição. */
import Link from 'next/link';
import { salvarProjetoAcao } from '@/app/acoes';
import type { Complexidade } from '@/lib/db/schema';
import { COMPLEXIDADES, hoje, rotuloComplexidade } from '@/lib/regras';
import { FormAcao } from './FormAcao';

type Props = {
  clientes: { id: number; nome: string }[];
  projeto?: {
    id: number;
    titulo: string;
    descricao: string;
    complexidade: Complexidade;
    prazoEntrega: string;
    clienteId: number;
  };
  temBriefing?: boolean;
};

function daquiASete() {
  const d = new Date(`${hoje()}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + 7);
  return d.toISOString().slice(0, 10);
}

export function ProjetoForm({ clientes, projeto, temBriefing = false }: Props) {
  return (
    <FormAcao acao={salvarProjetoAcao} className="formulario">
      {projeto && <input type="hidden" name="id" value={projeto.id} />}
      <label className="inteiro">
        Título *
        <input name="titulo" defaultValue={projeto?.titulo} placeholder="Ex.: Institucional Loja Aurora" />
      </label>

      <label>
        Cliente *
        <select name="clienteId" defaultValue={projeto?.clienteId ?? ''}>
          <option value="">Escolha…</option>
          {clientes.map((c) => (
            <option key={c.id} value={c.id}>
              {c.nome}
            </option>
          ))}
        </select>
      </label>

      <label>
        Complexidade
        <select name="complexidade" defaultValue={projeto?.complexidade ?? 'Simples'}>
          {COMPLEXIDADES.map((c) => (
            <option key={c} value={c}>
              {rotuloComplexidade(c)}
            </option>
          ))}
        </select>
      </label>

      <label>
        Prazo de entrega *
        <input
          type="date"
          name="prazoEntrega"
          defaultValue={projeto?.prazoEntrega ?? daquiASete()}
          disabled={temBriefing}
        />
        {temBriefing && <span className="ajuda">O prazo agora muda pelo briefing, para ficar registrado.</span>}
      </label>

      <label className="inteiro">
        Descrição
        <textarea name="descricao" rows={3} defaultValue={projeto?.descricao} />
      </label>

      <div className="acoes inteiro">
        <Link className="botao" href={projeto ? `/projetos/${projeto.id}` : '/projetos'}>
          Cancelar
        </Link>
        <button type="submit" className="botao primario">
          Salvar
        </button>
      </div>
    </FormAcao>
  );
}
