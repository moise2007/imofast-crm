import {
  businessNow,
  businessDateOffset,
} from "../../../services/business-time";
import { Link } from "react-router-dom";
import { useSession } from "../../../store/auth.store";
import prospectService, {
  toServerStatus,
} from "../../../services/prospect.service";
import type { Prospect } from "../../../types/prospects";
import {
  trackingApi,
  type TrackedCall,
  type PendingCall,
} from "../../../services/contact-tracking.service";
import {
  useEffect,
  useCallback,
  useRef,
  useMemo,
  useState,
  type FormEvent,
  type ReactNode,
} from "react";
import {
  Phone,
  PhoneCall,
  PhoneMissed,
  PhoneIncoming,
  PhoneOutgoing,
  Clock3,
  Search,
  Plus,
  CalendarDays,
  UserRound,
  Building2,
  MapPin,
  X,
  Check,
  RefreshCw,
  SlidersHorizontal,
  ChevronRight,
  MessageSquare,
  type LucideIcon,
} from "lucide-react";

/* =====================================================
   1. TYPES
===================================================== */

type CallStatus =
  | "neutral"
  | "interested"
  | "no_answer"
  | "callback"
  | "not_interested"
  | "converted";

type CallType = "outgoing" | "incoming" | "unknown";
type Category =
  | "Bailleur"
  | "Agence immobilière"
  | "Particulier"
  | "Investisseur"
  | "Entreprise"
  | "Autre";

interface CallRecord {
  prospectId: string;
  updatedAt?: string;
  canEdit?: boolean;
  followupActivityId?: string;
  id: string;
  contactName: string;
  organization: string;
  category: Category;
  phone: string;
  agent: string;
  date: string;
  time: string;
  duration: string;
  type: CallType;
  status: CallStatus;
  notes: string;
  nextCall?: string;
  location: string;
}

type CallForm = Omit<CallRecord, "id" | "nextCall"> & { nextCall: string };

/* =====================================================
   2. CONFIGURATION
===================================================== */

const STATUS_CONFIG: Record<
  CallStatus,
  { label: string; badge: string; dot: string }
> = {
  neutral: {
    label: "Neutre / à préciser",
    badge: "bg-background text-text-secondary",
    dot: "bg-text-muted",
  },
  callback: {
    label: "À rappeler",
    badge: "bg-primary-subtle text-primary-strong",
    dot: "bg-primary",
  },
  interested: {
    label: "Intéressé",
    badge: "bg-info-subtle text-info-text",
    dot: "bg-info",
  },
  no_answer: {
    label: "Sans réponse",
    badge: "bg-warning-subtle text-warning-text",
    dot: "bg-warning",
  },
  converted: {
    label: "Converti",
    badge: "bg-success-subtle text-success-text",
    dot: "bg-success",
  },
  not_interested: {
    label: "Non intéressé",
    badge: "bg-background-muted text-text-tertiary",
    dot: "bg-text-muted",
  },
};

const STATUSES = Object.keys(STATUS_CONFIG) as CallStatus[];
const CATEGORIES: Category[] = [
  "Bailleur",
  "Agence immobilière",
  "Particulier",
  "Investisseur",
  "Entreprise",
  "Autre",
];

const inputClass =
  "w-full rounded-xl border border-input-border bg-input-background px-4 py-2.5 text-sm text-input-text outline-none transition placeholder:text-text-placeholder focus:border-primary";

/* =====================================================
   3. DATES
===================================================== */

