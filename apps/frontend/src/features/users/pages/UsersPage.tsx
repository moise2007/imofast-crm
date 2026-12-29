import { Navigate } from "react-router-dom";
import { RefreshCw, ShieldCheck, Users } from "lucide-react";
import { useSession } from "../../../store/auth.store";
import { useUsers } from "../hooks/useUsers";

const statusLabels: Record<string, string> = {
  pending: "En attente",
  active: "Actif",
  inactive: "Inactif",
  suspended: "Suspendu",
};
export default function UsersPage() {
  const role = useSession((s) => s.user?.role);
  const authorized = role === "admin" || role === "super_admin";
  const {
    users,
    filter,
    setFilter,
    busy,
    error,
    load,
    approve,
    page,
    setPage,
    totalPages,
  } = useUsers(authorized);
  if (!authorized) return <Navigate to="/dashboard" replace />;
  return (
    <section className="space-y-6 text-text-title">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="flex items-center gap-3 text-2xl font-semibold">
            <Users className="text-primary" />
            Utilisateurs
          </h1>
          <p className="mt-2 text-sm text-text-secondary">
            Validez les comptes ayant confirmé leurs deux codes d’inscription.
          </p>
        </div>
        <button
          type="button"
          disabled={busy}
          onClick={() => void load()}
          className="flex items-center gap-2 rounded-xl border border-border bg-surface px-4 py-2 disabled:opacity-50"
        >
          <RefreshCw size={16} className={busy ? "animate-spin" : ""} />
          Actualiser
        </button>
      </header>
      <label className="flex items-center gap-3 text-sm">
        Statut
        <select
          disabled={busy}
          value={filter}
          onChange={(e) => setFilter(e.target.value)}
          className="rounded-xl border border-border bg-surface px-4 py-2"
        >
          <option value="">Tous</option>
          {Object.entries(statusLabels).map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </select>
      </label>
      {error && (
        <p
          role="alert"
          className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700"
        >
          {error}
        </p>
      )}
      <div className="overflow-x-auto rounded-2xl border border-border bg-surface">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-border bg-background text-text-secondary">
            <tr>
              {["Profil", "Email", "Rôle", "Statut", "Actions"].map((label) => (
                <th key={label} className="px-5 py-4 font-medium">
                  {label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {users.map((user) => (
              <tr
                key={user.id}
                className="border-b border-border last:border-0"
              >
                <td className="px-5 py-4 font-medium">
                  {user.firstName} {user.lastName}
                </td>
                <td className="px-5 py-4">{user.email}</td>
                <td className="px-5 py-4">{user.role}</td>
                <td className="px-5 py-4">
                  {statusLabels[user.status] ?? user.status}
                </td>
                <td className="px-5 py-4">
                  {user.status === "pending" && user.role === "agent" ? (
                    <div className="flex gap-2">
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => void approve(user, "active")}
                        className="flex items-center gap-2 rounded-lg bg-primary px-3 py-2 text-primary-foreground disabled:opacity-50"
                      >
                        <ShieldCheck size={15} />
                        Approuver
                      </button>
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => void approve(user, "suspended")}
                        className="rounded-lg border border-border px-3 py-2 disabled:opacity-50"
                      >
                        Refuser
                      </button>
                    </div>
                  ) : (
                    "—"
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {!users.length && (
          <p role="status" className="p-8 text-center text-text-secondary">
            {busy ? "Chargement des comptes…" : "Aucun compte pour ce statut."}
          </p>
        )}
      </div>
      <nav
        aria-label="Pagination des utilisateurs"
        className="flex items-center justify-end gap-4 text-sm text-text-secondary"
      >
        <button
          type="button"
          disabled={busy || page <= 1}
          onClick={() => setPage((p) => p - 1)}
          className="rounded-lg border border-border px-3 py-2 disabled:opacity-40"
        >
          Précédent
        </button>
        <span>
          Page {page} sur {totalPages}
        </span>
        <button
          type="button"
          disabled={busy || page >= totalPages}
          onClick={() => setPage((p) => p + 1)}
          className="rounded-lg border border-border px-3 py-2 disabled:opacity-40"
        >
          Suivant
        </button>
      </nav>
    </section>
  );
}
