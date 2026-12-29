import { useEffect } from "react";

import {
  Target,
  Phone,
  Users,
  Building2,
  Home,
  CalendarDays,
  CheckCircle2,
  MessageSquare,
  ClipboardList,
  X,
  Save,
  Wallet,
  Handshake,
} from "lucide-react";

import type {
  Objective,
  ObjectiveCategory,
  ModalMode,
  WeeklyPlan,
} from "../types/objectives.types";

import { useWeeklyPlanning } from "../hooks/useWeeklyPlanning";

import { useObjectivesStore } from "../../../store/objectives.store";

import { formatWeekRange } from "../utils/objectives.utils";

const CATEGORY_ICONS = {
  appels: Phone,
  prospects: Users,
  bailleurs: Home,
  agences: Building2,
  annonces: ClipboardList,
  relances: MessageSquare,
  rendezvous: CalendarDays,
  qualification: CheckCircle2,
  transactions: Handshake,
  commissions: Wallet,
} satisfies Record<ObjectiveCategory, typeof Target>;

const CATEGORY_STYLES: Record<
  ObjectiveCategory,
  { color: string; background: string }
> = {
  appels: { color: "text-blue-600", background: "bg-blue-500/10" },
  prospects: { color: "text-violet-600", background: "bg-violet-500/10" },
  bailleurs: { color: "text-emerald-600", background: "bg-emerald-500/10" },
  agences: { color: "text-orange-600", background: "bg-orange-500/10" },
  annonces: { color: "text-cyan-600", background: "bg-cyan-500/10" },
  relances: { color: "text-pink-600", background: "bg-pink-500/10" },
  rendezvous: { color: "text-amber-600", background: "bg-amber-500/10" },
  qualification: { color: "text-indigo-600", background: "bg-indigo-500/10" },
  transactions: { color: "text-emerald-600", background: "bg-emerald-500/10" },
  commissions: { color: "text-violet-600", background: "bg-violet-500/10" },
};

interface PlanModalProps {
  mode: Exclude<ModalMode, null>;
  week: WeeklyPlan;
  initialObjectives: Objective[];
  onClose: () => void;
  onSave: (objectives: Objective[]) => Promise<boolean>;
}