function toDateString(date: Date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function parseDate(date: string) {
  return new Date(`${date}T12:00:00`);
}

const offsetDate = businessDateOffset;

function formatDate(date: string) {
  return new Intl.DateTimeFormat("fr-FR", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(parseDate(date));
}

function formatLongDate(date: string) {
  return new Intl.DateTimeFormat("fr-FR", {
    weekday: "long",
    day: "numeric",
    month: "long",
  }).format(parseDate(date));
}

function dayLabel(date: string, today: string) {
  if (date === today) return "Aujourd'hui";
  const yesterday = toDateString(
    new Date(parseDate(today).getTime() - 86400000),
  );
  if (date === yesterday) return "Hier";
  return formatLongDate(date);
}

/** Libellé relatif d'une relance : en retard, aujourd'hui, demain… */
function reminderLabel(date: string, today: string) {
  const diff = Math.round(
    (parseDate(date).getTime() - parseDate(today).getTime()) / 86400000,
  );

  if (diff < 0) return { text: `En retard de ${-diff} j`, late: true };
  if (diff === 0) return { text: "Aujourd'hui", late: false };
  if (diff === 1) return { text: "Demain", late: false };
  return { text: formatDate(date), late: false };
}

/* =====================================================
   4. DONNÉES DE DÉMONSTRATION
===================================================== */

const category = (type: string): Category =>
  (
    ({
      landlord: "Bailleur",
      agency: "Agence immobilière",
      individual: "Particulier",
      investor: "Investisseur",
      business: "Entreprise",
    }) as Record<string, Category>
  )[type] ?? "Autre";
const durationText = (seconds: number) =>
  `${String(Math.floor(seconds / 60)).padStart(2, "0")}:${String(seconds % 60).padStart(2, "0")}`;
function record(row: TrackedCall): CallRecord {
  return {
    id: row.id,
    prospectId: row.prospectId,
    updatedAt: row.updatedAt,
    canEdit: row.canEdit,
    contactName: row.prospectName,
    organization: row.agencyName || "Contact individuel",
    category: category(row.prospectType),
    phone: row.phone,
    agent: row.userName,
    date: row.date.slice(0, 10),
    time: row.time,
    duration: durationText(row.duration),
    type: row.direction ?? "unknown",
    status:
      row.outcome ??
      (row.newProspectStatus === "closed"
        ? "converted"
        : row.result === "positive"
          ? "interested"
          : row.result === "negative"
            ? "not_interested"
            : row.nextContactAt
              ? "callback"
              : "neutral"),
    notes: row.summary,
    location: row.location,
    nextCall: row.nextContactAt?.slice(0, 10),
  };
}
function pendingRecord(row: PendingCall): CallRecord {
  return {
    id: row.id,
    followupActivityId: row.id,
    prospectId: row.prospectId,
    canEdit: row.canEdit,
    contactName: row.prospectName,
    organization: row.agencyName || "Contact individuel",
    category: category(row.prospectType),
    phone: row.phone,
    agent: row.userName,
    date: row.startDate.slice(0, 10),
    time: row.startTime,
    duration: "00:00",
    type: "outgoing",
    status: "callback",
    notes: row.description,
    location: row.location,
    nextCall: row.startDate.slice(0, 10),
  };
}

function Modal({
  onClose,
  children,
  maxWidth = "max-w-lg",
}: {
  onClose: () => void;
  children: ReactNode;
  maxWidth?: string;
}) {
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => event.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center overflow-y-auto bg-scrim p-0 backdrop-blur-[2px] sm:items-center sm:p-4"
      onMouseDown={(event) => event.target === event.currentTarget && onClose()}
    >
      <div
        role="dialog"
        aria-modal="true"
        className={`max-h-[92vh] w-full ${maxWidth} overflow-y-auto rounded-t-3xl border border-border bg-surface shadow-2xl sm:rounded-2xl`}
      >
        {children}
      </div>
    </div>
  );
}

function StatusBadge({ status }: { status: CallStatus }) {
  return (
    <span
      className={`inline-flex shrink-0 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${STATUS_CONFIG[status].badge}`}
    >
      {STATUS_CONFIG[status].label}
    </span>
  );
}

function ChoicePill({
  active,
  onClick,
  children,
}: {
  active: boolean;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={`inline-flex items-center gap-2 rounded-full border px-3.5 py-1.5 text-xs font-semibold transition ${
        active
          ? "border-primary bg-primary-subtle text-primary-strong"
          : "border-border text-text-secondary hover:bg-background-hover"
      }`}
    >
      {children}
    </button>
  );
}

function Field({
  label,
  children,
  full = false,
}: {
  label: string;
  children: ReactNode;
  full?: boolean;
}) {
  return (
    <div className={full ? "sm:col-span-2" : ""}>
      <label className="mb-1.5 block text-xs font-semibold text-text-secondary">
        {label}
      </label>
      {children}
    </div>
  );
}

function Avatar({ category, type }: { category: Category; type?: CallType }) {
  const Icon: LucideIcon =
    category === "Agence immobilière" ? Building2 : UserRound;
  return (
    <div className="relative shrink-0">
      <div className="flex size-11 items-center justify-center rounded-xl bg-primary-subtle text-primary">
        <Icon size={19} />
      </div>
      {type && type !== "unknown" && (
        <span className="absolute -bottom-1 -right-1 flex size-5 items-center justify-center rounded-full border-2 border-surface bg-background-muted text-text-secondary">
          {type === "incoming" ? (
            <PhoneIncoming size={10} />
          ) : (
            <PhoneOutgoing size={10} />
          )}
        </span>
      )}
    </div>
  );
}

/* =====================================================
   6. BLOCS DE LA PAGE
===================================================== */

function CallRow({
  call,
  selected,
  onSelect,
}: {
  call: CallRecord;
  selected: boolean;
  onSelect: () => void;
}) {
  const answered = call.duration !== "00:00";

  return (
    <button
      type="button"
      onClick={onSelect}
      aria-current={selected ? "true" : undefined}
      className={`flex w-full items-center gap-4 px-5 py-4 text-left transition hover:bg-background-hover ${
        selected ? "bg-primary-subtle/50" : ""
      }`}
    >
      <Avatar category={call.category} type={call.type} />

      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
          <p className="truncate text-sm font-semibold text-text-title">
            {call.contactName}
          </p>
          <StatusBadge status={call.status} />
        </div>

        <p className="mt-1 truncate text-xs text-text-tertiary">
          {call.organization} · {call.phone}
        </p>
      </div>

      <div className="hidden shrink-0 text-right sm:block">
        <p className="text-sm font-medium tabular-nums text-text-title">
          {call.time}
        </p>
        <p className="mt-0.5 text-xs tabular-nums text-text-tertiary">
          {answered ? call.duration : "Pas de réponse"} · {call.agent}
        </p>
      </div>

      <ChevronRight size={16} className="shrink-0 text-text-muted" />
    </button>
  );
}

function CallDetail({
  call,
  today,
  onStatus,
  onClose,
  onEditNotes,
}: {
  call: CallRecord;
  onEditNotes?: () => void;
  today: string;
  onStatus: (status: CallStatus) => void;
  onClose?: () => void;
}) {
  const reminder = call.nextCall ? reminderLabel(call.nextCall, today) : null;

  const rows: { icon: LucideIcon; label: string; value: string }[] = [
    { icon: Phone, label: "Téléphone", value: call.phone },
    {
      icon: CalendarDays,
      label: "Date",
      value: `${formatDate(call.date)} à ${call.time}`,
    },
    {
      icon: Clock3,
      label: "Durée",
      value:
        call.status === "no_answer"
          ? "Sans réponse"
          : call.duration !== "00:00"
            ? call.duration
            : "Non renseignée",
    },
    { icon: UserRound, label: "Agent", value: call.agent },
    {
      icon: MapPin,
      label: "Localisation",
      value: call.location || "Non précisée",
    },
  ];

  return (
    <div className="space-y-6 p-6">
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-4">
          <Avatar category={call.category} type={call.type} />
          <div className="min-w-0">
            <p className="font-bold text-text-title">{call.contactName}</p>
            <p className="mt-0.5 text-xs text-text-tertiary">
              {call.organization} ·{" "}
              {call.type === "outgoing"
                ? "Appel sortant"
                : call.type === "incoming"
                  ? "Appel entrant"
                  : "Sens non renseigné"}
            </p>
          </div>
        </div>

        {onClose && (
          <button
            type="button"
            onClick={onClose}
            aria-label="Fermer"
            className="flex size-9 shrink-0 items-center justify-center rounded-lg text-text-secondary transition hover:bg-background-hover"
          >
            <X size={18} />
          </button>
        )}
      </div>

      <Link
        to={`/prospects/${call.prospectId}`}
        className="inline-flex text-sm font-semibold text-primary underline"
      >
        Ouvrir la fiche du prospect
      </Link>
      <a
        href={`tel:${call.phone.replace(/\s/g, "")}`}
        className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-primary px-4 py-3 text-sm font-semibold text-primary-foreground transition hover:bg-primary-hover"
      >
        <PhoneCall size={16} />
        Rappeler ce contact
      </a>

      <dl className="space-y-3.5">
        {rows.map(({ icon: Icon, label, value }) => (
          <div key={label} className="flex items-start gap-3">
            <Icon size={16} className="mt-0.5 shrink-0 text-text-muted" />
            <div className="min-w-0">
              <dt className="text-xs text-text-tertiary">{label}</dt>
              <dd className="mt-0.5 text-sm font-medium text-text-title">
                {value}
              </dd>
            </div>
          </div>
        ))}
      </dl>

      <div className="rounded-xl bg-background p-4">
        <p className="mb-1 text-xs text-text-tertiary">Notes</p>
        <p className="text-sm leading-relaxed text-text-title">
          {call.notes || "Aucune note enregistrée."}
        </p>
        {call.canEdit && onEditNotes && (
          <button
            type="button"
            onClick={onEditNotes}
            className="mt-3 text-sm font-semibold text-primary underline"
          >
            Modifier le compte rendu
          </button>
        )}
      </div>

      {reminder && call.nextCall && (
        <div
          className={`flex items-center gap-3 rounded-xl p-4 ${
            reminder.late
              ? "bg-error-subtle text-error-text"
              : "bg-primary-subtle text-primary-strong"
          }`}
        >
          <RefreshCw size={16} />
          <div>
            <p className="text-xs font-medium opacity-80">
              Relance prévue lors de cet appel
            </p>
            <p className="text-sm font-bold">
              {formatDate(call.nextCall)} · {reminder.text}
            </p>
          </div>
        </div>
      )}

      <div>
        <p className="mb-2 text-xs font-semibold text-text-secondary">
          Résultat de l'appel
        </p>
        <p className="mb-3 text-xs text-text-tertiary">
          La correction de ce compte rendu conserve l’historique. Le statut
          actuel du prospect se modifie depuis sa fiche.
        </p>
        <div className="flex flex-wrap gap-2">
          {(call.canEdit ? STATUSES : [call.status]).map((status) => (
            <ChoicePill
              key={status}
              active={call.status === status}
              onClick={() => onStatus(status)}
            >
              <span
                className={`size-2 rounded-full ${STATUS_CONFIG[status].dot}`}
              />
              {STATUS_CONFIG[status].label}
            </ChoicePill>
          ))}
        </div>
      </div>
    </div>
  );
}

function RemindersCard({
  calls,
  today,
  onSelect,
}: {
  calls: CallRecord[];
  today: string;
  onSelect: (id: string) => void;
}) {
  return (
    <section className="rounded-2xl border border-border bg-surface p-5">
      <h2 className="font-bold text-text-title">Relances à venir</h2>
      <p className="mt-1 text-xs text-text-tertiary">
        Les contacts à recontacter, par date.
      </p>

      {calls.length === 0 ? (
        <p className="mt-5 text-sm text-text-secondary">
          Aucune relance programmée.
        </p>
      ) : (
        <ul className="mt-4 space-y-1">
          {calls.map((call) => {
            const reminder = reminderLabel(call.nextCall!, today);
            return (
              <li key={call.id}>
                <button
                  type="button"
                  onClick={() => onSelect(call.id)}
                  className="flex w-full items-center gap-3 rounded-xl p-2 text-left transition hover:bg-background-hover"
                >
                  <span
                    className={`size-2 shrink-0 rounded-full ${
                      reminder.late ? "bg-error" : "bg-primary"
                    }`}
                  />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium text-text-title">
                      {call.contactName}
                    </p>
                    <p
                      className={`mt-0.5 text-xs ${
                        reminder.late
                          ? "font-semibold text-error-text"
                          : "text-text-tertiary"
                      }`}
                    >
                      {reminder.text} · {call.time}
                    </p>
                  </div>
                  <ChevronRight size={15} className="text-text-muted" />
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}

/* =====================================================
   7. FORMULAIRE D'ENREGISTREMENT
===================================================== */

function createEmptyForm(): CallForm {
  return {
    prospectId: "",
    contactName: "",
    organization: "",
    category: "Bailleur",
    phone: "",
    agent: "",
    date: offsetDate(0),
    time: businessNow().time,
    duration: "00:00",
    type: "outgoing",
    status: "interested",
    notes: "",
    nextCall: "",
    location: "",
  };
}

function AddCallModal({
  onClose,
  onSave,
  prospects,
  userName,
  planned,
}: {
  onClose: () => void;
  onSave: (form: CallForm) => Promise<void>;
  prospects: Prospect[];
  userName: string;
  planned?: CallRecord | null;
}) {
  const [form, setForm] = useState<CallForm>(() => {
    const empty = createEmptyForm();
    if (!planned) return { ...empty, agent: userName };
    return {
      ...empty,
      prospectId: planned.prospectId,
      followupActivityId: planned.followupActivityId,
      contactName: planned.contactName,
      phone: planned.phone,
      category: planned.category,
      organization: planned.organization,
      location: planned.location,
      agent: userName,
    };
  });
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  function choose(id: string) {
    const p = prospects.find((p) => p.id === id);
    setForm((f) => ({
      ...f,
      prospectId: id,
      contactName: p?.nomAgence || `${p?.prenom ?? ""} ${p?.nom ?? ""}`.trim(),
      phone: p?.telephone ?? "",
      organization: p?.nomAgence || "Contact individuel",
      category: category(p?.type ?? "other"),
      location: [p?.ville, p?.quartier].filter(Boolean).join(", "),
    }));
  }
  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    if (!form.prospectId) return setError("Choisis un prospect enregistré.");
    if (!/^\d{1,3}:[0-5]\d$/.test(form.duration.trim()))
      return setError("La durée doit être au format MM:SS.");
    setBusy(true);
    setError("");
    try {
      await onSave(form);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Enregistrement impossible");
    } finally {
      setBusy(false);
    }
  }

  const quickDates = [
    { label: "Demain", days: 1 },
    { label: "Dans 3 jours", days: 3 },
    { label: "Dans 1 semaine", days: 7 },
  ];

  return (
    <Modal onClose={onClose} maxWidth="max-w-2xl">
      <div className="flex items-start justify-between gap-4 p-6 pb-2">
        <div>
          <h2 className="text-lg font-bold text-text-title">
            Enregistrer un appel
          </h2>
          <p className="mt-1 text-sm text-text-secondary">
            Note l'essentiel pendant que c'est frais.
          </p>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Fermer"
          className="flex size-9 shrink-0 items-center justify-center rounded-lg text-text-secondary transition hover:bg-background-hover"
        >
          <X size={18} />
        </button>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6 p-6">
        {/* Sens de l'appel */}
        <div className="inline-flex gap-1 rounded-xl bg-background-muted p-1">
          {(
            [
              ["outgoing", "Appel sortant", PhoneOutgoing],
              ["incoming", "Appel entrant", PhoneIncoming],
            ] as const
          ).map(([value, label, Icon]) => (
            <button
              key={value}
              type="button"
              onClick={() => setForm({ ...form, type: value })}
              aria-pressed={form.type === value}
              className={`inline-flex items-center gap-2 rounded-lg px-3.5 py-1.5 text-xs font-semibold transition ${
                form.type === value
                  ? "bg-surface text-text-title shadow-sm"
                  : "text-text-tertiary hover:text-text-title"
              }`}
            >
              <Icon size={14} />
              {label}
            </button>
          ))}
        </div>

        {/* Contact */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Field label="Prospect" full>
            <select
              className={inputClass}
              value={form.prospectId}
              disabled={Boolean(planned)}
              onChange={(e) => choose(e.target.value)}
              required
            >
              <option value="">Choisir un prospect</option>
              {prospects.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.nomAgence || `${p.prenom} ${p.nom}`.trim()} · {p.telephone}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Téléphone">
            <input readOnly value={form.phone} className={inputClass} />
          </Field>
          <Field label="Localisation">
            <input readOnly value={form.location} className={inputClass} />
          </Field>
        </div>

        {/* Appel */}
        <div className="grid grid-cols-1 gap-4 border-t border-divider pt-6 sm:grid-cols-2">
          <Field label="Résultat de l'appel" full>
            <div className="flex flex-wrap gap-2">
              {STATUSES.map((status) => (
                <ChoicePill
                  key={status}
                  active={form.status === status}
                  onClick={() =>
                    setForm({
                      ...form,
                      status,
                      duration:
                        status === "no_answer" ? "00:00" : form.duration,
                    })
                  }
                >
                  <span
                    className={`size-2 rounded-full ${STATUS_CONFIG[status].dot}`}
                  />
                  {STATUS_CONFIG[status].label}
                </ChoicePill>
              ))}
            </div>
          </Field>

          <Field label="Date">
            <input
              type="date"
              value={form.date}
              onChange={(e) => setForm({ ...form, date: e.target.value })}
              className={inputClass}
            />
          </Field>

          <Field label="Heure">
            <input
              type="time"
              value={form.time}
              onChange={(e) => setForm({ ...form, time: e.target.value })}
              className={inputClass}
            />
          </Field>

          <Field label="Durée (MM:SS)">
            <input
              value={form.duration}
              onChange={(e) => setForm({ ...form, duration: e.target.value })}
              placeholder="04:30"
              className={inputClass}
            />
          </Field>

          <Field label="Agent">
            <input readOnly value={userName} className={inputClass} />
          </Field>

          <Field label="Notes (facultatif)" full>
            <textarea
              rows={3}
              value={form.notes}
              onChange={(e) => setForm({ ...form, notes: e.target.value })}
              placeholder="Ce qui a été dit, ce qu'il faut retenir…"
              className={`${inputClass} resize-none`}
            />
          </Field>

          <Field label="Prochaine relance (facultatif)" full>
            <div className="flex flex-wrap items-center gap-2">
              {quickDates.map(({ label, days }) => {
                const value = `${offsetDate(days)}T09:00`;
                return (
                  <ChoicePill
                    key={label}
                    active={form.nextCall === value}
                    onClick={() =>
                      setForm({
                        ...form,
                        nextCall: form.nextCall === value ? "" : value,
                      })
                    }
                  >
                    {label}
                  </ChoicePill>
                );
              })}

              <input
                type="datetime-local"
                value={form.nextCall}
                onChange={(e) => setForm({ ...form, nextCall: e.target.value })}
                aria-label="Date de relance"
                className={`${inputClass} !w-auto`}
              />
            </div>
          </Field>
        </div>

        {error && (
          <p
            role="alert"
            className="rounded-lg bg-error-subtle px-3 py-2 text-xs font-medium text-error-text"
          >
            {error}
          </p>
        )}

        <div className="flex gap-3">
          <button
            type="button"
            onClick={onClose}
            className="flex-1 rounded-xl border border-border px-4 py-3 text-sm font-semibold text-text-secondary transition hover:bg-background-hover"
          >
            Annuler
          </button>
          <button
            type="submit"
            disabled={busy}
            className="inline-flex flex-[2] items-center justify-center gap-2 rounded-xl bg-primary px-4 py-3 text-sm font-semibold text-primary-foreground transition hover:bg-primary-hover"
          >
            <Check size={16} />
            Enregistrer l'appel
          </button>
        </div>
      </form>
    </Modal>
  );
}

/* =====================================================
   8. PAGE SUIVI DES APPELS
===================================================== */

function EditCallReport({
  call,
  onClose,
  onSave,
}: {
  call: CallRecord;
  onClose: () => void;
  onSave: (summary: string) => Promise<void>;
}) {
  const [summary, setSummary] = useState(call.notes),
    [busy, setBusy] = useState(false),
    [error, setError] = useState("");
  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    setBusy(true);
    setError("");
    try {
      await onSave(summary);
      onClose();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Correction impossible");
    } finally {
      setBusy(false);
    }
  }
  return (
    <Modal onClose={onClose}>
      <form onSubmit={save} className="space-y-4 p-6">
        <h2 className="text-lg font-bold text-text-title">
          Compte rendu · {call.contactName}
        </h2>
        <label className="block text-sm text-text-secondary">
          Notes
          <textarea
            rows={7}
            maxLength={2000}
            value={summary}
            onChange={(e) => setSummary(e.target.value)}
            className={`${inputClass} mt-2 resize-none`}
          />
        </label>
        {error && (
          <p role="alert" className="text-sm text-error">
            {error}
          </p>
        )}
        <div className="flex justify-end gap-3">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border border-border px-4 py-2"
          >
            Annuler
          </button>
          <button
            type="submit"
            disabled={busy}
            className="rounded-xl bg-primary px-4 py-2 font-semibold text-primary-foreground disabled:opacity-50"
          >
            Enregistrer
          </button>
        </div>
      </form>
    </Modal>
  );
}

export default function CallTrackingPage() {
  const [calls, setCalls] = useState<CallRecord[]>([]);
  const [editingReport, setEditingReport] = useState<CallRecord | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [showModal, setShowModal] = useState(false);

  const currentUser = useSession((s) => s.user);
  const [prospects, setProspects] = useState<Prospect[]>([]);
  const [plannedCalls, setPlannedCalls] = useState<CallRecord[]>([]);
  const [planned, setPlanned] = useState<CallRecord | null>(null);
  const [pageError, setPageError] = useState("");
  const [loading, setLoading] = useState(true);
  const [mutating, setMutating] = useState(false);
  const generation = useRef(0);
  const load = useCallback(async () => {
    const request = ++generation.current;
    try {
      const [result, contacts] = await Promise.all([
        trackingApi.calls(),
        prospectService.getAll(),
      ]);
      if (request !== generation.current) return;
      setCalls(result.records.map(record));
      setPlannedCalls(result.pending.map(pendingRecord));
      setProspects(contacts);
      setPageError("");
    } catch (e) {
      if (request === generation.current)
        setPageError(e instanceof Error ? e.message : "Suivi indisponible");
    } finally {
      if (request === generation.current) setLoading(false);
    }
  }, []);
  useEffect(() => {
    void load();
    const refresh = () => void load();
    window.addEventListener("imofast:synced", refresh);
    return () => {
      generation.current++;
      window.removeEventListener("imofast:synced", refresh);
    };
  }, [load]);
  const agents = Array.from(new Set(calls.map((c) => c.agent)));

  // Filtres
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<CallStatus | "all">("all");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [agentFilter, setAgentFilter] = useState("all");
  const [showMoreFilters, setShowMoreFilters] = useState(false);

  const today = businessNow().date;
  const selectedCall = calls.find((call) => call.id === selectedId) ?? null;

  /* ---------- Filtrage ---------- */

  const filteredCalls = useMemo(() => {
    const query = search.trim().toLowerCase();

    return calls
      .filter((call) => {
        const matchesSearch =
          !query ||
          [
            call.contactName,
            call.organization,
            call.phone,
            call.agent,
            call.location,
          ].some((value) => value.toLowerCase().includes(query));

        return (
          matchesSearch &&
          (statusFilter === "all" || call.status === statusFilter) &&
          (categoryFilter === "all" || call.category === categoryFilter) &&
          (agentFilter === "all" || call.agent === agentFilter)
        );
      })
      .sort((a, b) =>
        `${b.date} ${b.time}`.localeCompare(`${a.date} ${a.time}`),
      );
  }, [calls, search, statusFilter, categoryFilter, agentFilter]);

  const groups = useMemo(() => {
    const map = new Map<string, CallRecord[]>();
    filteredCalls.forEach((call) => {
      map.set(call.date, [...(map.get(call.date) ?? []), call]);
    });
    return Array.from(map.entries());
  }, [filteredCalls]);

  const extraFiltersCount =
    (categoryFilter !== "all" ? 1 : 0) + (agentFilter !== "all" ? 1 : 0);
  const hasFilters =
    search.trim() !== "" || statusFilter !== "all" || extraFiltersCount > 0;

  function resetFilters() {
    setSearch("");
    setStatusFilter("all");
    setCategoryFilter("all");
    setAgentFilter("all");
  }

  /* ---------- Relances & indicateurs ---------- */

  const reminders = plannedCalls;

  const summary = [
    { label: "Appels enregistrés", value: calls.length, icon: Phone },
    {
      label: "Appels aboutis",
      value: calls.filter((c) => c.duration !== "00:00").length,
      icon: PhoneCall,
    },
    {
      label: "Sans réponse",
      value: calls.filter((c) => c.status === "no_answer").length,
      icon: PhoneMissed,
    },
    { label: "Relances à faire", value: reminders.length, icon: RefreshCw },
  ];

  const statusTabs: {
    value: CallStatus | "all";
    label: string;
    count: number;
  }[] = [
    { value: "all", label: "Tous", count: calls.length },
    ...STATUSES.map((status) => ({
      value: status,
      label: STATUS_CONFIG[status].label,
      count: calls.filter((c) => c.status === status).length,
    })),
  ];

  /* ---------- Actions ---------- */

  async function handleSave(form: CallForm) {
    const p = prospects.find((p) => p.id === form.prospectId);
    if (!p) throw new Error("Prospect introuvable");
    const [minutes, seconds] = form.duration.split(":").map(Number);
    const status = toServerStatus[p.statut];
    const result = await trackingApi.recordCall({
      prospectId: p.id,
      date: form.date,
      time: form.time,
      duration: minutes * 60 + seconds,
      subject: form.type === "incoming" ? "Appel entrant" : "Suivi commercial",
      summary: form.notes.trim(),
      importantInfo: "",
      direction: form.type === "incoming" ? "incoming" : "outgoing",
      outcome: form.status,
      result: ["interested", "converted"].includes(form.status)
        ? "positive"
        : form.status === "not_interested"
          ? "negative"
          : "neutral",
      oldProspectStatus: status,
      newProspectStatus: status,
      ...(form.followupActivityId
        ? { followupActivityId: form.followupActivityId }
        : {}),
      ...(form.nextCall
        ? {
            nextContactAt: `${form.nextCall}:00`,
            nextAction: "Relancer le prospect",
          }
        : {}),
    });
    await load();
    setSelectedId(result.data.id);
    setShowModal(false);
    setPlanned(null);
    resetFilters();
  }
  async function updateStatus(id: string, status: CallStatus) {
    if (mutating) return;
    const call = calls.find((c) => c.id === id);
    if (!call?.canEdit || !call.updatedAt) return;
    setMutating(true);
    try {
      await trackingApi.updateCall(id, status, call.updatedAt);
      await load();
    } catch (e) {
      setPageError(e instanceof Error ? e.message : "Correction impossible");
    } finally {
      setMutating(false);
    }
  }

  /* ---------- Rendu ---------- */

  return (
    <div className="mx-auto w-full max-w-6xl space-y-8 p-4 md:p-8">
      {loading && (
        <p role="status" className="text-sm text-text-secondary">
          Chargement des appels…
        </p>
      )}
      {pageError && (
        <p
          role="alert"
          className="rounded-xl bg-error-subtle p-3 text-sm text-error-text"
        >
          {pageError}
        </p>
      )}
      {/* En-tête */}
      <header className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-text-title">
            Suivi des appels
          </h1>
          <p className="mt-1.5 text-sm text-text-secondary">
            Garde une trace de chaque échange et n'oublie aucune relance.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowModal(true)}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-primary px-5 py-3 text-sm font-semibold text-primary-foreground transition hover:bg-primary-hover"
        >
          <Plus size={18} />
          Enregistrer un appel
        </button>
      </header>

      {/* Indicateurs */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {summary.map(({ label, value, icon: Icon }) => (
          <div
            key={label}
            className="rounded-2xl border border-border bg-surface p-5"
          >
            <div className="flex items-center justify-between">
              <p className="text-sm text-text-secondary">{label}</p>
              <Icon size={17} className="text-text-muted" />
            </div>
            <p className="mt-2 text-3xl font-bold tabular-nums text-text-title">
              {value}
            </p>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 items-start gap-6 xl:grid-cols-[minmax(0,1fr)_340px]">
        {/* ================= Liste des appels ================= */}
        <section className="overflow-hidden rounded-2xl border border-border bg-surface">
          <div className="space-y-4 p-5">
            <div className="flex gap-3">
              <div className="relative flex-1">
                <Search
                  size={16}
                  className="absolute left-3.5 top-1/2 -translate-y-1/2 text-text-muted"
                />
                <input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Rechercher un contact, un numéro, un agent…"
                  className={`${inputClass} pl-10`}
                />
              </div>

              <button
                type="button"
                onClick={() => setShowMoreFilters((v) => !v)}
                aria-expanded={showMoreFilters}
                className="inline-flex items-center justify-center gap-2 rounded-xl border border-border px-3.5 text-xs font-semibold text-text-secondary transition hover:bg-background-hover"
              >
                <SlidersHorizontal size={14} />
                <span className="hidden sm:inline">Filtres</span>
                {extraFiltersCount > 0 && (
                  <span className="flex size-4 items-center justify-center rounded-full bg-primary text-[10px] text-primary-foreground">
                    {extraFiltersCount}
                  </span>
                )}
              </button>
            </div>

            {showMoreFilters && (
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <select
                  value={categoryFilter}
                  onChange={(e) => setCategoryFilter(e.target.value)}
                  className={inputClass}
                  aria-label="Filtrer par catégorie"
                >
                  <option value="all">Toutes les catégories</option>
                  {CATEGORIES.map((category) => (
                    <option key={category} value={category}>
                      {category}
                    </option>
                  ))}
                </select>

                <select
                  value={agentFilter}
                  onChange={(e) => setAgentFilter(e.target.value)}
                  className={inputClass}
                  aria-label="Filtrer par agent"
                >
                  <option value="all">Tous les agents</option>
                  {agents.map((agent) => (
                    <option key={agent} value={agent}>
                      {agent}
                    </option>
                  ))}
                </select>
              </div>
            )}

            {/* Résultats : onglets */}
            <div className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1">
              {statusTabs.map((tab) => {
                const active = statusFilter === tab.value;
                return (
                  <button
                    key={tab.value}
                    type="button"
                    onClick={() => setStatusFilter(tab.value)}
                    aria-pressed={active}
                    className={`inline-flex shrink-0 items-center gap-2 rounded-full border px-3.5 py-1.5 text-xs font-semibold transition ${
                      active
                        ? "border-primary bg-primary-subtle text-primary-strong"
                        : "border-border text-text-secondary hover:bg-background-hover"
                    }`}
                  >
                    {tab.label}
                    <span className="tabular-nums opacity-60">{tab.count}</span>
                  </button>
                );
              })}
            </div>

            {hasFilters && (
              <p className="text-xs text-text-tertiary">
                {filteredCalls.length} appel
                {filteredCalls.length > 1 ? "s" : ""} trouvé
                {filteredCalls.length > 1 ? "s" : ""} ·{" "}
                <button
                  type="button"
                  onClick={resetFilters}
                  className="font-semibold text-primary hover:underline"
                >
                  Effacer les filtres
                </button>
              </p>
            )}
          </div>

          {/* Appels regroupés par jour */}
          {groups.length === 0 ? (
            <div className="border-t border-divider px-5 py-16 text-center">
              <div className="mx-auto flex size-14 items-center justify-center rounded-2xl bg-primary-subtle text-primary">
                <Phone size={25} />
              </div>
              <h3 className="mt-4 font-bold text-text-title">
                Aucun appel trouvé
              </h3>
              <p className="mx-auto mt-2 max-w-sm text-sm leading-6 text-text-secondary">
                Change tes filtres ou enregistre un nouvel appel.
              </p>
            </div>
          ) : (
            groups.map(([date, items]) => (
              <div key={date}>
                <div className="flex items-center justify-between border-y border-divider bg-surface-subtle px-5 py-2.5">
                  <h3 className="text-xs font-bold capitalize text-text-secondary">
                    {dayLabel(date, today)}
                  </h3>
                  <span className="text-xs text-text-muted">
                    {items.length} appel{items.length > 1 ? "s" : ""}
                  </span>
                </div>

                <div className="divide-y divide-divider">
                  {items.map((call) => (
                    <CallRow
                      key={call.id}
                      call={call}
                      selected={call.id === selectedId}
                      onSelect={() => setSelectedId(call.id)}
                    />
                  ))}
                </div>
              </div>
            ))
          )}
        </section>

        {/* ================= Colonne de droite ================= */}
        <aside className="space-y-6 xl:sticky xl:top-6">
          {/* Détail (grand écran) */}
          <section className="hidden overflow-hidden rounded-2xl border border-border bg-surface xl:block">
            {selectedCall ? (
              <CallDetail
                call={selectedCall}
                onEditNotes={() => setEditingReport(selectedCall)}
                today={today}
                onStatus={(status) => {
                  void updateStatus(selectedCall.id, status);
                }}
              />
            ) : (
              <div className="px-6 py-14 text-center">
                <MessageSquare size={28} className="mx-auto text-text-muted" />
                <p className="mx-auto mt-3 max-w-[14rem] text-sm text-text-secondary">
                  Choisis un appel dans la liste pour voir ses détails.
                </p>
              </div>
            )}
          </section>

          <RemindersCard
            calls={reminders}
            today={today}
            onSelect={(id) => {
              const item = reminders.find((c) => c.id === id);
              if (!item?.canEdit) {
                setPageError("Ce créneau est attribué à un autre utilisateur.");
                return;
              }
              setPlanned(item);
              setShowModal(true);
            }}
          />
        </aside>
      </div>

      {/* Détail en fenêtre (mobile et tablette) */}
      {selectedCall && (
        <div className="xl:hidden">
          <Modal onClose={() => setSelectedId(null)}>
            {pageError && (
              <p role="alert" className="px-6 pt-4 text-sm text-error">
                {pageError}
              </p>
            )}
            <CallDetail
              call={selectedCall}
              onEditNotes={() => setEditingReport(selectedCall)}
              today={today}
              onStatus={(status) => {
                void updateStatus(selectedCall.id, status);
              }}
              onClose={() => setSelectedId(null)}
            />
          </Modal>
        </div>
      )}

      {showModal && (
        <AddCallModal
          onClose={() => {
            setShowModal(false);
            setPlanned(null);
          }}
          onSave={handleSave}
          prospects={prospects}
          userName={currentUser?.name ?? ""}
          planned={planned}
        />
      )}
      {editingReport && (
        <EditCallReport
          call={editingReport}
          onClose={() => setEditingReport(null)}
          onSave={async (summary) => {
            if (!editingReport.updatedAt)
              throw new Error("Rechargez cet appel");
            await trackingApi.updateCallNotes(
              editingReport.id,
              summary,
              editingReport.updatedAt,
            );
            await load();
          }}
        />
      )}
    </div>
  );
}
