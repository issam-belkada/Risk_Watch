import { useEffect, useState, type FormEvent } from "react";
import { Plus, Search } from "lucide-react";
import { Link } from "react-router-dom";
import api from "../../lib/axios";
import Card from "../../components/ui/Card";
import Button from "../../components/ui/Button";
import Input from "../../components/ui/Input";
import { useAuth } from "../../hooks/useAuth";

interface Client { id: number; raison_sociale: string; siren: string | null; secteur: string; tranche_effectif: string; delai_paiement_jours: number }

export default function Clients() {
  const { user } = useAuth();
  const canEdit = user?.role === "analyste" || user?.role === "admin";
  const [clients, setClients] = useState<Client[]>([]);
  const [search, setSearch] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [error, setError] = useState("");
  const [form, setForm] = useState({ raison_sociale: "", siren: "", secteur: "services", tranche_effectif: "micro", date_creation: "", delai_paiement_jours: 30 });
  const load = () => api.get<Client[]>("/clients").then((r) => setClients(r.data));
  useEffect(() => { load(); }, []);

  const submit = async (event: FormEvent) => {
    event.preventDefault(); setError("");
    try { await api.post("/clients", { ...form, siren: form.siren || null, date_creation: form.date_creation || null, tranche_effectif: form.tranche_effectif }); setShowForm(false); setForm({ raison_sociale: "", siren: "", secteur: "services", tranche_effectif: "micro", date_creation: "", delai_paiement_jours: 30 }); await load(); }
    catch (err: any) { setError(err?.response?.data?.detail || "Impossible de créer le client."); }
  };

  const filtered = clients.filter((c) => c.raison_sociale.toLowerCase().includes(search.toLowerCase()) || c.siren?.includes(search));
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4"><div><h2 className="text-2xl font-semibold">Clients</h2><p className="mt-1 text-sm text-muted-foreground">{clients.length} client(s) dans votre organisation.</p></div>{canEdit && <Button onClick={() => setShowForm(!showForm)}><Plus size={16} /> Nouveau client</Button>}</div>
      {showForm && <Card><h3 className="font-semibold">Créer un client</h3><form onSubmit={submit} className="mt-4 grid gap-4 md:grid-cols-2"><Input label="Raison sociale" value={form.raison_sociale} onChange={(e) => setForm({ ...form, raison_sociale: e.target.value })} required /><Input label="SIREN" value={form.siren} onChange={(e) => setForm({ ...form, siren: e.target.value })} /><div className="space-y-2"><label className="block text-sm font-medium">Secteur</label><select className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm" value={form.secteur} onChange={(e) => setForm({ ...form, secteur: e.target.value })}>{["commerce","industrie","services","construction","transport","hotellerie_restauration","sante","autre"].map((v) => <option key={v} value={v}>{v}</option>)}</select></div><div className="space-y-2"><label className="block text-sm font-medium">Effectif</label><select className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm" value={form.tranche_effectif} onChange={(e) => setForm({ ...form, tranche_effectif: e.target.value })}><option value="micro">0-9</option><option value="petite">10-49</option><option value="moyenne">50-249</option><option value="grande">250+</option></select></div><Input label="Date de création" type="date" value={form.date_creation} onChange={(e) => setForm({ ...form, date_creation: e.target.value })} /><Input label="Délai de paiement (jours)" type="number" min="0" max="180" value={form.delai_paiement_jours} onChange={(e) => setForm({ ...form, delai_paiement_jours: Number(e.target.value) })} />{error && <p className="text-sm text-red-600 md:col-span-2">{error}</p>}<Button type="submit" className="md:col-span-2">Créer</Button></form></Card>}
      <Card padding={false}>
        <div className="border-b border-border p-4"><div className="relative max-w-sm"><Search size={16} className="absolute left-3 top-3 text-muted-foreground" /><input className="h-10 w-full rounded-md border border-input bg-background pl-9 pr-3 text-sm" placeholder="Rechercher un client..." value={search} onChange={(e) => setSearch(e.target.value)} /></div></div>
        <div className="overflow-x-auto"><table className="w-full text-sm"><thead><tr className="border-b border-border text-left text-muted-foreground"><th className="p-4">Client</th><th className="p-4">SIREN</th><th className="p-4">Secteur</th><th className="p-4">Délai</th></tr></thead><tbody>{filtered.map((c) => <tr key={c.id} className="border-b border-border last:border-0 hover:bg-muted/50"><td className="p-4"><Link className="font-medium hover:underline" to={`/clients/${c.id}`}>{c.raison_sociale}</Link></td><td className="p-4 text-muted-foreground">{c.siren || "—"}</td><td className="p-4 capitalize">{c.secteur.replaceAll("_", " ")}</td><td className="p-4">{c.delai_paiement_jours} j</td></tr>)}</tbody></table></div>
      </Card>
    </div>
  );
}
