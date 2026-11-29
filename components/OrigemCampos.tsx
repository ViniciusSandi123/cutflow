'use client';
/** Por onde a informação chegou: no próprio sistema ou por um canal (WhatsApp, Discord…). RB11 */
import { useState } from 'react';

type Canal = { id: number; nome: string; ativo: boolean };

function hojeLocal() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export function OrigemCampos({ canais, rotulo = 'Origem' }: { canais: Canal[]; rotulo?: string }) {
  const [canal, setCanal] = useState('');
  const [data, setData] = useState('');

  return (
    <>
      <label>
        {rotulo}
        <select
          name="canalOrigemId"
          value={canal}
          onChange={(e) => {
            setCanal(e.target.value);
            // Sugere a data de hoje quando escolhe um canal
            setData(e.target.value ? data || hojeLocal() : '');
          }}
        >
          <option value="">No próprio sistema</option>
          {canais
            .filter((c) => c.ativo)
            .map((c) => (
              <option key={c.id} value={c.id}>
                Via {c.nome}
              </option>
            ))}
        </select>
      </label>
      {canal && (
        <label>
          Data da mensagem original *
          <input type="date" name="dataOrigem" value={data} onChange={(e) => setData(e.target.value)} />
        </label>
      )}
    </>
  );
}
