'use client';
/** Tela 3 · UC04 Registrar briefing / UC05 Alterar briefing (RF07, RF08, RB04, RB05). */
import { useState } from 'react';
import { briefingAcao } from '@/app/acoes';
import { FormAcao } from './FormAcao';
import { OrigemCampos } from './OrigemCampos';

type Revisao = { numero: number; objetivo: string; estilo: string; duracao: string; prazo: string; referencias: string[] };
type Canal = { id: number; nome: string; ativo: boolean };

type Props = {
  projetoId: number;
  atual: Revisao | null;
  prazoProjeto: string;
  motivoObrigatorio: boolean;
  canais: Canal[];
};

export function BriefingForm({ projetoId, atual, prazoProjeto, motivoObrigatorio, canais }: Props) {
  const [valores, setValores] = useState({
    objetivo: atual?.objetivo ?? '',
    estilo: atual?.estilo ?? '',
    duracao: atual?.duracao ?? '',
    prazo: atual?.prazo ?? prazoProjeto,
  });
  const [motivo, setMotivo] = useState('');

  // Destaca o que mudou em relação à revisão atual
  const mudou = (campo: keyof typeof valores) =>
    atual && valores[campo].trim() !== atual[campo] ? 'alterado' : undefined;

  const campo = (nome: keyof typeof valores) => ({
    name: nome,
    value: valores[nome],
    className: mudou(nome),
    onChange: (e: React.ChangeEvent<HTMLInputElement>) => setValores({ ...valores, [nome]: e.target.value }),
  });

  return (
    <FormAcao acao={briefingAcao} className="formulario" aoConcluir={() => setMotivo('')}>
      <input type="hidden" name="projetoId" value={projetoId} />
      <label>
        Objetivo *
        <input {...campo('objetivo')} />
      </label>
      <label>
        Estilo *
        <input {...campo('estilo')} />
      </label>
      <label>
        Duração *
        <input {...campo('duracao')} placeholder="Ex.: 60 s" />
      </label>
      <label>
        Prazo *
        <input type="date" {...campo('prazo')} />
      </label>
      <label className="inteiro">
        Referências (um link por linha)
        <textarea name="referencias" rows={2} defaultValue={atual?.referencias.join('\n') ?? ''} />
      </label>

      {atual && (
        <label className="inteiro">
          Motivo da mudança {motivoObrigatorio ? '*' : ''}
          <input
            name="motivo"
            value={motivo}
            onChange={(e) => setMotivo(e.target.value)}
            placeholder="Ex.: o cliente quer uma versão curta para Reels" />
          {motivoObrigatorio && (
            <span className="ajuda">
              Obrigatório porque a edição já começou (RB05). A revisão anterior continua guardada.
            </span>
          )}
        </label>
      )}

      <OrigemCampos canais={canais} rotulo="Informação recebida" />

      <div className="acoes inteiro">
        <button type="submit" className="botao primario">
          {atual ? 'Salvar nova revisão' : 'Salvar briefing'}
        </button>
      </div>
    </FormAcao>
  );
}
