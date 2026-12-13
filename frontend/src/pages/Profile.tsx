import { Building2, Mail, ShieldCheck, UserRound } from "lucide-react";

import Card from "../components/ui/Card";
import PageHeader from "../components/ui/PageHeader";
import StatCard from "../components/ui/StatCard";
import { useAuth } from "../hooks/useAuth";

export default function Profile() {
  const { user } = useAuth();

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Account intelligence"
        title="Mon profil"
        description="Informations de votre compte et détails d'organisation."
      />

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          title="Nom"
          value={user?.nom || "—"}
          icon={UserRound}
          color="#00E5FF"
        />
        <StatCard
          title="Email"
          value={user?.email || "—"}
          icon={Mail}
          color="#A855F7"
        />
        <StatCard
          title="Rôle"
          value={user?.role || "—"}
          icon={ShieldCheck}
          color="#A3FF12"
        />
        <StatCard
          title="Organisation"
          value={`#${user?.organisation_id}`}
          icon={Building2}
          color="#FF9F43"
        />
      </div>

      <Card className="border-border/70">
        <div className="mb-5 flex items-center gap-2.5">
          <UserRound size={15} className="text-cyan-400" />
          <div>
            <h3 className="text-sm font-semibold">Informations du compte</h3>
            <p className="mt-0.5 text-[11px] text-muted-foreground">
              Données associées à votre session
            </p>
          </div>
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          {[
            ["Nom", user?.nom],
            ["Email", user?.email],
            ["Rôle", user?.role],
            ["Organisation", `Organisation #${user?.organisation_id}`],
          ].map(([label, value]) => (
            <div
              key={label}
              className="rounded-lg border border-border/70 bg-muted/20 p-4"
            >
              <p className="text-[10px] text-muted-foreground">{label}</p>
              <p className="mt-1 text-sm font-semibold">{value || "—"}</p>
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}
