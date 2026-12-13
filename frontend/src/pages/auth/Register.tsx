
import { useState, type FormEvent } from "react";
import { Link, Navigate, useNavigate } from "react-router-dom";
import Button from "../../components/ui/Button";
import Input from "../../components/ui/Input";
import { useAuth } from "../../hooks/useAuth";

export default function Register() {
  const { register, isAuthenticated, isLoading } = useAuth();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    nom_organisation: "",
    nom: "",
    email: "",
    mot_de_passe: "",
  });

  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  if (isLoading) return null;
  if (isAuthenticated) return <Navigate to="/" replace />;

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setError("");
    setSubmitting(true);

    try {
      await register(form);
      navigate("/login", { replace: true });
    } catch (err: any) {
      setError(err?.response?.data?.detail || "Impossible de créer le compte.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main className="flex min-h-screen items-center justify-center bg-background px-4 py-10">
      <div className="w-full max-w-[440px] rounded-xl border border-cyan-500/20 bg-card p-7 shadow-[0_0_30px_rgba(34,211,238,0.04)] sm:p-8">

        <div className="mb-7">
          <h1 className="text-2xl font-semibold text-foreground">
            Créer votre organisation
            <span className="text-cyan-400">.</span>
          </h1>

          <p className="mt-2 text-sm text-muted-foreground">
            Vous serez administrateur de votre espace RiskWatch.
          </p>
        </div>

        <form onSubmit={submit} className="space-y-4">
          <Input
            label="Nom de l'organisation"
            value={form.nom_organisation}
            onChange={(e) =>
              setForm({ ...form, nom_organisation: e.target.value })
            }
            required
          />

          <Input
            label="Nom complet"
            value={form.nom}
            onChange={(e) => setForm({ ...form, nom: e.target.value })}
            required
          />

          <Input
            label="Adresse email"
            type="email"
            value={form.email}
            onChange={(e) => setForm({ ...form, email: e.target.value })}
            required
          />

          <Input
            label="Mot de passe"
            type="password"
            minLength={8}
            value={form.mot_de_passe}
            onChange={(e) =>
              setForm({ ...form, mot_de_passe: e.target.value })
            }
            required
          />

          {error && (
            <p className="rounded-md border border-rose-500/20 bg-rose-500/5 px-3 py-2 text-sm text-rose-500">
              {error}
            </p>
          )}

          <Button
            type="submit"
            className="w-full"
            size="lg"
            disabled={submitting}
          >
            {submitting ? "Création..." : "Créer mon compte"}
          </Button>
        </form>

        <p className="mt-6 text-center text-sm text-muted-foreground">
          Déjà inscrit ?{" "}
          <Link
            className="font-medium text-cyan-500 underline underline-offset-4 transition-colors hover:text-violet-500"
            to="/login"
          >
            Se connecter
          </Link>
        </p>
      </div>
    </main>
  );
}
