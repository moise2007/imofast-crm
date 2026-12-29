import { useState } from "react";
import { LogOut, Wifi, WifiOff } from "lucide-react";
import { useInternetStatus } from "../../hooks/useInternetStatus";
import { accessService } from "../../services/auth.service";
import { useSession } from "../../store/auth.store";
import { useSnackBarStore } from "../../store/snackbarStore";

export default function Header() {
  const internet = useInternetStatus();
  const name = useSession((s) => s.user?.name);
  const [busy, setBusy] = useState(false);
  const ConnectionIcon = internet === "offline" ? WifiOff : Wifi;
  async function logout() {
    setBusy(true);
    try {
      await accessService.logout();
    } catch {
      useSnackBarStore
        .getState()
        .add({
          type: "warning",
          title: "Déconnexion locale effectuée",
          description:
            "Impossible de confirmer la déconnexion auprès du serveur.",
          duree: 6000,
        });
    } finally {
      setBusy(false);
    }
  }
  return (
    <header className="flex min-h-16 shrink-0 items-center justify-end gap-4 border-b border-border bg-surface px-6">
      <span className="mr-auto text-sm font-medium text-text-title">
        {name}
      </span>
      <div
        className="flex items-center gap-2 rounded-full bg-background px-3 py-1.5 text-xs font-medium text-text-secondary"
        title="État de la connexion Internet"
      >
        <ConnectionIcon size={15} />
        <span>
          {internet === "online"
            ? "En ligne"
            : internet === "offline"
              ? "Hors ligne"
              : "Vérification…"}
        </span>
      </div>
      <button
        type="button"
        disabled={busy}
        onClick={() => void logout()}
        className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm text-text-secondary hover:bg-background hover:text-text-title disabled:opacity-50"
      >
        <LogOut size={16} />
        {busy ? "Déconnexion…" : "Se déconnecter"}
      </button>
    </header>
  );
}
