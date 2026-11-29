'use client';
import { useRouter } from 'next/navigation';
import type { ReactNode } from 'react';

/** Linha de tabela inteira clicável (painel e lista de projetos). */
export function LinhaLink({ href, children }: { href: string; children: ReactNode }) {
  const router = useRouter();
  return (
    <tr className="clicavel" onClick={() => router.push(href)}>
      {children}
    </tr>
  );
}
