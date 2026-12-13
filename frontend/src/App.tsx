
import { Sun, Moon } from "lucide-react";
import { useTheme } from "./hooks/useTheme";
import Button from "./components/ui/Button";
import Card from "./components/ui/Card";
import Input from "./components/ui/Input";

function App() {
  const { theme, toggleTheme } = useTheme();

  return (
    <main className="min-h-screen bg-background p-8 text-foreground transition-colors">
      <div className="mx-auto max-w-4xl space-y-8">

        <header className="flex items-center justify-between border-b border-border pb-6">
          <div>
            <h1 className="text-2xl font-semibold tracking-tight">
              RiskWatch
            </h1>
            <p className="mt-1 text-sm text-muted-foreground">
              Design System
            </p>
          </div>

          <Button variant="outline" onClick={toggleTheme}>
            {theme === "light" ? <Moon size={16} /> : <Sun size={16} />}
            {theme === "light" ? "Dark Mode" : "Light Mode"}
          </Button>
        </header>

        <section className="space-y-2">
          <h2 className="text-xl font-semibold">Components</h2>
          <p className="text-sm text-muted-foreground">
            Interface monochrome de RiskWatch.
          </p>
        </section>

        <div className="grid gap-4 sm:grid-cols-2">
          <Card>
            <p className="text-sm text-muted-foreground">Encours total</p>
            <h3 className="mt-2 text-3xl font-semibold">
              124 500 €
            </h3>
            <p className="mt-2 text-xs text-muted-foreground">
              Total des factures en cours
            </p>
          </Card>

          <Card>
            <p className="text-sm text-muted-foreground">Montant à risque</p>
            <h3 className="mt-2 text-3xl font-semibold">
              21 400 €
            </h3>
            <p className="mt-2 text-xs text-muted-foreground">
              Estimation du risque de retard
            </p>
          </Card>
        </div>

        <Card>
          <h3 className="mb-5 font-semibold">Boutons</h3>
          <div className="flex flex-wrap gap-3">
            <Button>Primary</Button>
            <Button variant="secondary">Secondary</Button>
            <Button variant="outline">Outline</Button>
            <Button variant="ghost">Ghost</Button>
          </div>
        </Card>

        <Card>
          <h3 className="mb-5 font-semibold">Formulaires</h3>
          <div className="max-w-md space-y-4">
            <Input
              label="Nom du client"
              placeholder="Ex : Entreprise Dupont"
            />
            <Input
              label="Adresse email"
              type="email"
              placeholder="contact@entreprise.fr"
            />
            <Button className="w-full">Enregistrer</Button>
          </div>
        </Card>

      </div>
    </main>
  );
}

export default App;
