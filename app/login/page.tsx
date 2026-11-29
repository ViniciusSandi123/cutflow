import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { LoginForm } from '@/components/LoginForm';
import { lerSessao } from '@/lib/sessao';

export const metadata: Metadata = { title: 'Entrar' };

export default async function LoginPage() {
  if (await lerSessao()) redirect('/');

  return (
    <div className="login-fundo">
      <div className="login-cartao">
        <h1 className="logo-grande">CutFlow</h1>
        <p className="sub">Briefing, versões, pedidos de alteração e prazos num lugar só.</p>
        <LoginForm />
      </div>
    </div>
  );
}
