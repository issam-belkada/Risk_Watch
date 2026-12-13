import { useEffect, useState, type FormEvent } from "react";
import { RefreshCw, ShieldCheck, UserPlus, UsersRound } from "lucide-react";
import api from "../../lib/axios";
import Card from "../../components/ui/Card";
import Button from "../../components/ui/Button";
import Input from "../../components/ui/Input";
import PageHeader from "../../components/ui/PageHeader";
import StatCard from "../../components/ui/StatCard";
import type { User } from "../../types/auth.types";

export default function Users() {
	const [users, setUsers] = useState<User[]>([]);
	const [form, setForm] = useState({
		nom: "",
		email: "",
		mot_de_passe: "",
		role: "lecteur",
	});
	const [error, setError] = useState("");
	const [loading, setLoading] = useState(true);

	const load = async () => {
		setLoading(true);
		try {
			const response = await api.get<User[]>("/users");
			setUsers(response.data);
		} finally {
			setLoading(false);
		}
	};

	useEffect(() => {
		load();
	}, []);

	const submit = async (event: FormEvent) => {
		event.preventDefault();
		setError("");
		try {
			await api.post("/users", form);
			setForm({ nom: "", email: "", mot_de_passe: "", role: "lecteur" });
			await load();
		} catch (err: any) {
			setError(
				err?.response?.data?.detail || "Impossible de créer l'utilisateur."
			);
		}
	};

	const admins = users.filter((user) => user.role === "admin").length;
	const analysts = users.filter((user) => user.role === "analyste").length;

	return (
		<div className="space-y-6">
			<PageHeader
				eyebrow="Organization management"
				title="Utilisateurs"
				description="Gérez les membres, les rôles et les permissions de votre organisation."
				actions={
					<button
						onClick={load}
						disabled={loading}
						className="flex items-center gap-2 rounded-lg border border-cyan-400/30 bg-cyan-400/5 px-3 py-2 text-xs font-semibold text-cyan-400 disabled:opacity-50"
					>
						<RefreshCw
							size={13}
							className={loading ? "animate-spin" : ""}
						/>
						Actualiser
					</button>
				}
			/>

			<div className="grid gap-3 sm:grid-cols-3">
				<StatCard
					title="Utilisateurs"
					value={users.length.toLocaleString("fr-FR")}
					description="Membres enregistrés"
					icon={UsersRound}
					color="#00E5FF"
				/>
				<StatCard
					title="Analystes"
					value={analysts.toLocaleString("fr-FR")}
					description="Accès d'analyse"
					icon={UserPlus}
					color="#A855F7"
				/>
				<StatCard
					title="Administrateurs"
					value={admins.toLocaleString("fr-FR")}
					description="Accès administrateur"
					icon={ShieldCheck}
					color="#A3FF12"
				/>
			</div>

			<div className="grid gap-4 xl:grid-cols-[1fr_1.4fr]">
				<Card className="border-border/70">
					<div className="mb-5 flex items-center gap-2.5">
						<UserPlus size={15} className="text-cyan-400" />
						<div>
							<h3 className="text-sm font-semibold">
								Ajouter un utilisateur
							</h3>
							<p className="mt-0.5 text-[11px] text-muted-foreground">
								Créer un nouveau compte organisation
							</p>
						</div>
					</div>
					<form onSubmit={submit} className="grid gap-4">
						<Input
							label="Nom"
							value={form.nom}
							onChange={(event) =>
								setForm({ ...form, nom: event.target.value })
							}
							required
						/>
						<Input
							label="Email"
							type="email"
							value={form.email}
							onChange={(event) =>
								setForm({ ...form, email: event.target.value })
							}
							required
						/>
						<Input
							label="Mot de passe"
							type="password"
							minLength={8}
							value={form.mot_de_passe}
							onChange={(event) =>
								setForm({ ...form, mot_de_passe: event.target.value })
							}
							required
						/>
						<div className="space-y-2">
							<label className="block text-sm font-medium">Rôle</label>
							<select
								className="h-10 w-full rounded-lg border border-input bg-background px-3 text-sm outline-none focus:border-cyan-400"
								value={form.role}
								onChange={(event) =>
									setForm({ ...form, role: event.target.value })
								}
							>
								<option value="lecteur">Lecteur</option>
								<option value="analyste">Analyste</option>
								<option value="admin">Administrateur</option>
							</select>
						</div>
						{error && <p className="text-sm text-rose-400">{error}</p>}
						<Button
							type="submit"
							className="bg-cyan-400 text-slate-950 hover:opacity-90"
						>
							Ajouter l'utilisateur
						</Button>
					</form>
				</Card>

				<Card
					padding={false}
					className="overflow-hidden border-border/70"
				>
					<div className="border-b border-border px-5 py-4">
						<h3 className="text-sm font-semibold">
							Membres de l'organisation
						</h3>
						<p className="mt-1 text-[11px] text-muted-foreground">
							{users.length} utilisateur(s)
						</p>
					</div>
					<div className="overflow-x-auto">
						<table className="w-full min-w-[560px] text-left text-sm">
							<thead>
								<tr className="border-b border-border bg-muted/20 text-[10px] uppercase tracking-wider text-muted-foreground">
									<th className="px-5 py-3.5 font-medium">Nom</th>
									<th className="px-5 py-3.5 font-medium">Email</th>
									<th className="px-5 py-3.5 font-medium">Rôle</th>
								</tr>
							</thead>
							<tbody>
								{loading ? (
									<tr>
										<td
											className="px-5 py-8 text-muted-foreground"
											colSpan={3}
										>
											Chargement...
										</td>
									</tr>
								) : (
									users.map((user) => (
										<tr
											key={user.id}
											className="border-b border-border/60 last:border-0 transition hover:bg-cyan-400/[0.025]"
										>
											<td className="px-5 py-4 font-semibold">
												{user.nom}
											</td>
											<td className="px-5 py-4 text-xs text-muted-foreground">
												{user.email}
											</td>
											<td className="px-5 py-4">
												<span className="rounded-full border border-violet-400/20 bg-violet-400/5 px-2.5 py-1 text-[11px] font-medium capitalize text-violet-400">
													{user.role}
												</span>
											</td>
										</tr>
									))
								)}
							</tbody>
						</table>
					</div>
				</Card>
			</div>
		</div>
	);
}
