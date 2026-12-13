import { useEffect, useState, type FormEvent } from "react";
import api from "../../lib/axios";
import Card from "../../components/ui/Card";
import Button from "../../components/ui/Button";
import Input from "../../components/ui/Input";
import type { User } from "../../types/auth.types";

export default function Users() {
  const [users, setUsers] = useState<User[]>([]);
  const [form, setForm] = useState({ nom: "", email: "", mot_de_passe: "", role: "lecteur" });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const load = () => api.get<User[]>("/users").then((r) => setUsers(r.data)).finally(() => setLoading(false));
  useEffect(() => { load(); }, []);

  const submit = async (event: FormEvent) => {
    event.preventDefault(); setError("");
    try { await api.post("/users", form); setForm({ nom: "", email: "", mot_de_passe: "", role: "lecteur" }); await load(); }
    catch (err: any) { setError(err?.response?.data?.detail || "Impossible de créer l'utilisateur."); }
  };

  return (
    <div className="space-y-6">
      <div><h2 className="text-2xl font-semibold">Utilisateurs</h2><p className="mt-1 text-sm text-muted-foreground">Gérez les membres de votre organisation.</p></div>
      <Card className="max-w-2xl"><h3 className="font-semibold">Ajouter un utilisateur</h3><form onSubmit={submit} className="mt-4 grid gap-4 sm:grid-cols-2"><Input label="Nom" value={form.nom} onChange={(e) => setForm({ ...form, nom: e.target.value })} required /><Input label="Email" type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} required /><Input label="Mot de passe" type="password" minLength={8} value={form.mot_de_passe} onChange={(e) => setForm({ ...form, mot_de_passe: e.target.value })} required /><div className="space-y-2"><label className="block text-sm font-medium">Rôle</label><select className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm" value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })}><option value="lecteur">Lecteur</option><option value="analyste">Analyste</option><option value="admin">Administrateur</option></select></div>{error && <p className="text-sm text-red-600 sm:col-span-2">{error}</p>}<Button type="submit" className="sm:col-span-2">Ajouter</Button></form></Card>
      <Card padding={false}><div className="overflow-x-auto"><table className="w-full text-sm"><thead><tr className="border-b border-border text-left text-muted-foreground"><th className="p-4">Nom</th><th className="p-4">Email</th><th className="p-4">Rôle</th></tr></thead><tbody>{loading ? <tr><td className="p-4" colSpan={3}>Chargement...</td></tr> : users.map((u) => <tr key={u.id} className="border-b border-border last:border-0"><td className="p-4 font-medium">{u.nom}</td><td className="p-4">{u.email}</td><td className="p-4 capitalize">{u.role}</td></tr>)}</tbody></table></div></Card>
    </div>
  );
}
