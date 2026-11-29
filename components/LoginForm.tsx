'use client';
import { useState } from 'react';
import { entrarAcao } from '@/app/acoes';
import { FormAcao } from './FormAcao';

export function LoginForm() {
  const [criar, setCriar] = useState(false);

  return (
    <>
      <div className="abas">
        <button type="button" className={criar ? '' : 'ativa'} onClick={() => setCriar(false)}>
          Entrar
        </button>
        <button type="button" className={criar ? 'ativa' : ''} onClick={() => setCriar(true)}>
          Criar conta
        </button>
      </div>

      <FormAcao acao={entrarAcao}>
        <input type="hidden" name="modo" value={criar ? 'criar' : 'entrar'} />
        {criar && (
          <label>
            Nome
            <input name="nome" autoComplete="name" />
          </label>
        )}
        <label>
          E-mail
          <input type="email" name="email" autoComplete="email" required />
        </label>
        <label>
          Senha
          <input
            type="password"
            name="senha"
            autoComplete={criar ? 'new-password' : 'current-password'}
            required
          />
        </label>
        <button type="submit" className="botao primario largo">
          {criar ? 'Criar conta' : 'Entrar'}
        </button>
      </FormAcao>
    </>
  );
}
