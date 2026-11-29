import Link from 'next/link';

export default function NaoEncontrado() {
  return (
    <div className="login-fundo">
      <div className="login-cartao">
        <h1>Não encontrado</h1>
        <p className="sub">Essa página não existe ou não pertence à sua conta.</p>
        <p>
          <Link className="botao primario" href="/">
            Voltar ao painel
          </Link>
        </p>
      </div>
    </div>
  );
}
