import Card from "../components/ui/Card";
import { useAuth } from "../hooks/useAuth";

export default function Profile() {
  const { user } = useAuth();
  return (
    <div className="space-y-6">
      <div><h2 className="text-2xl font-semibold">Mon profil</h2><p className="mt-1 text-sm text-muted-foreground">Informations de votre compte.</p></div>
      <Card className="max-w-2xl">
        <div className="grid gap-6 sm:grid-cols-2">
          <div><p className="text-xs text-muted-foreground">Nom</p><p className="mt-1 font-medium">{user?.nom}</p></div>
          <div><p className="text-xs text-muted-foreground">Email</p><p className="mt-1 font-medium">{user?.email}</p></div>
          <div><p className="text-xs text-muted-foreground">Rôle</p><p className="mt-1 font-medium capitalize">{user?.role}</p></div>
          <div><p className="text-xs text-muted-foreground">Organisation</p><p className="mt-1 font-medium">#{user?.organisation_id}</p></div>
        </div>
      </Card>
    </div>
  );
}
