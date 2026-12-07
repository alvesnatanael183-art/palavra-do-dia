import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import NotFound from "@/pages/NotFound";
import { Route, Router as WouterRouter, Switch } from "wouter";
import { useHashLocation } from "wouter/use-hash-location";
import ErrorBoundary from "./components/ErrorBoundary";
import { ThemeProvider } from "./contexts/ThemeContext";
import Home from "./pages/Home";
import Login from "./pages/Login";
import Reader from "./pages/Reader";
import SearchPage from "./pages/Search";
import Messages from "./pages/Messages";
import { githubPagesHrefs, isGithubPagesStatic } from "./lib/deployment";

function PageRoutes() {
  return (
    <Switch>
      {/* Conteúdo público: autenticação não pode envolver estas rotas. */}
      <Route path="/" component={Home} />
      <Route path="/entrar" component={Login} />
      <Route path="/busca" component={SearchPage} />
      <Route path="/mensagens" component={Messages} />
      <Route path="/leitura/:book/:chapter" component={Reader} />
      <Route path="/404" component={NotFound} />
      <Route component={NotFound} />
    </Switch>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <ThemeProvider defaultTheme="purple-light" switchable>
        <TooltipProvider>
          <Toaster />
          <WouterRouter
            hook={isGithubPagesStatic ? useHashLocation : undefined}
            hrefs={isGithubPagesStatic ? githubPagesHrefs : undefined}
          >
            <PageRoutes />
          </WouterRouter>
        </TooltipProvider>
      </ThemeProvider>
    </ErrorBoundary>
  );
}
