import { useState } from "react";
import { ArrowRight, BookOpen, LogIn, LogOut } from "lucide-react";
import { Link } from "wouter";
import { useAuth } from "@/_core/hooks/useAuth";
import { startLogin } from "@/const";
import { authenticatedAppUrl, isGithubPagesStatic } from "@/lib/deployment";

function GoogleMark() {
  return (
    <svg
      className="login-google-mark"
      viewBox="0 0 48 48"
      aria-label="Google"
      role="img"
    >
      <path
        fill="#FFC107"
        d="M43.611 20.083H42V20H24v8h11.303c-1.65 4.657-6.067 8-11.303 8-6.627 0-12-5.373-12-12s5.373-12 12-12c3.059 0 5.842 1.154 7.961 3.039l5.657-5.657C34.045 6.053 29.268 4 24 4 12.955 4 4 12.955 4 24s8.955 20 20 20 20-8.955 20-20c0-1.341-.138-2.65-.389-3.917z"
      />
      <path
        fill="#FF3D00"
        d="m6.306 14.691 6.571 4.819C14.655 15.108 18.961 12 24 12c3.059 0 5.842 1.154 7.961 3.039l5.657-5.657C34.045 6.053 29.268 4 24 4c-7.682 0-14.344 4.337-17.694 10.691z"
      />
      <path
        fill="#4CAF50"
        d="M24 44c5.166 0 9.86-1.977 13.409-5.192l-6.19-5.238C29.14 35.143 26.69 36 24 36c-5.215 0-9.619-3.317-11.283-7.948l-6.522 5.025C9.505 39.556 16.227 44 24 44z"
      />
      <path
        fill="#1976D2"
        d="M43.611 20.083H42V20H24v8h11.303a12.04 12.04 0 0 1-4.09 5.57l.003-.002 6.19 5.238C36.969 39.205 44 34 44 24c0-1.341-.138-2.65-.389-3.917z"
      />
    </svg>
  );
}

export default function Login() {
  const { user, loading, logout } = useAuth();
  const [loginError, setLoginError] = useState("");
  const displayName = user?.name?.trim() || user?.email?.trim() || "sua conta";

  function beginLogin() {
    setLoginError("");
    if (isGithubPagesStatic) {
      window.location.href = `${authenticatedAppUrl}/?login=1`;
      return;
    }
    try {
      startLogin();
    } catch {
      setLoginError(
        "O login seguro não está configurado neste endereço. Tente novamente no site principal."
      );
    }
  }

  return (
    <main className="login-screen">
      <section className="login-panel" aria-labelledby="login-title">
        <Link
          className="login-brand"
          href="/"
          aria-label="Palavra Viva — início"
        >
          <span className="login-brand-icon" aria-hidden="true">
            <BookOpen size={22} strokeWidth={1.8} />
          </span>
          <span className="login-brand-name">
            Palavra <strong>Viva</strong>
          </span>
          <span className="login-brand-badge">BPM</span>
        </Link>

        {loading ? (
          <div className="login-loading" role="status">
            Verificando sua conta…
          </div>
        ) : user ? (
          <div className="login-account-state">
            <h1 id="login-title">Bem-vindo de volta</h1>
            <p>
              Olá, <strong>{displayName}</strong>. Suas anotações pessoais estão
              associadas a esta conta.
            </p>
            <Link className="login-google-button" href="/">
              <BookOpen size={18} />
              Acessar o Palavra Viva
            </Link>
            <button
              className="login-signout-button"
              type="button"
              onClick={() => void logout()}
            >
              <LogOut size={15} />
              Sair da conta
            </button>
          </div>
        ) : (
          <>
            <h1 id="login-title">Bem-vindo de volta</h1>
            <p className="login-description">
              Entre para acessar suas pesquisas, o calendário devocional e suas
              notas.
            </p>

            <button
              className="login-google-button"
              type="button"
              onClick={beginLogin}
            >
              <GoogleMark />
              <span>Continuar com Google</span>
            </button>

            {loginError && (
              <p className="login-error-message" role="alert">
                {loginError}
              </p>
            )}

            <div className="login-divider">
              <span>ACESSO SEGURO PELO GOOGLE</span>
            </div>

            <div className="login-support-row">
              <span>Sua senha não é solicitada nesta página.</span>
              <a
                href="https://accounts.google.com/signin/recovery"
                target="_blank"
                rel="noreferrer"
              >
                Esqueceu o acesso?
              </a>
            </div>

            <p className="login-create-account">
              Ainda não tem perfil? Ao continuar com Google, sua conta Palavra
              Viva é criada automaticamente.
            </p>

            <Link className="login-visitor-link" href="/">
              Acessar como visitante <ArrowRight size={15} />
            </Link>
          </>
        )}
      </section>

      <Link className="login-back-link" href="/">
        <LogIn size={14} /> Voltar ao Palavra Viva
      </Link>
    </main>
  );
}
