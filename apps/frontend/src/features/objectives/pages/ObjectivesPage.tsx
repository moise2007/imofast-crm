import { Link } from "react-router-dom";
import {
  Target,
  TrendingUp,
  CheckCircle2,
  CalendarDays,
  CalendarPlus,
  LockKeyhole,
} from "lucide-react";

import { useObjectives } from "../hooks/useObjectives";

import { useObjectivesStatistics } from "../hooks/useObjectivesStatistics";

import {
  StatCard,
  MonthlyProgressChart,
} from "../components/ObjectiveComponents";

import {
  WeeklyNavigation,
  WeeklySummary,
  WeeklyObjectives,
  EmptyWeeklyObjectives,
  PlanningHistory,
} from "../components/WeeklySections";

import { PlanModal } from "../components/PlanModal";

export default function ObjectivesPage() {
  const {
    loading,
    error,
    selectedOffset,
    selectedWeek,
    selectedWeekDates,
    objectives,
    summary,
    history,
    isLocked,
    modalMode,
    initialModalObjectives,
    goToPreviousWeek,
    goToNextWeek,
    goToCurrentWeek,
    openPlanningModal,
    closePlanningModal,
    submitPlan,
    createNewPlanning,
    selectWeek,
  } = useObjectives();

  const {
    monthlyProgress,
    monthlyAverage,
    currentMonthProgress,
    bestMonth,
    plannedCount,
    unplannedCount,
  } = useObjectivesStatistics();

  return (
    <main className="mx-auto w-full max-w-6xl space-y-10 pb-12">
      {loading && (
        <p
          role="status"
          className="rounded-xl bg-primary/5 px-4 py-3 text-sm text-text-secondary"
        >
          Chargement des planifications…
        </p>
      )}
      {error && (
        <p
          role="alert"
          className="rounded-xl bg-red-500/10 px-4 py-3 text-sm font-medium text-red-600"
        >
          {error}
        </p>
      )}

      {/* ==================================================
          EN-TÊTE + ACTION PRINCIPALE
      ================================================== */}

      <header className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-text-title sm:text-3xl">
            Objectifs
          </h1>
          <p className="mt-1 max-w-xl text-sm leading-6 text-text-secondary">
            Organise les priorités commerciales et suis les résultats chaque
            semaine.
          </p>
        </div>

        <button
          type="button"
          onClick={openPlanningModal}
          disabled={isLocked}
          className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-primary px-5 py-3 text-sm font-semibold text-primary-foreground shadow-sm transition hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:cursor-not-allowed disabled:opacity-50"
        >
          <CalendarPlus size={17} />
          {selectedWeek
            ? "Modifier la planification"
            : "Créer une planification"}
        </button>
      </header>
      {selectedWeek && (
        <Link
          to={`/calendar?week=${selectedWeek.startDate}`}
          className="inline-flex items-center gap-2 rounded-xl border border-primary/30 bg-primary/5 px-4 py-2.5 text-sm font-semibold text-primary"
        >
          Proposer les appels et rendez-vous de cette semaine
        </Link>
      )}

      {/* ==================================================
          SEMAINE SÉLECTIONNÉE
      ================================================== */}

      <section className="space-y-6">
        <WeeklyNavigation
          offset={selectedOffset}
          startDate={selectedWeekDates.startDate}
          endDate={selectedWeekDates.endDate}
          isLocked={isLocked}
          hasPlan={Boolean(selectedWeek)}
          onPrevious={goToPreviousWeek}
          onNext={goToNextWeek}
          onToday={goToCurrentWeek}
        />

        <WeeklySummary
          totalObjectives={summary.totalObjectives}
          completedObjectives={summary.completedObjectives}
          completionRate={summary.completionRate}
          totalTransactions={summary.totalTransactions}
          targetTransactions={summary.targetTransactions}
          totalCommissions={summary.totalCommissions}
          targetCommissions={summary.targetCommissions}
        />

        <div className="grid grid-cols-1 items-start gap-6 xl:grid-cols-[minmax(0,1fr)_340px]">
          {/* OBJECTIFS */}
          <section className="space-y-4">
            <div className="flex items-center justify-between gap-3">
              <div>
                <h2 className="text-lg font-bold text-text-title">
                  Objectifs de la semaine
                </h2>
                <p className="mt-0.5 text-xs text-text-secondary">
                  Suivi détaillé des résultats attendus.
                </p>
              </div>

              {selectedWeek && (
                <span className="rounded-full bg-primary/10 px-3 py-1.5 text-xs font-semibold text-primary">
                  {objectives.length} objectif(s)
                </span>
              )}
            </div>

            {selectedWeek ? (
              <WeeklyObjectives objectives={objectives} />
            ) : (
              <EmptyWeeklyObjectives
                isLocked={isLocked}
                onCreate={createNewPlanning}
              />
            )}

            <p className="flex items-start gap-2 rounded-xl bg-warning/10 px-4 py-3 text-xs leading-5 text-text-secondary">
              <LockKeyhole size={15} className="mt-0.5 shrink-0 text-warning" />
              <span>
                Une planification se crée ou se modifie uniquement avant le
                début de sa semaine. Dès le lundi, les objectifs sont
                verrouillés pour préserver l'historique des engagements.
              </span>
            </p>
          </section>

          {/* HISTORIQUE */}
          <PlanningHistory
            weeks={history}
            selectedOffset={selectedOffset}
            onSelect={selectWeek}
          />
        </div>
      </section>

      <div className="border-t border-border" />

      {/* ==================================================
          STATISTIQUES
      ================================================== */}

      <section className="space-y-5">
        <div>
          <h2 className="text-lg font-bold text-text-title">Statistiques</h2>
          <p className="mt-0.5 text-xs text-text-secondary">
            Évolution des performances commerciales, des transactions et des
            commissions générées par ImoFast.
          </p>
        </div>

        <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
          <StatCard
            title="Progression moyenne"
            value={`${monthlyAverage}%`}
            description="Moyenne des 12 derniers mois"
            icon={TrendingUp}
          />

          <StatCard
            title="Mois actuel"
            value={`${currentMonthProgress}%`}
            description="Progression du mois en cours"
            icon={Target}
          />

          <StatCard
            title="Meilleure progression"
            value={`${bestMonth?.completionRate ?? 0}%`}
            description={
              bestMonth
                ? `${bestMonth.month} ${bestMonth.year}`
                : "Aucune donnée disponible"
            }
            icon={CheckCircle2}
          />

          <StatCard
            title="Semaines planifiées"
            value={`${plannedCount}/10`}
            description={`${unplannedCount} semaine(s) sans planification`}
            icon={CalendarDays}
          />
        </div>

        <MonthlyProgressChart data={monthlyProgress} />
      </section>

      {/* ==================================================
          MODALE
      ================================================== */}

      {modalMode && selectedOffset > 0 && (
        <PlanModal
          key={`${selectedOffset}-${modalMode}`}
          mode={modalMode}
          week={{
            id: selectedWeek?.id ?? `week-${selectedOffset}`,
            weekOffset: selectedOffset,
            ...selectedWeekDates,
            objectives,
          }}
          initialObjectives={initialModalObjectives}
          onClose={closePlanningModal}
          onSave={submitPlan}
        />
      )}
    </main>
  );
}
