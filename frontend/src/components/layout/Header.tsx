
import { useState } from "react";
import {
  LogOut,
  Menu,
  Moon,
  Sun,
  ShieldCheck,
} from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useTheme } from "../../hooks/useTheme";
import { useAuth } from "../../hooks/useAuth";

interface HeaderProps {
  onMenuClick: () => void;
  title: string;
}

const roleLabels: Record<string, string> = {
  admin: "Administrateur",
  analyste: "Analyste",
  lecteur: "Lecteur",
};

export default function Header({ onMenuClick, title }: HeaderProps) {
  const { theme, toggleTheme } = useTheme();
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const [isLoggingOut, setIsLoggingOut] = useState(false);

  const handleLogout = async () => {
    setIsLoggingOut(true);

    try {
      await logout();
      navigate("/login", { replace: true });
    } catch {
      // On conserve la session si la déconnexion serveur échoue.
    } finally {
      setIsLoggingOut(false);
    }
  };

  const initials =
    user?.nom
      ?.trim()
      .split(/\s+/)
      .map((part) => part[0])
      .join("")
      .slice(0, 2)
      .toUpperCase() || "U";

  const role = user?.role
    ? roleLabels[user.role] || user.role
    : "Utilisateur";

  return (
    <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-border bg-card/90 px-4 backdrop-blur-xl sm:px-6">

      {/* Left section */}
      <div className="flex min-w-0 items-center gap-3">
        <button
          onClick={onMenuClick}
          aria-label="Ouvrir le menu"
          className="rounded-lg p-2 text-muted-foreground transition-all hover:bg-muted hover:text-cyan-500 lg:hidden"
        >
          <Menu size={18} strokeWidth={1.8} />
        </button>

        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <span className="hidden h-5 w-0.5 rounded-full bg-cyan-400 sm:block" />

            <h1 className="truncate text-sm font-semibold tracking-wide text-foreground sm:text-base">
              {title}
            </h1>
          </div>

          <p className="hidden text-[10px] tracking-wider text-muted-foreground sm:block">
            RISKWATCH / FINANCIAL INTELLIGENCE
          </p>
        </div>
      </div>

      {/* Right section */}
      <div className="flex items-center gap-2 sm:gap-4">

        {/* Theme toggle */}
        <button
          onClick={toggleTheme}
          aria-label="Changer de thème"
          title={
            theme === "light"
              ? "Passer en mode sombre"
              : "Passer en mode clair"
          }
          className="group rounded-lg border border-transparent p-2 text-muted-foreground transition-all hover:border-cyan-500/20 hover:bg-cyan-500/5 hover:text-cyan-500"
        >
          {theme === "light" ? (
            <Moon size={17} strokeWidth={1.8} />
          ) : (
            <Sun size={17} strokeWidth={1.8} />
          )}
        </button>

        <div className="hidden h-7 w-px bg-border sm:block" />

        {/* User profile */}
        <div className="flex items-center gap-2.5">
          <div className="relative">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-cyan-500/25 bg-gradient-to-br from-cyan-500/15 to-violet-500/15 text-xs font-bold text-cyan-600 shadow-[0_0_14px_rgba(0,229,255,0.08)] dark:text-cyan-300">
              {initials}
            </div>

            <span className="absolute -bottom-0.5 -right-0.5 h-2.5 w-2.5 rounded-full border-2 border-card bg-lime-400" />
          </div>

          <div className="hidden min-w-0 sm:block">
            <p className="max-w-36 truncate text-xs font-semibold text-foreground">
              {user?.nom || "Utilisateur"}
            </p>

            <div className="mt-0.5 flex items-center gap-1">
              <ShieldCheck
                size={11}
                className="text-violet-500"
              />
              <p className="text-[10px] text-muted-foreground">
                {role}
              </p>
            </div>
          </div>
        </div>

        <div className="hidden h-7 w-px bg-border sm:block" />

        {/* Logout */}
        <button
          onClick={handleLogout}
          disabled={isLoggingOut}
          aria-label="Se déconnecter"
          title={isLoggingOut ? "Déconnexion..." : "Se déconnecter"}
          className="rounded-lg border border-transparent p-2 text-muted-foreground transition-all hover:border-rose-500/20 hover:bg-rose-500/5 hover:text-rose-500 disabled:cursor-not-allowed disabled:opacity-50"
        >
          <LogOut
            size={17}
            strokeWidth={1.8}
            className={isLoggingOut ? "animate-pulse" : ""}
          />
        </button>
      </div>
    </header>
  );
}
