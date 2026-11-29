'use client';
/**
 * Formulário que chama uma ação do servidor e mostra o erro (ou sucesso) logo abaixo.
 * Não apaga o que foi digitado quando dá erro; com `limpar`, esvazia os campos quando dá certo.
 */
import { useState, useTransition, type ReactNode } from 'react';
import type { EstadoAcao } from '@/app/acoes';

type Props = {
  acao: (fd: FormData) => Promise<EstadoAcao | void>;
  children: ReactNode;
  className?: string;
  limpar?: boolean;
  aoConcluir?: () => void;
};

export function FormAcao({ acao, children, className, limpar, aoConcluir }: Props) {
  const [estado, setEstado] = useState<EstadoAcao | null>(null);
  const [enviando, iniciar] = useTransition();

  return (
    <>
      <form
        className={className}
        aria-busy={enviando}
        onSubmit={(e) => {
          e.preventDefault();
          const form = e.currentTarget;
          const dados = new FormData(form);
          iniciar(async () => {
            const resultado = (await acao(dados)) ?? null;
            setEstado(resultado);
            if (resultado && !resultado.erro) {
              if (limpar) form.reset();
              aoConcluir?.();
            }
          });
        }}
      >
        {children}
      </form>
      {estado?.erro && <p className="erro">{estado.erro}</p>}
      {estado?.sucesso && <p className="sucesso">{estado.sucesso}</p>}
    </>
  );
}
