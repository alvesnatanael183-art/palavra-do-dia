import { useState } from "react";
import { ArrowRight, BookOpen, LogIn } from "lucide-react";
import { Link } from "wouter";
import SiteHeader from "@/components/SiteHeader";
import { useAuth } from "@/_core/hooks/useAuth";
import { startLogin } from "@/const";
import { authenticatedAppUrl, isGithubPagesStatic } from "@/lib/deployment";

export default function Login() {
  const { user, loading } = useAuth();
  const [loginError, setLoginError] = useState("");
  const displayName = user?.name?.trim() || user?.email?.trim() || "sua conta";

  function beginLogin() {
    setLoginError("");
    if (isGithubPagesStatic) {
      window.location.href = `${authenticatedAppUrl}/entrar`;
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
    <div className="site-shell">
      <SiteHeader />
      <main className="login-page">
        <section className="login-card" aria-labelledby="login-title">
          <span className="login-mark" aria-hidden="true">
            <BookOpen size={23} strokeWidth={1.8} />
          </span>
          <span className="section-kicker">PALAVRA VIVA</span>
          {loading ? (
            <div className="login-status" role="status">
              Verificando sua conta…
            </div>
          ) : user ? (
            <>
              <h1 id="login-title">Você já está conectado</h1>
              <p>
                Olá, <strong>{displayName}</strong>. Suas anotações pessoais
                podem ser acessadas nesta conta.
              </p>
              <Link className="login-primary-link" href="/">
                Continuar lendo <ArrowRight size={16} />
              </Link>
            </>
          ) : (
            <>
              <h1 id="login-title">Entre na sua conta</h1>
              <p>
                Entre para sincronizar suas anotações pessoais. A leitura da
                Bíblia, a busca e as mensagens do profeta continuam livres para
                todos, sem login.
              </p>
              <button
                className="login-provider-button"
                type="button"
                onClick={beginLogin}
              >
                <LogIn size={17} />
                Continuar com Google
              </button>
              {loginError && (
                <p className="login-error" role="alert">
                  {loginError}
                </p>
              )}
              <p className="login-security-note">
                A autenticação é concluída pelo provedor seguro; esta página não
                coleta nem armazena sua senha.
              </p>
            </>
          )}
          <div className="login-divider" />
          <Link className="login-guest-link" href="/">
            Acessar como visitante <ArrowRight size={15} />
          </Link>
        </section>
      </main>
    </div>
  );
}
