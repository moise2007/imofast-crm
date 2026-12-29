import { desktopFlow } from "../../services/desktop-client.service";
import { useEffect, useRef, useState } from "react";
import type { SyncStatus as Status } from "../../electron";
export default function SyncStatus() {
  const [status, setStatus] = useState<Status>();
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const revision = useRef(0);
  useEffect(() => {
    const client = window.desktop?.client;
    if (!client) return;
    let active = true;
    const poll = () => {
      void client
        .syncStatus()
        .then((s) => {
          if (!active) return;
          setStatus(s);
          if (s.revision !== revision.current) {
            revision.current = s.revision;
            window.dispatchEvent(new Event("imofast:synced"));
          }
        })
        .catch(() => {});
    };
    poll();
    const syncTimer = setInterval(() => void desktopFlow.sync(), 30000);
    const timer = setInterval(poll, 3000);
    const reconnect = () => {
      void desktopFlow.sync();
    };
    window.addEventListener("online", reconnect);
    return () => {
      active = false;
      clearInterval(timer);
      clearInterval(syncTimer);
      window.removeEventListener("online", reconnect);
    };
  }, []);
  if (!status) return null;
  async function sync(id?: string) {
    if (busy) return;
    if (
      id &&
      !window.confirm(
        "Réappliquer cette modification locale sur les données actuelles en ligne ? Vérifiez son contenu avant de continuer.",
      )
    )
      return;
    setBusy(true);
    setError("");
    try {
      setStatus(
        await (id ? desktopFlow.retryConflict(id) : desktopFlow.sync()),
      );
    } catch (e) {
      setError(e instanceof Error ? e.message : "Synchronisation impossible");
    } finally {
      setBusy(false);
    }
  }
  async function discard(id: string) {
    if (
      busy ||
      !window.confirm(
        "Conserver la version en ligne et écarter cette modification locale ? Les autres modifications en attente seront conservées.",
      )
    )
      return;
    setBusy(true);
    setError("");
    try {
      setStatus(await desktopFlow.discardConflict(id));
    } catch (e) {
      setError(e instanceof Error ? e.message : "Résolution impossible");
    } finally {
      setBusy(false);
    }
  }
  return (
    <aside
      className="border-b border-border bg-surface px-6 py-2 text-xs text-text-secondary"
      aria-live="polite"
    >
      <div className="flex flex-wrap items-center gap-3">
        <span>
          {status.syncing
            ? "Synchronisation…"
            : status.error
              ? "Connexion au serveur indisponible"
              : "Données locales prêtes"}{" "}
          · {status.pending} modification(s) en attente
        </span>
        {status.error && (
          <span>
            Accès hors ligne : {Math.ceil(status.offlineRemainingMs / 3600000)}{" "}
            h restantes
          </span>
        )}
        <button
          type="button"
          disabled={busy || status.syncing}
          className="font-semibold text-primary disabled:opacity-50"
          onClick={() => void sync()}
        >
          Synchroniser
        </button>
      </div>
      {status.conflicts.map((c) => (
        <div className="mt-2 flex flex-wrap gap-2 text-amber-700" key={c.id}>
          <span>
            Conflit conservé ({c.path}) : {c.message}
          </span>
          {c.body !== undefined && (
            <details className="w-full text-text-secondary">
              <summary className="cursor-pointer">
                Voir ma modification locale
              </summary>
              <pre className="mt-2 max-h-60 overflow-auto whitespace-pre-wrap rounded-lg bg-background p-3 text-xs">
                {JSON.stringify(c.body, null, 2)}
              </pre>
            </details>
          )}
          <button
            type="button"
            disabled={busy}
            className="underline"
            onClick={() => void sync(c.id)}
          >
            Réappliquer ma modification
          </button>
          <button
            type="button"
            disabled={busy}
            className="underline"
            onClick={() => void discard(c.id)}
          >
            Conserver la version en ligne
          </button>
        </div>
      ))}
      {error && (
        <p role="alert" className="mt-2 text-red-600">
          {error}
        </p>
      )}
    </aside>
  );
}
