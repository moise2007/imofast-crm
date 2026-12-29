import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { CalendarClock, RefreshCw, X } from "lucide-react";
import { apiFetch } from "../../../hooks/useFetchStore";
import {
  calendarApi,
  type PlanningPreview,
  type PlanningRules,
} from "../../../services/calendar.service";
import type { WeeklyPlan } from "../../objectives/types/objectives.types";
const initial: PlanningRules = {
  planId: "",
  workStart: "09:00",
  workEnd: "17:00",
  breakStart: "12:00",
  breakEnd: "13:00",
  days: [1, 2, 3, 4, 5],
  callDuration: 15,
  appointmentDuration: 30,
  dailyLimit: 20,
  timeZone: "Africa/Douala",
};
const input =
  "mt-1 w-full rounded-xl border border-border bg-surface px-3 py-2 text-sm text-text-primary";
export default function AutomaticPlanningPanel({
  week,
  onClose,
  onApplied,
}: {
  week?: string;
  onClose: () => void;
  onApplied: (date: string) => void;
}) {
  const [plans, setPlans] = useState<WeeklyPlan[]>([]),
    [rules, setRules] = useState(initial),
    [preview, setPreview] = useState<PlanningPreview>(),
    [busy, setBusy] = useState(false),
    [loading, setLoading] = useState(true),
    [error, setError] = useState(""),
    [message, setMessage] = useState("");
  useEffect(() => {
    let active = true;
    void apiFetch<WeeklyPlan[]>({ path: "weekly-plans" })
      .then((r) => {
        if (!active) return;
        const today = new Date().toLocaleDateString("en-CA", {
          timeZone: "Africa/Douala",
        });
        const rows = r.data
          .filter((p) => p.endDate >= today)
          .sort((a, b) => a.startDate.localeCompare(b.startDate));
        setPlans(rows);
        setRules((s) => ({
          ...s,
          planId: (rows.find((p) => p.startDate === week) ?? rows[0])?.id ?? "",
        }));
      })
      .catch((e) => {
        if (active) setError(e.message);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [week]);
  function change<K extends keyof PlanningRules>(
    key: K,
    value: PlanningRules[K],
  ) {
    setRules((s) => ({ ...s, [key]: value }));
    setPreview(undefined);
    setError("");
    setMessage("");
  }
  async function propose() {
    if (busy) return;
    setBusy(true);
    setError("");
    setMessage("");
    try {
      setPreview(await calendarApi.preview(rules));
    } catch (e) {
      setError(e instanceof Error ? e.message : "Proposition impossible");
    } finally {
      setBusy(false);
    }
  }
  async function apply() {
    if (!preview || busy) return;
    setBusy(true);
    setError("");
    try {
      const result = await calendarApi.apply(rules, preview.items);
      setMessage(
        `${result.data.created} activité(s) ajoutée(s). Les rendez-vous restent à confirmer avec les prospects.`,
      );
      setPreview(undefined);
      onApplied(preview.week.startDate);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Enregistrement impossible");
    } finally {
      setBusy(false);
    }
  }
  return (
    <section
      className="rounded-2xl border border-primary/20 bg-surface p-5 sm:p-6"
      aria-labelledby="automatic-planning-title"
    >
      <header className="mb-5 flex items-start justify-between gap-4">
        <div>
          <h2
            id="automatic-planning-title"
            className="flex items-center gap-2 text-lg font-bold text-text-title"
          >
            <CalendarClock size={20} />
            Planifier ma semaine
          </h2>
          <p className="mt-1 text-sm text-text-secondary">
            Des créneaux proposés selon tes objectifs, les relances dues et les
            disponibilités.
          </p>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Fermer la planification"
          className="rounded-lg p-2 hover:bg-background"
        >
          <X size={18} />
        </button>
      </header>
      {loading ? (
        <p role="status">Chargement des objectifs…</p>
      ) : plans.length === 0 ? (
        <p className="text-sm text-text-secondary">
          Crée d’abord une semaine d’objectifs dans{" "}
          <Link
            className="font-semibold text-primary underline"
            to="/objectives"
          >
            Objectifs
          </Link>
          .
        </p>
      ) : (
        <>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <label className="text-xs font-semibold sm:col-span-2">
              Semaine d’objectifs
              <select
                className={input}
                value={rules.planId}
                disabled={busy}
                onChange={(e) => change("planId", e.target.value)}
              >
                {plans.map((p) => (
                  <option value={p.id} key={p.id}>
                    {p.startDate} au {p.endDate}
                  </option>
                ))}
              </select>
            </label>
            <label className="text-xs font-semibold">
              Fuseau horaire
              <select
                className={input}
                value={rules.timeZone}
                disabled={busy}
                onChange={(e) => change("timeZone", e.target.value)}
              >
                <option value="Africa/Douala">Cameroun · Douala</option>
              </select>
            </label>
            <label className="text-xs font-semibold">
              Maximum d’activités par jour
              <input
                className={input}
                type="number"
                min="1"
                max="40"
                value={rules.dailyLimit}
                disabled={busy}
                onChange={(e) => change("dailyLimit", Number(e.target.value))}
              />
            </label>
            {(
              [
                ["workStart", "Début de journée"],
                ["workEnd", "Fin de journée"],
                ["breakStart", "Début de pause"],
                ["breakEnd", "Fin de pause"],
              ] as const
            ).map(([key, label]) => (
              <label className="text-xs font-semibold" key={key}>
                {label}
                <input
                  className={input}
                  type="time"
                  value={rules[key]}
                  disabled={busy}
                  onChange={(e) => change(key, e.target.value)}
                />
              </label>
            ))}
            <label className="text-xs font-semibold">
              Durée d’un appel (min)
              <input
                className={input}
                type="number"
                min="15"
                max="120"
                step="5"
                value={rules.callDuration}
                disabled={busy}
                onChange={(e) => change("callDuration", Number(e.target.value))}
              />
            </label>
            <label className="text-xs font-semibold">
              Durée d’un rendez-vous (min)
              <input
                className={input}
                type="number"
                min="15"
                max="180"
                step="5"
                value={rules.appointmentDuration}
                disabled={busy}
                onChange={(e) =>
                  change("appointmentDuration", Number(e.target.value))
                }
              />
            </label>
          </div>
          <fieldset className="mt-4 flex flex-wrap gap-3">
            <legend className="mb-2 text-xs font-semibold">
              Jours de travail
            </legend>
            {["Lun", "Mar", "Mer", "Jeu", "Ven", "Sam", "Dim"].map(
              (label, i) => (
                <label
                  key={label}
                  className="flex items-center gap-1.5 text-sm"
                >
                  <input
                    type="checkbox"
                    checked={rules.days.includes(i + 1)}
                    disabled={busy}
                    onChange={(e) =>
                      change(
                        "days",
                        e.target.checked
                          ? [...rules.days, i + 1].sort()
                          : rules.days.filter((d) => d !== i + 1),
                      )
                    }
                  />
                  {label}
                </label>
              ),
            )}
          </fieldset>
          <button
            className="mt-5 inline-flex items-center gap-2 rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground disabled:opacity-50"
            type="button"
            disabled={busy || !rules.planId || rules.days.length === 0}
            onClick={() => void propose()}
          >
            <RefreshCw size={15} className={busy ? "animate-spin" : ""} />
            {busy ? "Préparation…" : "Proposer un planning"}
          </button>
        </>
      )}
      {error && (
        <p role="alert" className="mt-4 text-sm text-red-600">
          {error}
        </p>
      )}
      {message && (
        <p role="status" className="mt-4 text-sm text-green-700">
          {message}
        </p>
      )}
      {preview && (
        <div className="mt-6 space-y-4 border-t border-border pt-5">
          <div className="flex flex-wrap gap-3 text-sm font-semibold">
            <span>
              {preview.items.filter((i) => i.type === "call").length} appels
              proposés
            </span>
            <span>
              {preview.items.filter((i) => i.type === "appointment").length}{" "}
              rendez-vous proposés
            </span>
            <span className="text-amber-700">
              Reste à couvrir : {preview.remaining.call} appels ·{" "}
              {preview.remaining.appointment} rendez-vous (dont{" "}
              {preview.remainingFollowups} relances)
            </span>
          </div>
          {preview.notes.map((note) => (
            <p key={note} className="text-xs text-text-secondary">
              {note}
            </p>
          ))}
          <div className="max-h-80 overflow-auto rounded-xl border border-border">
            <table className="w-full text-left text-xs">
              <thead className="sticky top-0 bg-background">
                <tr>
                  {["Date et heure", "Prospect", "Activité", "Pourquoi"].map(
                    (s) => (
                      <th className="p-3" key={s}>
                        {s}
                      </th>
                    ),
                  )}
                </tr>
              </thead>
              <tbody>
                {preview.items.map((item, i) => (
                  <tr
                    className="border-t border-border"
                    key={`${item.prospectId}-${i}`}
                  >
                    <td className="whitespace-nowrap p-3">
                      {item.date} · {item.time}
                      <br />
                      {item.duration} min
                    </td>
                    <td className="p-3">{preview.names[item.prospectId]}</td>
                    <td className="p-3">
                      {item.type === "call"
                        ? "Appel"
                        : "Rendez-vous téléphonique"}
                    </td>
                    <td className="p-3">{item.reason}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <button
            type="button"
            disabled={busy || preview.items.length === 0}
            className="rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground disabled:opacity-50"
            onClick={() => void apply()}
          >
            Ajouter {preview.items.length} activité(s) au calendrier
          </button>
        </div>
      )}
    </section>
  );
}
