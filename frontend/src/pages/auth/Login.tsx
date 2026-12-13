
import { useState } from "react";
import { Link } from "react-router-dom";
import { Eye, EyeOff } from "lucide-react";
import Button from "../../components/ui/Button";
import Input from "../../components/ui/Input";

export default function Login() {
  const [showPassword, setShowPassword] = useState(false);

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    // L'authentification API sera ajoutée ensuite.
  };

  return (
    <main className="flex min-h-screen items-center justify-center bg-background px-4 py-10 text-foreground">
      <div className="w-full max-w-[400px]">

        <div className="mb-10 text-center">
          <Link to="/" className="text-2xl font-semibold tracking-tight">
            RiskWatch<span className="text-muted-foreground">.</span>
          </Link>
          <p className="mt-2 text-sm text-muted-foreground">
            Invoice risk management
          </p>
        </div>

        <div className="rounded-xl border border-border bg-card p-7 sm:p-8">

          <div className="mb-7">
            <h1 className="text-2xl font-semibold tracking-tight">
              Welcome back
            </h1>
            <p className="mt-2 text-sm text-muted-foreground">
              Connectez-vous à votre espace RiskWatch.
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-5">

            <Input
              label="Adresse email"
              type="email"
              name="email"
              placeholder="nom@entreprise.fr"
              autoComplete="email"
              required
            />

            <div className="space-y-2">
              <div className="relative">
                <Input
                  label="Mot de passe"
                  type={showPassword ? "text" : "password"}
                  name="password"
                  placeholder="Votre mot de passe"
                  autoComplete="current-password"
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
                  className="absolute right-3 top-[34px] text-muted-foreground hover:text-foreground"
                >
                  {showPassword ? (
                    <EyeOff size={17} />
                  ) : (
                    <Eye size={17} />
                  )}
                </button>
              </div>
            </div>

            <Button type="submit" className="w-full" size="lg">
              Se connecter
            </Button>

          </form>

          <div className="mt-6 border-t border-border pt-6 text-center">
            <p className="text-sm text-muted-foreground">
              Vous n'avez pas de compte ?
              {" "}
              <Link
                to="/register"
                className="font-medium text-foreground underline underline-offset-4"
              >
                Créer un compte
              </Link>
            </p>
          </div>

        </div>

        <p className="mt-6 text-center text-xs text-muted-foreground">
          © {new Date().getFullYear()} RiskWatch. Tous droits réservés.
        </p>

      </div>
    </main>
  );
}