export function PlanModal({
  mode,
  week,
  initialObjectives,
  onClose,
  onSave,
}: PlanModalProps) {
  const {
    saving, error, objectives,
    updateTarget,
    toggleObjective,
    save,
  } = useWeeklyPlanning(initialObjectives, onSave);

  const setModalMode = useObjectivesStore(
    (state) => state.setModalMode,
  );

  const enabledCount = objectives.filter(
    (item) => item.target > 0,
  ).length;

  // Fermer avec la touche Échap
  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") onClose();
    }

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [onClose]);

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void save();
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/45 p-0 backdrop-blur-sm sm:items-center sm:p-5"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="planning-title"
        className="flex max-h-[94vh] w-full max-w-2xl flex-col overflow-hidden rounded-t-3xl border border-border bg-surface shadow-2xl sm:rounded-2xl"
      >
        <header className="flex items-start justify-between gap-4 border-b border-border p-5 sm:p-6">
          <div className="min-w-0">
            <p className="text-xs font-semibold text-primary">
              {mode === "create"
                ? "Nouvelle planification"
                : "Modification de la planification"}
            </p>

            <h2
              id="planning-title"
              className="mt-1 text-xl font-bold text-text-title"
            >
              {mode === "create"
                ? "Définir les objectifs"
                : "Modifier les objectifs"}
            </h2>

            <p className="mt-1 text-sm text-text-secondary">
              {formatWeekRange(week.startDate, week.endDate)}
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Fermer la fenêtre"
            className="flex size-9 shrink-0 items-center justify-center rounded-lg text-text-secondary transition hover:bg-background focus-visible:outline-2 focus-visible:outline-primary"
          >
            <X size={18} />
          </button>
        </header>

        <form
          onSubmit={handleSubmit}
          className="flex min-h-0 flex-1 flex-col"
        >
          <div className="space-y-2.5 overflow-y-auto p-4 sm:p-6">
            {error && (
              <p
                role="alert"
                className="rounded-xl bg-red-500/10 px-4 py-3 text-sm font-medium text-red-600"
              >
                {error}
              </p>
            )}

            <p className="pb-1 text-sm leading-6 text-text-secondary">
              Active les indicateurs que tu souhaites suivre et
              définis une cible pour chacun.
            </p>

            {objectives.map((objective) => {
              const Icon = CATEGORY_ICONS[objective.category];
              const style = CATEGORY_STYLES[objective.category];

              const enabled = objective.target > 0;

              return (
                <article
                  key={objective.id}
                  className={`rounded-xl border p-3.5 transition sm:p-4 ${
                    enabled
                      ? "border-primary/40 bg-primary/[0.04]"
                      : "border-border bg-surface"
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <div
                      className={`flex size-10 shrink-0 items-center justify-center rounded-xl ${style.background} ${style.color} ${
                        enabled ? "" : "opacity-60"
                      }`}
                    >
                      <Icon size={19} />
                    </div>

                    <div className="min-w-0 flex-1">
                      <h3
                        className={`text-sm font-semibold ${
                          enabled ? "text-text-title" : "text-text-secondary"
                        }`}
                      >
                        {objective.title}
                      </h3>

                      <p className="mt-0.5 line-clamp-2 text-xs leading-5 text-text-tertiary">
                        {objective.description}
                      </p>
                    </div>

                    {/* Interrupteur */}
                    <button
                      type="button"
                      role="switch"
                      aria-checked={enabled}
                      aria-label={`${enabled ? "Désactiver" : "Activer"} ${objective.title}`}
                      onClick={() => toggleObjective(objective.id)}
                      className={`relative h-6 w-11 shrink-0 rounded-full transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary ${
                        enabled ? "bg-primary" : "bg-border"
                      }`}
                    >
                      <span
                        className={`absolute left-0.5 top-0.5 size-5 rounded-full bg-white shadow transition-transform ${
                          enabled ? "translate-x-5" : "translate-x-0"
                        }`}
                      />
                    </button>
                  </div>

                  {enabled && (
                    <div className="mt-3 flex flex-wrap items-center gap-3 border-t border-border/70 pt-3 sm:pl-[52px]">
                      <label
                        htmlFor={`target-${objective.id}`}
                        className="text-xs font-medium text-text-secondary"
                      >
                        Objectif
                      </label>

                      <input
                        id={`target-${objective.id}`}
                        type="number"
                        min="1"
                        step="1"
                        required
                        value={objective.target}
                        onChange={(event) =>
                          updateTarget(
                            objective.id,
                            event.target.value,
                          )
                        }
                        className="w-28 rounded-lg border border-border bg-background px-3 py-2 text-sm font-semibold tabular-nums text-text-title outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/15"
                      />

                      <span className="text-xs text-text-tertiary">
                        {objective.unit}
                      </span>
                    </div>
                  )}
                </article>
              );
            })}
          </div>

          <footer className="flex flex-col gap-3 border-t border-border bg-surface p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5">
            <p className="text-center text-xs font-medium text-text-secondary sm:text-left">
              {enabledCount} indicateur(s) activé(s)
            </p>

            <div className="flex flex-col-reverse gap-2 sm:flex-row">
              <button
                type="button"
                onClick={() => {
                  setModalMode(null);
                  onClose();
                }}
                className="rounded-xl border border-border px-4 py-2.5 text-sm font-semibold text-text-secondary transition hover:bg-background focus-visible:outline-2 focus-visible:outline-primary"
              >
                Annuler
              </button>

              <button
                type="submit"
                disabled={saving || enabledCount === 0}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground transition hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:cursor-not-allowed disabled:opacity-50"
              >
                <Save size={16} />

                {saving
                  ? "Enregistrement…"
                  : mode === "create"
                    ? "Créer la planification"
                    : "Enregistrer les modifications"}
              </button>
            </div>
          </footer>
        </form>
      </section>
    </div>
  );
}