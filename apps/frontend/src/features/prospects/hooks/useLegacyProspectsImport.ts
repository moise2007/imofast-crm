import { useEffect, useState } from "react";
import { useSession } from "../../../store/auth.store";
import { useSnackBarStore } from "../../../store/snackbarStore";
import prospectService from "../../../services/prospect.service";
export function useLegacyProspectsImport(refresh: () => Promise<void>) {
  const role = useSession((s) => s.user?.role);
  const enabled =
    role === "super_admin" || role === "admin" || role === "manager";
  const [pending, setPending] = useState(0),
    [busy, setBusy] = useState(false),
    [error, setError] = useState("");
  useEffect(() => {
    if (!enabled) return;
    let active = true;
    prospectService
      .getLegacyImportStatus()
      .then((result) => {
        if (active) setPending(result.pending);
      })
      .catch((e) => {
        if (active)
          setError(
            e instanceof Error ? e.message : "Ancienne base indisponible",
          );
      });
    return () => {
      active = false;
    };
  }, [enabled]);
  async function importLegacy() {
    if (
      busy ||
      !window.confirm(
        "Importer les prospects et leur historique ? L’ancienne base sera conservée intacte.",
      )
    )
      return;
    setBusy(true);
    setError("");
    try {
      const result = await prospectService.importLegacy();
      useSnackBarStore
        .getState()
        .add({
          type: "success",
          title: "Import terminé",
          description: result.message,
          duree: 6000,
        });
      setPending((await prospectService.getLegacyImportStatus()).pending);
      await refresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Import impossible");
    } finally {
      setBusy(false);
    }
  }
  return { pending, busy, error, importLegacy };
}
