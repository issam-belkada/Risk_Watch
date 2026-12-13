
import { useEffect, useState } from "react";
import {
  Building2,
  BriefcaseBusiness,
  CalendarDays,
  Plus,
  RefreshCw,
  Search,
  UsersRound,
  ChevronRight,
} from "lucide-react";
import { useNavigate } from "react-router-dom";
import api from "../../lib/axios";
import Card from "../../components/ui/Card";
import Button from "../../components/ui/Button";
import Input from "../../components/ui/Input";
import PageHeader from "../../components/ui/PageHeader";
import StatCard from "../../components/ui/StatCard";
import { useAuth } from "../../hooks/useAuth";

interface Client {
  id: number;
  raison_sociale: string;
  siren: string | null;
  secteur: string;
  tranche_effectif: string;
  delai_paiement_jours: number;
}

const initialForm = {
  raison_sociale: "",
  siren: "",
  secteur: "services",
  tranche_effectif: "micro",
  date_creation: "",
  delai_paiement_jours: 30,
};

export default function Clients() {
  const { user } = useAuth();
  const navigate = useNavigate();

  const canEdit = user?.role === "analyste" || user?.role === "admin";

  const [clients, setClients] = useState<Client[]>([]);
  const [search, setSearch] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState(initialForm);

  // Charger les clients
  const load = async () => {
    setLoading(true);

    try {
      const response = await api.get<Client[]>("/clients");
      setClients(response.data);
    } catch {
      setError("Impossible de charger les clients.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  // Recherche
  const filtered = clients.filter((client) => {
    const query = search.toLowerCase().trim();

    return (
      client.raison_sociale.toLowerCase().includes(query) ||
      client.siren?.includes(query)
    );
  });

  // Statistiques
  const secteurs = new Set(clients.map((client) => client.secteur)).size;

  const averageDelay = clients.length
    ? Math.round(
        clients.reduce(
          (sum, client) => sum + client.delai_paiement_jours,
          0
        ) / clients.length
      )
    : 0;

  // Création client
  const handleCreate = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError("");
    setSaving(true);

    try {
      await api.post("/clients", {
        ...form,
        siren: form.siren || null,
        date_creation: form.date_creation || null,
      });

      setShowForm(false);
      setForm(initialForm);

      await load();
    } catch (err: any) {
      setError(
        err?.response?.data?.detail || "Impossible de créer le client."
      );
    } finally {
      setSaving(false);
    }
  };

  // Navigation vers les détails du client
  const handleClientClick = (clientId: number) => {
    navigate(`/clients/${clientId}`);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <PageHeader
        eyebrow="Customer intelligence"
        title="Clients"
        description="Centralisez les informations, les conditions de paiement et les relations clients."
        actions={
          canEdit ? (
            <button
              onClick={() => setShowForm((value) => !value)}
              className="flex items-center gap-2 rounded-lg border border-cyan-400/30 bg-cyan-400/5 px-3 py-2 text-xs font-semibold text-cyan-400 transition hover:bg-cyan-400/10"
            >
              <Plus size={13} />
              Nouveau client
            </button>
          ) : undefined
        }
      />

      {/* Statistics */}
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          title="Clients actifs"
          value={clients.length.toLocaleString("fr-FR")}
          description="Portefeuille enregistré"
          icon={UsersRound}
          color="#00E5FF"
        />

        <StatCard
          title="Secteurs"
          value={secteurs.toLocaleString("fr-FR")}
          description="Diversité économique"
          icon={BriefcaseBusiness}
          color="#A855F7"
        />

        <StatCard
          title="Délai moyen"
          value={`${averageDelay} j`}
          description="Délai de paiement moyen"
          icon={CalendarDays}
          color="#FF9F43"
        />

        <StatCard
          title="Résultats"
          value={filtered.length.toLocaleString("fr-FR")}
          description="Après recherche"
          icon={Search}
          color="#A3FF12"
        />
      </div>

      {/* Create client form */}
      {showForm && (
        <Card className="border-border/70">
          <div className="mb-5 flex items-center gap-2.5">
            <Building2 size={15} className="text-cyan-400" />

            <div>
              <h3 className="text-sm font-semibold">Créer un client</h3>
              <p className="mt-0.5 text-[11px] text-muted-foreground">
                Ajoutez une nouvelle société au portefeuille.
              </p>
            </div>
          </div>

          <form onSubmit={handleCreate} className="grid gap-4 md:grid-cols-2">
            <Input
              label="Raison sociale"
              value={form.raison_sociale}
              onChange={(event) =>
                setForm({ ...form, raison_sociale: event.target.value })
              }
              required
            />

            <Input
              label="SIREN"
              value={form.siren}
              onChange={(event) =>
                setForm({ ...form, siren: event.target.value })
              }
            />

            <div className="space-y-2">
              <label className="block text-sm font-medium">Secteur</label>

              <select
                className="h-10 w-full rounded-lg border border-input bg-background px-3 text-sm outline-none focus:border-cyan-400"
                value={form.secteur}
                onChange={(event) =>
                  setForm({ ...form, secteur: event.target.value })
                }
              >
                {[
                  "commerce",
                  "industrie",
                  "services",
                  "construction",
                  "transport",
                  "hotellerie_restauration",
                  "sante",
                  "autre",
                ].map((value) => (
                  <option key={value} value={value}>
                    {value.replaceAll("_", " ")}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-2">
              <label className="block text-sm font-medium">Effectif</label>

              <select
                className="h-10 w-full rounded-lg border border-input bg-background px-3 text-sm outline-none focus:border-cyan-400"
                value={form.tranche_effectif}
                onChange={(event) =>
                  setForm({ ...form, tranche_effectif: event.target.value })
                }
              >
                <option value="micro">0-9</option>
                <option value="petite">10-49</option>
                <option value="moyenne">50-249</option>
                <option value="grande">250+</option>
              </select>
            </div>

            <Input
              label="Date de création"
              type="date"
              value={form.date_creation}
              onChange={(event) =>
                setForm({ ...form, date_creation: event.target.value })
              }
            />

            <Input
              label="Délai de paiement (jours)"
              type="number"
              min="0"
              max="180"
              value={form.delai_paiement_jours}
              onChange={(event) =>
                setForm({
                  ...form,
                  delai_paiement_jours: Number(event.target.value),
                })
              }
            />

            {error && (
              <p className="text-sm text-rose-400 md:col-span-2">{error}</p>
            )}

            <Button
              type="submit"
              disabled={saving}
              className="bg-cyan-400 text-slate-950 hover:opacity-90 md:col-span-2"
            >
              {saving ? "Création..." : "Créer le client"}
            </Button>
          </form>
        </Card>
      )}

      {/* Search */}
      <Card className="border-border/70">
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div>
            <h3 className="text-sm font-semibold">Répertoire clients</h3>
            <p className="mt-1 text-[11px] text-muted-foreground">
              Recherchez une société ou son SIREN.
            </p>
          </div>

          <div className="relative">
            <Search
              size={14}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground"
            />

            <input
              className="h-10 w-full rounded-lg border border-input bg-background pl-9 pr-3 text-xs outline-none transition focus:border-cyan-400 sm:w-64"
              placeholder="Rechercher un client..."
              value={search}
              onChange={(event) => setSearch(event.target.value)}
            />
          </div>
        </div>
      </Card>

      {/* Clients table */}
      <Card padding={false} className="overflow-hidden border-border/70">
        <div className="flex items-center justify-between border-b border-border px-5 py-4">
          <div>
            <h3 className="text-sm font-semibold">Tous les clients</h3>

            <p className="mt-1 text-[11px] text-muted-foreground">
              {loading ? "Actualisation..." : `${filtered.length} résultat(s)`}
            </p>
          </div>

          <button
            onClick={load}
            disabled={loading}
            className="flex items-center gap-2 rounded-lg border border-cyan-400/20 px-3 py-2 text-[11px] font-semibold text-cyan-400 transition hover:bg-cyan-400/5 disabled:opacity-50"
          >
            <RefreshCw
              size={12}
              className={loading ? "animate-spin" : ""}
            />
            Actualiser
          </button>
        </div>

        {error && !showForm && (
          <p className="px-5 py-3 text-xs text-rose-400">{error}</p>
        )}

        <div className="overflow-x-auto">
          <table className="w-full min-w-[680px] text-left text-sm">
            <thead>
              <tr className="border-b border-border bg-muted/20 text-[10px] uppercase tracking-wider text-muted-foreground">
                <th className="px-5 py-3.5 font-medium">Client</th>
                <th className="px-5 py-3.5 font-medium">SIREN</th>
                <th className="px-5 py-3.5 font-medium">Secteur</th>
                <th className="px-5 py-3.5 font-medium">Effectif</th>
                <th className="px-5 py-3.5 font-medium">Délai</th>
              </tr>
            </thead>

            <tbody>
              {loading ? (
                <tr>
                  <td
                    colSpan={5}
                    className="px-5 py-10 text-center text-xs text-muted-foreground"
                  >
                    Chargement des clients...
                  </td>
                </tr>
              ) : filtered.length === 0 ? (
                <tr>
                  <td
                    colSpan={5}
                    className="px-5 py-10 text-center text-xs text-muted-foreground"
                  >
                    Aucun client trouvé.
                  </td>
                </tr>
              ) : (
                filtered.map((client) => (
                  <tr
                    key={client.id}
                    onClick={() => handleClientClick(client.id)}
                    onKeyDown={(event) => {
                      if (event.key === "Enter" || event.key === " ") {
                        event.preventDefault();
                        handleClientClick(client.id);
                      }
                    }}
                    tabIndex={0}
                    role="link"
                    aria-label={`Voir les détails de ${client.raison_sociale}`}
                    className="group cursor-pointer border-b border-border/60 transition-colors last:border-0 hover:bg-cyan-400/[0.04] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-cyan-400"
                  >
                    <td className="px-5 py-4">
                      <div className="flex items-center gap-2">
                        <span className="font-semibold transition-colors group-hover:text-cyan-400">
                          {client.raison_sociale}
                        </span>

                        <ChevronRight
                          size={14}
                          className="text-muted-foreground opacity-0 transition-all group-hover:translate-x-1 group-hover:text-cyan-400 group-hover:opacity-100"
                        />
                      </div>
                    </td>

                    <td className="px-5 py-4 text-xs text-muted-foreground">
                      {client.siren || "—"}
                    </td>

                    <td className="px-5 py-4 text-xs capitalize">
                      {client.secteur.replaceAll("_", " ")}
                    </td>

                    <td className="px-5 py-4 text-xs text-muted-foreground">
                      {client.tranche_effectif}
                    </td>

                    <td className="px-5 py-4">
                      <span className="rounded-full border border-cyan-400/20 bg-cyan-400/5 px-2.5 py-1 text-xs font-semibold text-cyan-400">
                        {client.delai_paiement_jours} j
                      </span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </Card>

      {/* Footer */}
      <div className="flex items-center justify-between border-t border-border pt-4 text-[10px] text-muted-foreground">
        <span className="font-semibold tracking-wider">
          RISKWATCH · CUSTOMER MANAGEMENT
        </span>

        <span>{filtered.length} client(s) affiché(s)</span>
      </div>
    </div>
  );
}
