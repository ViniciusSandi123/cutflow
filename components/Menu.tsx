'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';

const itens = [
  { href: '/', texto: 'Painel' },
  { href: '/projetos', texto: 'Projetos' },
  { href: '/clientes', texto: 'Clientes' },
  { href: '/canais', texto: 'Canais' },
];

export function Menu() {
  const caminho = usePathname();
  return (
    <nav className="menu">
      {itens.map((i) => {
        const ativo = i.href === '/' ? caminho === '/' : caminho.startsWith(i.href);
        return (
          <Link key={i.href} href={i.href} className={ativo ? 'active' : undefined}>
            {i.texto}
          </Link>
        );
      })}
    </nav>
  );
}
