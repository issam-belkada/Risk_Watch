
import { useState } from "react";
import { Link, Navigate, useNavigate } from "react-router-dom";
import {
  Eye,
  EyeOff,
  ShieldCheck,
  LockKeyhole,
  ArrowRight,
  Activity,
} from "lucide-react";

import Button from "../../components/ui/Button";
import Input from "../../components/ui/Input";
import { useAuth } from "../../hooks/useAuth";

export default function Login() {
  const { login, isAuthenticated, isLoading } = useAuth();
  const navigate = useNavigate();

  const [showPassword, setShowPassword] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  if (isLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background text-sm text-muted-foreground">
        Chargement...
      </div>
    );
  }

  if (isAuthenticated) {
    return <Navigate to="/" replace />;
  }

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError("");
    setIsSubmitting(true);

    try {
      await login({
        username: email,
        password,
      });

      navigate("/", { replace: true });
    } catch {
      setError("Email ou mot de passe incorrect.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <main className="relative flex min-h-screen items-center justify-center overflow-hidden bg-background px-4 py-1 text-foreground">

      {/* Background effects */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className="absolute -left-40 -top-40 h-96 w-96 rounded-full bg-cyan-500/[0.07] blur-[120px]" />
        <div className="absolute -bottom-40 -right-40 h-96 w-96 rounded-full bg-violet-500/[0.08] blur-[120px]" />

        <div
          className="absolute inset-0 opacity-[0.025]"
          style={{
            backgroundImage:
              "linear-gradient(rgba(0,229,255,0.5) 1px, transparent 1px), linear-gradient(90deg, rgba(0,229,255,0.5) 1px, transparent 1px)",
            backgroundSize: "45px 45px",
          }}
        />
      </div>

      <div className="relative z-10 w-full max-w-[420px]">

        {/* Brand */}
        <div className="mb-9 text-center">
          

          <Link
            to="/"
            className="text-2xl font-bold tracking-tight"
          >
            RiskWatch<span className="text-cyan-400">.</span>
          </Link>

          <p className="mt-2 text-[10px] font-medium tracking-[0.25em] text-muted-foreground">
            FINANCIAL INTELLIGENCE
          </p>
        </div>

        {/* Login card */}
        <div className="rounded-2xl border border-border bg-card/90 p-6 shadow-2xl shadow-cyan-500/[0.03] backdrop-blur-xl sm:p-8">

          {/* Card heading */}
          <div className="mb-7">
            <div className="mb-4 flex items-center gap-2">
              <span className="h-1.5 w-1.5 rounded-full bg-lime-400 shadow-[0_0_8px_rgba(163,255,18,0.8)]" />
              <span className="text-[10px] font-semibold tracking-[0.16em] text-muted-foreground">
                SECURE ACCESS
              </span>
            </div>

            <h1 className="text-2xl font-bold tracking-tight">
              Welcome back<span className="text-cyan-400">.</span>
            </h1>

            <p className="mt-2 text-sm text-muted-foreground">
              Connectez-vous à votre espace RiskWatch.
            </p>
          </div>

          {/* Form */}
          <form onSubmit={handleSubmit} className="space-y-5">

            <Input
              label="Adresse email"
              type="email"
              name="email"
              placeholder="nom@entreprise.fr"
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />

            {/* Password */}
            <div className="relative">
              <Input
                label="Mot de passe"
                type={showPassword ? "text" : "password"}
                name="password"
                placeholder="Votre mot de passe"
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                className="pr-11"
              />

              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                aria-label={
                  showPassword
                    ? "Masquer le mot de passe"
                    : "Afficher le mot de passe"
                }
                className="absolute right-3 top-[34px] rounded-md p-1 text-muted-foreground transition-colors hover:text-cyan-400"
              >
                {showPassword ? (
                  <EyeOff size={16} />
                ) : (
                  <Eye size={16} />
                )}
              </button>
            </div>

            {/* Error */}
            {error && (
              <div
                role="alert"
                className="rounded-lg border border-rose-500/20 bg-rose-500/5 px-3 py-2.5 text-xs text-rose-500"
              >
                {error}
              </div>
            )}

            {/* Submit */}
            <Button
              type="submit"
              className="group flex w-full items-center justify-center gap-2 border border-cyan-400/30 bg-cyan-400 text-slate-950 shadow-[0_0_18px_rgba(0,229,255,0.12)] transition-all hover:bg-cyan-300 hover:shadow-[0_0_25px_rgba(0,229,255,0.22)]"
              size="lg"
              disabled={isSubmitting}
            >
              {isSubmitting ? (
                <>
                  <Activity size={16} className="animate-pulse" />
                  Connexion...
                </>
              ) : (
                <>
                  Se connecter
                  <ArrowRight
                    size={16}
                    className="transition-transform group-hover:translate-x-1"
                  />
                </>
              )}
            </Button>
          </form>

          {/* Security info */}
          <div className="mt-6 flex items-center justify-center gap-2 border-t border-border pt-5">
            <LockKeyhole size={13} className="text-cyan-500" />
            <p className="text-[10px] text-muted-foreground">
              Connexion sécurisée et données protégées
            </p>
          </div>

          {/* Register */}
          <div className="mt-5 text-center">
            <p className="text-xs text-muted-foreground">
              Vous n'avez pas de compte ?{" "}
              <Link
                to="/register"
                className="font-semibold text-cyan-500 transition-colors hover:text-violet-500"
              >
                Créer un compte
              </Link>
            </p>
          </div>
        </div>

        {/* Footer */}
        <div className="mt-7 flex items-center justify-center gap-2">
          <span className="text-[10px] tracking-wide text-muted-foreground">
            © {new Date().getFullYear()} RISKWATCH
          </span>
          <span className="h-1 w-1 rounded-full bg-cyan-500" />
          <span className="text-[10px] text-muted-foreground">
            All rights reserved
          </span>
        </div>
      </div>
    </main>
  );
}
