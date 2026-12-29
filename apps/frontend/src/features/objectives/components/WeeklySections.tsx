import {
  Target,
  CheckCircle2,
  LockKeyhole,
  ChevronLeft,
  ChevronRight,
  ClipboardList,
  Plus,
  AlertCircle,
  History,
  Phone,
  Users,
  Building2,
  Home,
  MessageSquare,
  CalendarCheck,
  Wallet,
  Handshake,
} from "lucide-react";

import type {
  Objective,
  ObjectiveCategory,
  WeeklyPlan,
} from "../types/objectives.types";

import {
  formatCurrency,
  formatNumber,
  formatWeekRange,
  getProgressPercentage,
  getWeekLabel,
} from "../utils/objectives.utils";

import {
  ProgressBar,
} from "./ObjectiveComponents";

// =====================================================
// ICONES DES OBJECTIFS
// =====================================================

const CATEGORY_ICONS = {
  appels: Phone,
  prospects: Users,
  bailleurs: Home,
  agences: Building2,
  annonces: ClipboardList,
  relances: MessageSquare,
  rendezvous: CalendarCheck,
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

// =====================================================
// NAVIGATION HEBDOMADAIRE
// =====================================================

interface WeeklyNavigationProps {
  offset: number;
  startDate: string;
  endDate: string;
  isLocked: boolean;
  hasPlan: boolean;
  onPrevious: () => void;
  onNext: () => void;
  onToday: () => void;
}

export function WeeklyNavigation({
  offset,
  startDate,
  endDate,
  isLocked,
  hasPlan,
  onPrevious,
  onNext,
  onToday,
}: WeeklyNavigationProps) {
  const navButton =
    "flex size-10 items-center justify-center rounded-xl border border-border bg-surface text-text-secondary transition hover:bg-background focus-visible:outline-2 focus-visible:outline-primary";

  return (
    <section className="flex flex-col gap-4 rounded-2xl border border-border bg-surface p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5">
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={onPrevious}
          aria-label="Semaine précédente"
          className={navButton}
        >
          <ChevronLeft size={19} />
        </button>

        <div className="min-w-0 sm:min-w-56">
          <h2 className="text-lg font-bold leading-tight text-text-title">
            {getWeekLabel(offset)}
          </h2>
          <p className="mt-0.5 text-sm text-text-secondary">
            {formatWeekRange(startDate, endDate)}
          </p>
        </div>

        <button
          type="button"
          onClick={onNext}
          aria-label="Semaine suivante"
          className={navButton}
        >
          <ChevronRight size={19} />
        </button>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        {isLocked ? (
          <span className="inline-flex items-center gap-1.5 rounded-full bg-background px-3 py-1.5 text-xs font-semibold text-text-secondary">
            <LockKeyhole size={13} />
            Verrouillée
          </span>
        ) : hasPlan ? (
          <span className="inline-flex items-center gap-1.5 rounded-full bg-success/10 px-3 py-1.5 text-xs font-semibold text-success">
            <CheckCircle2 size={13} />
            Planifiée, modifiable
          </span>
        ) : (
          <span className="inline-flex items-center gap-1.5 rounded-full bg-warning/10 px-3 py-1.5 text-xs font-semibold text-warning">
            <AlertCircle size={13} />
            Aucune planification
          </span>
        )}

        <button
          type="button"
          onClick={onToday}
          className="rounded-xl border border-border px-3.5 py-2.5 text-xs font-semibold text-text-title transition hover:bg-background focus-visible:outline-2 focus-visible:outline-primary"
        >
          Aujourd'hui
        </button>
      </div>
    </section>
  );
}

// =====================================================
// RÉSUMÉ HEBDOMADAIRE
// =====================================================

interface WeeklySummaryProps {
  totalObjectives: number;
  completedObjectives: number;
  completionRate: number;
  totalTransactions: number;
  targetTransactions: number;
  totalCommissions: number;
  targetCommissions: number;
}

export function WeeklySummary({
  totalObjectives,
  completedObjectives,
  completionRate,
  totalTransactions,
  targetTransactions,
  totalCommissions,
  targetCommissions,
}: WeeklySummaryProps) {
  const rate = Math.min(100, Math.max(0, completionRate));

  const metrics = [
    {
      icon: CheckCircle2,
      title: "Objectifs atteints",
      value: `${completedObjectives}/${totalObjectives}`,
      description: `${formatNumber(totalObjectives)} objectif(s) définis`,
      percentage: getProgressPercentage(
        completedObjectives,
        totalObjectives,
      ),
    },
    {
      icon: Handshake,
      title: "Transactions réalisées",
      value: formatNumber(totalTransactions),
      description: `Objectif : ${formatNumber(targetTransactions)}`,
      percentage: getProgressPercentage(
        totalTransactions,
        targetTransactions,
      ),
    },
    {
      icon: Wallet,
      title: "Commissions obtenues",
      value: formatCurrency(totalCommissions),
      description: `Objectif : ${formatCurrency(targetCommissions)}`,
      percentage: getProgressPercentage(
        totalCommissions,
        targetCommissions,
      ),
    },
  ];

  return (
    <section
      aria-label="Résumé de la semaine"
      className="grid grid-cols-1 gap-4 lg:grid-cols-[280px_minmax(0,1fr)]"
    >
      {/* Taux de réalisation (élément principal) */}
      <article className="flex flex-col justify-between rounded-2xl bg-primary p-5 text-primary-foreground">
        <div>
          <p className="text-sm font-medium opacity-80">
            Taux de réalisation
          </p>
          <p className="mt-2 text-5xl font-bold tabular-nums tracking-tight">
            {completionRate}%
          </p>
        </div>

        <div className="mt-6">
          <div
            className="h-2 w-full overflow-hidden rounded-full bg-white/25"
            role="progressbar"
            aria-valuenow={rate}
            aria-valuemin={0}
            aria-valuemax={100}
          >
            <div
              className="h-full rounded-full bg-white transition-all duration-500"
              style={{ width: `${rate}%` }}
            />
          </div>
          <p className="mt-2 text-xs opacity-80">
            Moyenne des progressions
          </p>
        </div>
      </article>

      {/* Détails */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        {metrics.map((item) => {
          const Icon = item.icon;

          return (
            <article
              key={item.title}
              className="flex min-w-0 flex-col justify-between rounded-2xl border border-border bg-surface p-4"
            >
              <div className="flex items-center gap-2 text-text-secondary">
                <Icon size={16} />
                <span className="text-xs font-medium">
                  {item.title}
                </span>
              </div>

              <div className="mt-4">
                <p className="break-words text-xl font-bold tabular-nums text-text-title">
                  {item.value}
                </p>
                <p className="mt-1 text-xs text-text-tertiary">
                  {item.description}
                </p>
              </div>

              <div className="mt-4">
                <ProgressBar
                  value={item.percentage}
                  color={
                    item.percentage >= 100 ? "bg-success" : "bg-primary"
                  }
                />
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}

// =====================================================
// OBJECTIF VIDE
// =====================================================

export function EmptyWeeklyObjectives({
  isLocked,
  onCreate,
}: {
  isLocked: boolean;
  onCreate: () => void;
}) {
  return (
    <div className="rounded-2xl border border-dashed border-border bg-surface px-5 py-12 text-center">
      <div className="mx-auto flex size-14 items-center justify-center rounded-2xl bg-primary/10 text-primary">
        <ClipboardList size={25} />
      </div>

      <h4 className="mt-4 font-bold text-text-title">
        Cette semaine n'est pas encore planifiée
      </h4>

      <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-text-secondary">
        Définis les objectifs commerciaux et financiers à atteindre
        pendant cette semaine.
      </p>

      {!isLocked ? (
        <button
          type="button"
          onClick={onCreate}
          className="mt-5 inline-flex items-center gap-2 rounded-xl bg-primary px-5 py-3 text-sm font-semibold text-primary-foreground transition hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
        >
          <Plus size={17} />
          Créer les objectifs
        </button>
      ) : (
        <p className="mx-auto mt-4 max-w-sm text-xs leading-5 text-text-tertiary">
          Cette semaine est déjà commencée ou terminée.
          La planification rétroactive n'est pas autorisée.
        </p>
      )}
    </div>
  );
}

// =====================================================
// CARTES DES OBJECTIFS
// =====================================================

export function WeeklyObjectives({
  objectives,
}: {
  objectives: Objective[];
}) {
  return (
    <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
      {objectives.map((objective) => {
        const Icon = CATEGORY_ICONS[objective.category];
        const style = CATEGORY_STYLES[objective.category];

        const percentage = getProgressPercentage(
          objective.progress,
          objective.target,
        );

        const achieved =
          objective.target > 0 &&
          objective.progress >= objective.target;

        const isFinancial =
          objective.category === "commissions";

        const format = (value: number) =>
          isFinancial ? formatCurrency(value) : formatNumber(value);

        const remaining = Math.max(
          0,
          objective.target - objective.progress,
        );

        return (
          <article
            key={objective.id}
            className={`flex flex-col rounded-2xl border bg-surface p-4 ${
              achieved ? "border-success/40" : "border-border"
            }`}
          >
            <div className="flex items-start gap-3">
              <div
                className={`flex size-10 shrink-0 items-center justify-center rounded-xl ${style.background} ${style.color}`}
              >
                <Icon size={19} />
              </div>

              <div className="min-w-0 flex-1">
                <div className="flex items-start justify-between gap-2">
                  <h4 className="text-sm font-bold leading-5 text-text-title">
                    {objective.title}
                  </h4>

                  {achieved && (
                    <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-success/10 px-2 py-0.5 text-[11px] font-semibold text-success">
                      <CheckCircle2 size={12} />
                      Atteint
                    </span>
                  )}
                </div>

                <p className="mt-0.5 line-clamp-2 text-xs leading-5 text-text-tertiary">
                  {objective.description}
                </p>
              </div>
            </div>

            <div className="mt-5 flex items-end justify-between gap-3">
              <p className="min-w-0 break-words text-2xl font-bold tabular-nums text-text-title">
                {format(objective.progress)}
                <span className="ml-1 text-sm font-medium text-text-tertiary">
                  / {format(objective.target)}
                </span>
              </p>

              <p
                className={`shrink-0 text-sm font-bold tabular-nums ${
                  achieved ? "text-success" : "text-primary"
                }`}
              >
                {percentage}%
              </p>
            </div>

            <div className="mt-3">
              <ProgressBar
                value={percentage}
                color={achieved ? "bg-success" : "bg-primary"}
              />
            </div>

            <div className="mt-2 flex justify-between gap-2 text-[11px] text-text-tertiary">
              <span>{objective.unit}</span>
              <span>
                {format(remaining)}{" "}
                {isFinancial ? "restants" : `${objective.unit} restants`}
              </span>
            </div>
          </article>
        );
      })}
    </div>
  );
}

// =====================================================
// HISTORIQUE
// =====================================================

interface HistoryWeek {
  offset: number;
  startDate: string;
  endDate: string;
  plan?: WeeklyPlan;
}

interface PlanningHistoryProps {
  weeks: HistoryWeek[];
  selectedOffset: number;
  onSelect: (offset: number) => void;
}

export function PlanningHistory({
  weeks,
  selectedOffset,
  onSelect,
}: PlanningHistoryProps) {
  const plannedCount = weeks.filter(
    (week) => week.plan,
  ).length;

  return (
    <section className="space-y-3 xl:sticky xl:top-4">
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <History size={17} className="text-primary" />
          <h3 className="font-bold text-text-title">Historique</h3>
        </div>

        <span className="rounded-full bg-background px-3 py-1 text-xs font-semibold text-text-secondary">
          {plannedCount} planifiée(s)
        </span>
      </div>

      <div className="max-h-[34rem] overflow-y-auto rounded-2xl border border-border bg-surface">
        {weeks.map((week) => {
          const isCurrent = week.offset === 0;
          const isLocked = week.offset <= 0;
          const isSelected = week.offset === selectedOffset;
          const hasPlan = Boolean(week.plan);

          const objectives = week.plan?.objectives ?? [];

          const completed = objectives.filter(
            (objective) =>
              objective.target > 0 &&
              objective.progress >= objective.target,
          ).length;

          return (
            <button
              key={week.offset}
              type="button"
              onClick={() => onSelect(week.offset)}
              aria-current={isSelected ? "date" : undefined}
              className={`flex w-full items-center gap-3 border-b border-l-4 border-b-border p-3.5 text-left transition last:border-b-0 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-primary ${
                isSelected
                  ? "border-l-primary bg-primary/[0.06]"
                  : "border-l-transparent hover:bg-background"
              }`}
            >
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="text-sm font-semibold text-text-title">
                    {getWeekLabel(week.offset)}
                  </p>

                  {isCurrent && (
                    <span className="rounded-full bg-primary/10 px-2 py-0.5 text-[10px] font-bold text-primary">
                      Actuelle
                    </span>
                  )}
                </div>

                <p className="mt-0.5 text-xs text-text-tertiary">
                  {formatWeekRange(week.startDate, week.endDate)}
                </p>

                <p className="mt-1.5 flex items-center gap-1.5 text-xs">
                  {hasPlan ? (
                    <>
                      <span
                        className="size-1.5 rounded-full bg-success"
                        aria-hidden="true"
                      />
                      <span className="font-medium text-text-secondary">
                        {completed}/{objectives.length} atteint(s)
                      </span>
                    </>
                  ) : (
                    <>
                      <span
                        className={`size-1.5 rounded-full ${
                          isLocked ? "bg-text-tertiary" : "bg-warning"
                        }`}
                        aria-hidden="true"
                      />
                      <span
                        className={
                          isLocked ? "text-text-tertiary" : "font-medium text-warning"
                        }
                      >
                        {isLocked ? "Non planifiée" : "À planifier"}
                      </span>
                    </>
                  )}
                </p>
              </div>

              {isLocked ? (
                <LockKeyhole
                  size={15}
                  className="shrink-0 text-text-tertiary"
                />
              ) : (
                <ChevronRight
                  size={16}
                  className="shrink-0 text-text-tertiary"
                />
              )}
            </button>
          );
        })}
      </div>
    </section>
  );
}