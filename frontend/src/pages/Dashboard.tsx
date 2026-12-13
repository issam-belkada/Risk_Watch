
import Card from "../components/ui/Card";

const stats = [
  { label: "Encours total", value: "124 500 €" },
  { label: "Montant échu", value: "32 800 €" },
  { label: "Retards confirmés", value: "18" },
  { label: "Montant à risque", value: "21 400 €" },
];

export default function Dashboard() {
  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-semibold tracking-tight">
          Overview
        </h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Voici un aperçu de votre activité financière.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {stats.map((stat) => (
          <Card key={stat.label}>
            <p className="text-sm text-muted-foreground">
              {stat.label}
            </p>
            <p className="mt-3 text-2xl font-semibold tracking-tight">
              {stat.value}
            </p>
          </Card>
        ))}
      </div>

      <Card>
        <h3 className="font-semibold">Bienvenue sur RiskWatch</h3>
        <p className="mt-2 text-sm text-muted-foreground">
          Votre espace de suivi des factures et de prévention
          des retards de paiement.
        </p>
      </Card>
    </div>
  );
}
