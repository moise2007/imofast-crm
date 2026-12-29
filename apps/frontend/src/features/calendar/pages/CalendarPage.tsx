import { useSearchParams, Link } from "react-router-dom";
import { useSession } from "../../../store/auth.store";
import prospectService from "../../../services/prospect.service";
import type { Prospect } from "../../../types/prospects";
import {
  calendarApi,
  type StoredCalendarActivity,
} from "../../../services/calendar.service";
import AutomaticPlanningPanel from "../components/AutomaticPlanningPanel";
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
  CalendarDays,
  CalendarCheck,
  ChevronLeft,
  ChevronRight,
  Plus,
  Search,
  Clock,
  MapPin,
  User,
  Phone,
  Camera,
  Home,
  Wallet,
  Pencil,
  Trash2,
  X,
  Check,
  SlidersHorizontal,
  AlertCircle,
  type LucideIcon,
} from "lucide-react";

/* =====================================================
   1. TYPES
===================================================== */

type ActivityType =
  "appel" | "rendez-vous" | "visite" | "photographie" | "commission" | "autre";

type ActivityStatus = "planifié" | "confirmé" | "terminé" | "manqué" | "annulé";

type CalendarView = "jour" | "semaine" | "mois";

interface CalendarActivity {
  updatedAt?: string;
  mode?: "telephone" | "visio" | "presentiel";
  serverType?: string;
  prospectId?: string | null;
  userId?: string;
  automaticPlanId?: string;
  id: string;
  title: string;
  type: ActivityType;
  date: string;
  startTime: string;
  duration: number;
  prospect: string;
  assignedTo: string;
  location: string;
  description: string;
  status: ActivityStatus;
}

type ActivityForm = Omit<CalendarActivity, "id">;

/* =====================================================
   2. UTILITAIRES DE DATES
===================================================== */

function toDateString(date: Date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function parseDateString(date: string) {
  return new Date(`${date}T12:00:00`);
}

function dateOffset(offset: number) {
  const date = new Date(
    `${new Date().toLocaleDateString("en-CA", { timeZone: "Africa/Douala" })}T12:00:00`,
  );
  date.setDate(date.getDate() + offset);
  return toDateString(date);
}

function addDays(date: Date, days: number) {
  const result = new Date(date);
  result.setDate(result.getDate() + days);
  return result;
}

function getWeekStart(date: Date) {
  const result = new Date(date);
  result.setHours(12, 0, 0, 0);
  const day = result.getDay();
  result.setDate(result.getDate() - (day === 0 ? 6 : day - 1));
  return result;
}

function formatLongDate(date: string) {
  return parseDateString(date).toLocaleDateString("fr-FR", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

function formatShortDate(date: Date) {
  return date.toLocaleDateString("fr-FR", { day: "numeric", month: "short" });
}

/* =====================================================
   3. CONFIGURATION (types, statuts, listes)
===================================================== */

const TYPE_CONFIG: Record<
  ActivityType,
  { label: string; icon: LucideIcon; dot: string; soft: string }
> = {
  autre: {
    label: "Autre",
    icon: Clock,
    dot: "bg-gray-400",
    soft: "bg-background text-text-secondary",
  },
  appel: {
    label: "Appel",
    icon: Phone,
    dot: "bg-primary",
    soft: "bg-primary-subtle text-primary-strong",
  },
  "rendez-vous": {
    label: "Rendez-vous",
    icon: CalendarCheck,
    dot: "bg-success",
    soft: "bg-success-subtle text-success-text",
  },
  visite: {
    label: "Visite",
    icon: Home,
    dot: "bg-warning",
    soft: "bg-warning-subtle text-warning-text",
  },
  photographie: {
    label: "Photo",
    icon: Camera,
    dot: "bg-info",
    soft: "bg-info-subtle text-info-text",
  },
  commission: {
    label: "Commission",
    icon: Wallet,
    dot: "bg-accent",
    soft: "bg-accent-subtle text-accent-text",
  },
};

const STATUS_CONFIG: Record<ActivityStatus, { label: string; badge: string }> =
  {
    planifié: {
      label: "Planifié",
      badge: "bg-primary-subtle text-primary-strong",
    },
    confirmé: {
      label: "Confirmé",
      badge: "bg-success-subtle text-success-text",
    },
    terminé: {
      label: "Terminé",
      badge: "bg-background-muted text-text-tertiary",
    },
    manqué: { label: "Manqué", badge: "bg-warning-subtle text-warning-text" },
    annulé: { label: "Annulé", badge: "bg-error-subtle text-error-text" },
  };

const TYPES = Object.keys(TYPE_CONFIG) as ActivityType[];
const STATUSES = Object.keys(STATUS_CONFIG) as ActivityStatus[];
const DURATIONS = [15, 30, 45, 60, 90, 120];
const WEEKDAYS = ["Lun", "Mar", "Mer", "Jeu", "Ven", "Sam", "Dim"];

const VIEW_OPTIONS: { value: CalendarView; label: string }[] = [
  { value: "jour", label: "Jour" },
  { value: "semaine", label: "Semaine" },
  { value: "mois", label: "Mois" },
];

const INITIAL_FORM: ActivityForm = {
  mode: "telephone",
  title: "",
  type: "rendez-vous",
  date: dateOffset(0),
  startTime: "09:00",
  duration: 30,
  prospect: "",
  assignedTo: "",
  location: "",
  description: "",
  status: "planifié",
};

const inputClass =
  "w-full rounded-xl border border-input-border bg-input-background px-4 py-2.5 text-sm text-input-text outline-none transition placeholder:text-text-placeholder focus:border-primary";

/* =====================================================
   4. DONNÉES DE DÉMONSTRATION
===================================================== */

const TYPE_FROM_SERVER: Record<string, ActivityType> = {
  call: "appel",
  appointment: "rendez-vous",
  visit: "visite",
  photo_session: "photographie",
  commission_collection: "commission",
  email: "autre",
  other: "autre",
};
const TYPE_TO_SERVER: Record<ActivityType, string> = {
  appel: "call",
  "rendez-vous": "appointment",
  visite: "visit",
  photographie: "photo_session",
  commission: "commission_collection",
  autre: "other",
};
const STATUS_FROM_SERVER: Record<string, ActivityStatus> = {
  scheduled: "planifié",
  confirmed: "confirmé",
  completed: "terminé",
  missed: "manqué",
  cancelled: "annulé",
};
const STATUS_TO_SERVER: Record<ActivityStatus, string> = {
  planifié: "scheduled",
  confirmé: "confirmed",
  terminé: "completed",
  manqué: "missed",
  annulé: "cancelled",
};
function toActivity(event: StoredCalendarActivity): CalendarActivity {
  return {
    serverType: event.type,
    mode: event.mode ?? "telephone",
    updatedAt: event.updatedAt,
    id: event.id,
    prospectId: event.prospectId,
    userId: event.userId,
    automaticPlanId: event.automaticPlanId,
    title: event.title,
    type: TYPE_FROM_SERVER[event.type] ?? "autre",
    date: event.startDate,
    startTime: event.startTime,
    duration: Math.max(
      1,
      Math.round(
        (Date.parse(`${event.endDate}T${event.endTime}:00Z`) -
          Date.parse(`${event.startDate}T${event.startTime}:00Z`)) /
          60000,
      ),
    ),
    prospect: event.prospectName || "Activité sans prospect",
    assignedTo: event.userName,
    location: event.location ?? "",
    description: event.description,
    status: STATUS_FROM_SERVER[event.status] ?? "planifié",
  };
}

function Modal({
  onClose,
  children,
  maxWidth = "max-w-lg",
  layer = "z-50",
}: {
  onClose: () => void;
  children: ReactNode;
  maxWidth?: string;
  layer?: string;
}) {
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => event.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <div
      className={`fixed inset-0 ${layer} flex items-end justify-center overflow-y-auto bg-scrim p-0 backdrop-blur-[2px] sm:items-center sm:p-4`}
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

function ModalHeader({
  title,
  subtitle,
  onClose,
}: {
  title: string;
  subtitle?: string;
  onClose: () => void;
}) {
  return (
    <div className="flex items-start justify-between gap-4 p-6 pb-2">
      <div>
        <h2 className="text-lg font-bold text-text-title">{title}</h2>
        {subtitle && (
          <p className="mt-1 text-sm text-text-secondary">{subtitle}</p>
        )}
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
  );
}

function Segmented<T extends string>({
  options,
  value,
  onChange,
}: {
  options: { value: T; label: string }[];
  value: T;
  onChange: (value: T) => void;
}) {
  return (
    <div className="inline-flex gap-1 rounded-xl bg-background-muted p-1">
      {options.map((option) => {
        const active = option.value === value;
        return (
          <button
            key={option.value}
            type="button"
            onClick={() => onChange(option.value)}
            aria-pressed={active}
            className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold transition ${
              active
                ? "bg-surface text-text-title shadow-sm"
                : "text-text-tertiary hover:text-text-title"
            }`}
          >
            {option.label}
          </button>
        );
      })}
    </div>
  );
}

function StatusBadge({ status }: { status: ActivityStatus }) {
  return (
    <span
      className={`inline-flex rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${STATUS_CONFIG[status].badge}`}
    >
      {STATUS_CONFIG[status].label}
    </span>
  );
}

function TypeIcon({ type, size = 18 }: { type: ActivityType; size?: number }) {
  const config = TYPE_CONFIG[type];
  const Icon = config.icon;
  return (
    <div
      className={`flex size-10 shrink-0 items-center justify-center rounded-xl ${config.soft}`}
    >
      <Icon size={size} />
    </div>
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

function Detail({
  icon,
  label,
  value,
}: {
  icon: ReactNode;
  label: string;
  value: string;
}) {
  return (
    <div className="flex items-start gap-3">
      <div className="mt-0.5 text-text-muted">{icon}</div>
      <div>
        <p className="text-xs text-text-tertiary">{label}</p>
        <p className="mt-0.5 text-sm font-medium text-text-title">{value}</p>
      </div>
    </div>
  );
}

/* =====================================================
   6. BLOCS DU CALENDRIER
===================================================== */

/** Ligne d'activité (liste du jour, vue jour). */
function ActivityRow({
  activity,
  onView,
  onEdit,
  onDelete,
}: {
  activity: CalendarActivity;
  onView: () => void;
  onEdit: () => void;
  onDelete: () => void;
}) {
  const faded = activity.status === "annulé" || activity.status === "terminé";

  return (
    <div className="flex items-center gap-2 rounded-2xl border border-border bg-surface p-3 transition hover:border-border-hover">
      <button
        type="button"
        onClick={onView}
        className="flex min-w-0 flex-1 items-center gap-4 rounded-xl p-1 text-left"
      >
        <TypeIcon type={activity.type} />

        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <p
              className={`truncate text-sm font-semibold text-text-title ${
                activity.status === "annulé" ? "line-through" : ""
              } ${faded ? "opacity-60" : ""}`}
            >
              {activity.title}
            </p>
            <StatusBadge status={activity.status} />
          </div>

          <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-xs text-text-tertiary">
            <span className="inline-flex items-center gap-1 font-medium tabular-nums text-text-secondary">
              <Clock size={12} />
              {activity.startTime} · {activity.duration} min
            </span>
            <span className="truncate">{activity.prospect}</span>
            <span className="inline-flex items-center gap-1">
              <MapPin size={12} />
              {activity.location}
            </span>
          </p>
        </div>
      </button>

      <div className="flex shrink-0 items-center">
        <button
          type="button"
          onClick={onEdit}
          aria-label="Modifier"
          title="Modifier"
          className="rounded-lg p-2 text-text-muted transition hover:bg-background-hover hover:text-primary"
        >
          <Pencil size={16} />
        </button>
        <button
          type="button"
          onClick={onDelete}
          aria-label="Supprimer"
          title="Supprimer"
          className="rounded-lg p-2 text-text-muted transition hover:bg-error-subtle hover:text-error"
        >
          <Trash2 size={16} />
        </button>
      </div>
    </div>
  );
}

/** Petite carte d'événement (vue semaine). */
function EventCard({
  activity,
  onClick,
}: {
  activity: CalendarActivity;
  onClick: () => void;
}) {
  const config = TYPE_CONFIG[activity.type];
  return (
    <button
      type="button"
      onClick={onClick}
      className={`w-full rounded-xl px-3 py-2 text-left transition hover:opacity-80 ${config.soft} ${
        activity.status === "annulé" ? "line-through opacity-60" : ""
      }`}
    >
      <p className="text-[11px] font-semibold tabular-nums opacity-80">
        {activity.startTime}
      </p>
      <p className="mt-0.5 truncate text-xs font-semibold">{activity.title}</p>
      <p className="truncate text-[11px] opacity-75">{activity.prospect}</p>
    </button>
  );
}

function DayView({
  date,
  activities,
  onView,
  onEdit,
  onDelete,
}: {
  date: Date;
  activities: CalendarActivity[];
  onView: (activity: CalendarActivity) => void;
  onEdit: (activity: CalendarActivity) => void;
  onDelete: (id: string) => void;
}) {
  const dateString = toDateString(date);
  const dayActivities = activities.filter((a) => a.date === dateString);

  // La plage horaire s'élargit si une activité est en dehors de 7h–19h
  const hours = dayActivities.map((a) => Number(a.startTime.slice(0, 2)));
  const from = Math.min(7, ...hours);
  const to = Math.max(19, ...hours);

  return (
    <div className="p-4 sm:p-6">
      {Array.from({ length: to - from + 1 }, (_, index) => from + index).map(
        (hour) => {
          const items = dayActivities.filter(
            (a) => Number(a.startTime.slice(0, 2)) === hour,
          );

          return (
            <div
              key={hour}
              className="grid min-h-16 grid-cols-[3.5rem_1fr] gap-3 border-t border-divider py-2"
            >
              <p className="pt-2 text-xs tabular-nums text-text-muted">
                {String(hour).padStart(2, "0")}:00
              </p>

              <div className="space-y-2">
                {items.map((activity) => (
                  <ActivityRow
                    key={activity.id}
                    activity={activity}
                    onView={() => onView(activity)}
                    onEdit={() => onEdit(activity)}
                    onDelete={() => onDelete(activity.id)}
                  />
                ))}
              </div>
            </div>
          );
        },
      )}
    </div>
  );
}

function WeekView({
  dates,
  activities,
  selected,
  today,
  onSelect,
  onView,
}: {
  dates: Date[];
  activities: CalendarActivity[];
  selected: string;
  today: string;
  onSelect: (date: Date) => void;
  onView: (activity: CalendarActivity) => void;
}) {
  return (
    <div className="grid grid-cols-1 md:grid-cols-7">
      {dates.map((date) => {
        const dateString = toDateString(date);
        const items = activities.filter((a) => a.date === dateString);
        const isToday = dateString === today;
        const isSelected = dateString === selected;

        return (
          <div
            key={dateString}
            className={`border-t border-divider p-3 md:min-h-72 md:border-l md:first:border-l-0 ${
              isSelected ? "bg-primary-subtle/40" : ""
            }`}
          >
            <button
              type="button"
              onClick={() => onSelect(date)}
              className="mb-3 flex w-full items-center gap-2 md:flex-col md:gap-1"
            >
              <span className="text-xs capitalize text-text-tertiary">
                {date.toLocaleDateString("fr-FR", { weekday: "short" })}
              </span>
              <span
                className={`flex size-8 items-center justify-center rounded-full text-sm font-bold ${
                  isToday
                    ? "bg-primary text-primary-foreground"
                    : "text-text-title"
                }`}
              >
                {date.getDate()}
              </span>
            </button>

            <div className="space-y-2">
              {items.length === 0 ? (
                <p className="hidden text-center text-xs text-text-placeholder md:block">
                  —
                </p>
              ) : (
                items.map((activity) => (
                  <EventCard
                    key={activity.id}
                    activity={activity}
                    onClick={() => onView(activity)}
                  />
                ))
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}

function MonthView({
  dates,
  month,
  activities,
  selected,
  today,
  onSelect,
  onView,
}: {
  dates: Date[];
  month: number;
  activities: CalendarActivity[];
  selected: string;
  today: string;
  onSelect: (date: Date) => void;
  onView: (activity: CalendarActivity) => void;
}) {
  return (
    <div>
      <div className="grid grid-cols-7 border-b border-divider">
        {WEEKDAYS.map((day) => (
          <div
            key={day}
            className="py-3 text-center text-xs font-medium text-text-tertiary"
          >
            {day}
          </div>
        ))}
      </div>

      <div className="grid grid-cols-7">
        {dates.map((date) => {
          const dateString = toDateString(date);
          const items = activities.filter((a) => a.date === dateString);
          const inMonth = date.getMonth() === month;
          const isToday = dateString === today;
          const isSelected = dateString === selected;

          return (
            <div
              key={dateString}
              onClick={() => onSelect(date)}
              className={`min-h-20 cursor-pointer border-b border-r border-divider p-1.5 transition hover:bg-background-hover sm:min-h-28 sm:p-2 [&:nth-child(7n)]:border-r-0 ${
                isSelected
                  ? "bg-primary-subtle/50"
                  : !inMonth
                    ? "bg-background/60"
                    : ""
              }`}
            >
              <span
                className={`flex size-7 items-center justify-center rounded-full text-xs font-semibold ${
                  isToday
                    ? "bg-primary text-primary-foreground"
                    : inMonth
                      ? "text-text-title"
                      : "text-text-placeholder"
                }`}
              >
                {date.getDate()}
              </span>

              {/* Mobile : simples points colorés */}
              <div className="mt-1.5 flex flex-wrap gap-1 sm:hidden">
                {items.slice(0, 4).map((a) => (
                  <span
                    key={a.id}
                    className={`size-1.5 rounded-full ${TYPE_CONFIG[a.type].dot}`}
                  />
                ))}
              </div>

              {/* Tablette / ordinateur : mini étiquettes */}
              <div className="mt-1.5 hidden space-y-1 sm:block">
                {items.slice(0, 2).map((a) => (
                  <button
                    key={a.id}
                    type="button"
                    onClick={(event) => {
                      event.stopPropagation();
                      onView(a);
                    }}
                    className={`flex w-full items-center gap-1.5 rounded-md px-1.5 py-1 text-left text-[11px] font-medium transition hover:opacity-80 ${
                      TYPE_CONFIG[a.type].soft
                    } ${a.status === "annulé" ? "line-through opacity-60" : ""}`}
                  >
                    <span className="tabular-nums opacity-70">
                      {a.startTime}
                    </span>
                    <span className="truncate">{a.title}</span>
                  </button>
                ))}

                {items.length > 2 && (
                  <p className="px-1 text-[11px] font-medium text-text-tertiary">
                    +{items.length - 2} autre{items.length - 2 > 1 ? "s" : ""}
                  </p>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

/* =====================================================
   7. PAGE CALENDRIER
===================================================== */

export default function CalendarPage() {
  const [activities, setActivities] = useState<CalendarActivity[]>([]);
  const [params] = useSearchParams();
  const requestedWeek = params.get("week") ?? undefined;
  const currentUser = useSession((state) => state.user);
  const [automatic, setAutomatic] = useState(Boolean(requestedWeek));
  const [prospects, setProspects] = useState<Prospect[]>([]);
  const [loading, setLoading] = useState(true);
  const [pageError, setPageError] = useState("");
  const [mutating, setMutating] = useState(false);
  const sequence = useRef(0);
  const team = Array.from(
    new Set([currentUser?.name ?? "", ...activities.map((a) => a.assignedTo)]),
  ).filter(Boolean);
  const [currentDate, setCurrentDate] = useState(() =>
    requestedWeek && /^\d{4}-\d{2}-\d{2}$/.test(requestedWeek)
      ? parseDateString(requestedWeek)
      : parseDateString(dateOffset(0)),
  );
  const [view, setView] = useState<CalendarView>("mois");

  // Filtres
  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState<ActivityType | "tous">("tous");
  const [statusFilter, setStatusFilter] = useState<ActivityStatus | "tous">(
    "tous",
  );
  const [userFilter, setUserFilter] = useState("tous");
  const [showMoreFilters, setShowMoreFilters] = useState(false);

  // Fenêtres
  const [showModal, setShowModal] = useState(false);
  const [editing, setEditing] = useState<CalendarActivity | null>(null);
  const [viewing, setViewing] = useState<CalendarActivity | null>(null);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [form, setForm] = useState<ActivityForm>(INITIAL_FORM);
  const [formError, setFormError] = useState("");

  const monthKey = `${currentDate.getFullYear()}-${currentDate.getMonth()}`;
  const load = useCallback(async () => {
    const request = ++sequence.current;
    try {
      const [year, month] = monthKey.split("-").map(Number);
      const from = toDateString(addDays(new Date(year, month, 1), -7));
      const to = toDateString(addDays(new Date(year, month + 1, 0), 7));
      const [rows, contacts] = await Promise.all([
        calendarApi.list(from, to),
        prospectService.getAll(),
      ]);
      if (request !== sequence.current) return;
      setActivities(rows.map(toActivity));
      setProspects(contacts);
      setPageError("");
    } catch (e) {
      if (request === sequence.current)
        setPageError(
          e instanceof Error ? e.message : "Calendrier indisponible",
        );
    } finally {
      if (request === sequence.current) setLoading(false);
    }
  }, [monthKey]);
  useEffect(() => {
    void load();
    const refresh = () => void load();
    window.addEventListener("imofast:synced", refresh);
    return () => {
      sequence.current++;
      window.removeEventListener("imofast:synced", refresh);
    };
  }, [load]);

  const today = dateOffset(0);
  const selectedDate = toDateString(currentDate);

  /* ---------- Données filtrées ---------- */

  const filteredActivities = useMemo(() => {
    const query = search.trim().toLowerCase();

    return activities
      .filter((a) => {
        const matchesSearch =
          !query ||
          [a.title, a.prospect, a.assignedTo, a.location].some((value) =>
            value.toLowerCase().includes(query),
          );

        return (
          matchesSearch &&
          (typeFilter === "tous" || a.type === typeFilter) &&
          (statusFilter === "tous" || a.status === statusFilter) &&
          (userFilter === "tous" || a.assignedTo === userFilter)
        );
      })
      .sort((a, b) =>
        `${a.date} ${a.startTime}`.localeCompare(`${b.date} ${b.startTime}`),
      );
  }, [activities, search, typeFilter, statusFilter, userFilter]);

  const extraFiltersCount =
    (statusFilter !== "tous" ? 1 : 0) + (userFilter !== "tous" ? 1 : 0);

  const hasFilters =
    search.trim() !== "" || typeFilter !== "tous" || extraFiltersCount > 0;

  function resetFilters() {
    setSearch("");
    setTypeFilter("tous");
    setStatusFilter("tous");
    setUserFilter("tous");
  }

  /* ---------- Indicateurs ---------- */

  const summary = [
    {
      label: "Aujourd'hui",
      value: activities.filter((a) => a.date === today).length,
      dot: "bg-primary",
    },
    {
      label: "À venir",
      value: activities.filter(
        (a) =>
          a.date >= today &&
          (a.status === "planifié" || a.status === "confirmé"),
      ).length,
      dot: "bg-success",
    },
    {
      label: "Terminées",
      value: activities.filter((a) => a.status === "terminé").length,
      dot: "bg-text-muted",
    },
    {
      label: "Manquées",
      value: activities.filter((a) => a.status === "manqué").length,
      dot: "bg-warning",
    },
  ];

  /* ---------- Dates affichées ---------- */

  const visibleDates = useMemo(() => {
    if (view === "jour") return [new Date(currentDate)];

    if (view === "semaine") {
      const start = getWeekStart(currentDate);
      return Array.from({ length: 7 }, (_, i) => addDays(start, i));
    }

    // Mois : on affiche toujours des semaines complètes
    const year = currentDate.getFullYear();
    const month = currentDate.getMonth();
    const first = new Date(year, month, 1, 12);
    const start = getWeekStart(first);
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const offset = Math.round((first.getTime() - start.getTime()) / 86400000);
    const total = Math.ceil((offset + daysInMonth) / 7) * 7;

    return Array.from({ length: total }, (_, i) => addDays(start, i));
  }, [currentDate, view]);

  const periodLabel = useMemo(() => {
    if (view === "jour") return formatLongDate(selectedDate);

    if (view === "semaine") {
      const start = getWeekStart(currentDate);
      const end = addDays(start, 6);
      return `${formatShortDate(start)} – ${formatShortDate(end)} ${end.getFullYear()}`;
    }

    return currentDate.toLocaleDateString("fr-FR", {
      month: "long",
      year: "numeric",
    });
  }, [currentDate, view, selectedDate]);

  function navigate(direction: number) {
    const next = new Date(currentDate);

    if (view === "jour") next.setDate(next.getDate() + direction);
    else if (view === "semaine") next.setDate(next.getDate() + direction * 7);
    else {
      next.setDate(1);
      next.setMonth(next.getMonth() + direction);
    }

    setCurrentDate(next);
  }

  const selectedDayActivities = filteredActivities.filter(
    (a) => a.date === selectedDate,
  );

  /* ---------- Actions ---------- */

  function openCreate(date = selectedDate) {
    setEditing(null);
    setForm({ ...INITIAL_FORM, date, assignedTo: currentUser?.name ?? "" });
    setFormError("");
    setShowModal(true);
  }

  function openEdit(activity: CalendarActivity) {
    const { id: _id, ...values } = activity;
    setEditing(activity);
    setForm({ ...values, prospect: activity.prospectId ?? "" });
    setFormError("");
    setShowModal(true);
  }

  function closeForm() {
    setShowModal(false);
    setEditing(null);
  }

  async function saveActivity(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (mutating) return;
    if (!form.title.trim() || !form.prospect)
      return setFormError("Renseigne un titre et choisis un prospect.");
    setMutating(true);
    setFormError("");
    try {
      await calendarApi.save(
        {
          prospectId: form.prospect,
          type: editing?.serverType ?? TYPE_TO_SERVER[form.type],
          title: form.title.trim(),
          date: form.date,
          time: form.startTime,
          duration: form.duration,
          expectedUpdatedAt: editing?.updatedAt,
          mode: form.mode ?? "telephone",
          location: form.location.trim(),
          description: form.description,
        },
        editing?.id,
      );
      setCurrentDate(parseDateString(form.date));
      closeForm();
      await load();
    } catch (e) {
      setFormError(
        e instanceof Error ? e.message : "Enregistrement impossible",
      );
    } finally {
      setMutating(false);
    }
  }
  async function updateStatus(id: string, status: ActivityStatus) {
    if (mutating) return;
    setMutating(true);
    try {
      await calendarApi.status(id, STATUS_TO_SERVER[status]);
      setViewing((prev) => (prev?.id === id ? { ...prev, status } : prev));
      await load();
    } catch (e) {
      setPageError(e instanceof Error ? e.message : "Modification impossible");
    } finally {
      setMutating(false);
    }
  }
  async function removeActivity(id: string) {
    if (mutating) return;
    setMutating(true);
    try {
      await calendarApi.remove(id);
      setDeleteId(null);
      setViewing(null);
      await load();
    } catch (e) {
      setPageError(e instanceof Error ? e.message : "Suppression impossible");
    } finally {
      setMutating(false);
    }
  }

  function selectDay(date: Date) {
    setCurrentDate(date);
  }

  /* ---------- Rendu ---------- */

  return (
    <div className="mx-auto w-full max-w-6xl space-y-8 p-4 md:p-8">
      {/* En-tête */}
      <header className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-text-title">Calendrier</h1>
          <p className="mt-1.5 text-sm text-text-secondary">
            Tes appels, rendez-vous et visites. Horaires du Cameroun (Douala).
          </p>
        </div>

        <button
          type="button"
          onClick={() => openCreate()}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-primary px-5 py-3 text-sm font-semibold text-primary-foreground transition hover:bg-primary-hover"
        >
          <Plus size={18} />
          Nouvelle activité
        </button>
      </header>

      <button
        type="button"
        onClick={() => setAutomatic((v) => !v)}
        className="inline-flex items-center gap-2 rounded-xl border border-primary/30 bg-primary-subtle px-4 py-2.5 text-sm font-semibold text-primary"
      >
        Planifier automatiquement depuis mes objectifs
      </button>
      {automatic && (
        <AutomaticPlanningPanel
          week={requestedWeek}
          onClose={() => setAutomatic(false)}
          onApplied={(date) => {
            setCurrentDate(parseDateString(date));
            void load();
          }}
        />
      )}
      {loading && (
        <p role="status" className="text-sm text-text-secondary">
          Chargement du calendrier…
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
      {/* Indicateurs */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {summary.map((item) => (
          <div
            key={item.label}
            className="rounded-2xl border border-border bg-surface p-5"
          >
            <p className="flex items-center gap-2 text-sm text-text-secondary">
              <span className={`size-2 rounded-full ${item.dot}`} />
              {item.label}
            </p>
            <p className="mt-2 text-3xl font-bold tabular-nums text-text-title">
              {item.value}
            </p>
          </div>
        ))}
      </div>

      {/* Calendrier */}
      <section className="overflow-hidden rounded-2xl border border-border bg-surface">
        {/* Barre du haut : période, navigation, vue */}
        <div className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => navigate(-1)}
              aria-label="Période précédente"
              className="flex size-9 items-center justify-center rounded-lg border border-border text-text-secondary transition hover:bg-background-hover"
            >
              <ChevronLeft size={18} />
            </button>
            <button
              type="button"
              onClick={() => navigate(1)}
              aria-label="Période suivante"
              className="flex size-9 items-center justify-center rounded-lg border border-border text-text-secondary transition hover:bg-background-hover"
            >
              <ChevronRight size={18} />
            </button>

            <h2 className="ml-2 text-lg font-bold capitalize text-text-title">
              {periodLabel}
            </h2>
          </div>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setCurrentDate(new Date())}
              className="rounded-lg border border-border px-3.5 py-2 text-xs font-semibold text-text-secondary transition hover:bg-background-hover"
            >
              Aujourd'hui
            </button>
            <Segmented options={VIEW_OPTIONS} value={view} onChange={setView} />
          </div>
        </div>

        {/* Filtres */}
        <div className="space-y-3 border-t border-divider px-5 py-4">
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
            <div className="relative lg:w-72">
              <Search
                size={16}
                className="absolute left-3.5 top-1/2 -translate-y-1/2 text-text-muted"
              />
              <input
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Rechercher un prospect, un lieu…"
                className={`${inputClass} pl-10`}
              />
            </div>

            <div className="flex flex-1 flex-wrap items-center gap-2">
              {TYPES.map((type) => {
                const config = TYPE_CONFIG[type];
                const active = typeFilter === type;
                return (
                  <button
                    key={type}
                    type="button"
                    onClick={() => setTypeFilter(active ? "tous" : type)}
                    aria-pressed={active}
                    className={`inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-semibold transition ${
                      active
                        ? "border-primary bg-primary-subtle text-primary-strong"
                        : "border-border text-text-secondary hover:bg-background-hover"
                    }`}
                  >
                    <span className={`size-2 rounded-full ${config.dot}`} />
                    {config.label}
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              onClick={() => setShowMoreFilters((v) => !v)}
              aria-expanded={showMoreFilters}
              className="inline-flex items-center justify-center gap-2 rounded-lg border border-border px-3 py-2 text-xs font-semibold text-text-secondary transition hover:bg-background-hover"
            >
              <SlidersHorizontal size={14} />
              Filtres
              {extraFiltersCount > 0 && (
                <span className="flex size-4 items-center justify-center rounded-full bg-primary text-[10px] text-primary-foreground">
                  {extraFiltersCount}
                </span>
              )}
            </button>
          </div>

          {showMoreFilters && (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:max-w-xl">
              <select
                value={statusFilter}
                onChange={(event) =>
                  setStatusFilter(event.target.value as ActivityStatus | "tous")
                }
                className={inputClass}
                aria-label="Filtrer par statut"
              >
                <option value="tous">Tous les statuts</option>
                {STATUSES.map((status) => (
                  <option key={status} value={status}>
                    {STATUS_CONFIG[status].label}
                  </option>
                ))}
              </select>

              <select
                value={userFilter}
                onChange={(event) => setUserFilter(event.target.value)}
                className={inputClass}
                aria-label="Filtrer par responsable"
              >
                <option value="tous">Tous les responsables</option>
                {team.map((user) => (
                  <option key={user} value={user}>
                    {user}
                  </option>
                ))}
              </select>
            </div>
          )}

          {hasFilters && (
            <p className="text-xs text-text-tertiary">
              {filteredActivities.length} activité
              {filteredActivities.length > 1 ? "s" : ""} trouvée
              {filteredActivities.length > 1 ? "s" : ""} ·{" "}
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

        {/* Vues */}
        <div className="border-t border-divider">
          {view === "jour" && (
            <DayView
              date={currentDate}
              activities={filteredActivities}
              onView={setViewing}
              onEdit={openEdit}
              onDelete={setDeleteId}
            />
          )}

          {view === "semaine" && (
            <WeekView
              dates={visibleDates}
              activities={filteredActivities}
              selected={selectedDate}
              today={today}
              onSelect={selectDay}
              onView={setViewing}
            />
          )}

          {view === "mois" && (
            <MonthView
              dates={visibleDates}
              month={currentDate.getMonth()}
              activities={filteredActivities}
              selected={selectedDate}
              today={today}
              onSelect={selectDay}
              onView={setViewing}
            />
          )}
        </div>
      </section>

      {/* Journée sélectionnée (mois et semaine) */}
      {view !== "jour" && (
        <section>
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-bold capitalize text-text-title">
                {selectedDate === today
                  ? "Aujourd'hui"
                  : formatLongDate(selectedDate)}
              </h2>
              <p className="mt-1 text-sm text-text-secondary">
                {selectedDayActivities.length === 0
                  ? "Rien de prévu ce jour-là."
                  : `${selectedDayActivities.length} activité${selectedDayActivities.length > 1 ? "s" : ""} prévue${selectedDayActivities.length > 1 ? "s" : ""}.`}
              </p>
            </div>

            <button
              type="button"
              onClick={() => openCreate(selectedDate)}
              className="inline-flex items-center gap-2 rounded-lg border border-border px-4 py-2 text-sm font-semibold text-text-title transition hover:bg-background-hover"
            >
              <Plus size={16} />
              Ajouter ce jour
            </button>
          </div>

          {selectedDayActivities.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-border bg-surface px-5 py-12 text-center">
              <CalendarDays size={28} className="mx-auto text-text-muted" />
              <p className="mt-3 text-sm text-text-secondary">
                Clique sur « Ajouter ce jour » pour planifier une activité.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {selectedDayActivities.map((activity) => (
                <ActivityRow
                  key={activity.id}
                  activity={activity}
                  onView={() => setViewing(activity)}
                  onEdit={() => openEdit(activity)}
                  onDelete={() => setDeleteId(activity.id)}
                />
              ))}
            </div>
          )}
        </section>
      )}

      <p className="text-center text-xs text-text-muted">
        Données de démonstration : les modifications restent locales pour le
        moment.
      </p>

      {/* ============ Formulaire ============ */}
      {showModal && (
        <Modal onClose={closeForm} maxWidth="max-w-2xl">
          <ModalHeader
            title={editing ? "Modifier l'activité" : "Nouvelle activité"}
            subtitle="Renseigne l'essentiel, tu pourras compléter plus tard."
            onClose={closeForm}
          />

          <form onSubmit={saveActivity} className="space-y-6 p-6">
            {/* Type */}
            <div>
              <p className="mb-2 text-xs font-semibold text-text-secondary">
                Type d'activité
              </p>
              <div className="flex flex-wrap gap-2">
                {TYPES.map((type) => {
                  const config = TYPE_CONFIG[type];
                  const Icon = config.icon;
                  const active = form.type === type;
                  return (
                    <button
                      key={type}
                      type="button"
                      disabled={Boolean(editing)}
                      onClick={() => setForm({ ...form, type })}
                      aria-pressed={active}
                      className={`inline-flex items-center gap-2 rounded-full border px-3.5 py-2 text-xs font-semibold transition ${
                        active
                          ? "border-primary bg-primary-subtle text-primary-strong"
                          : "border-border text-text-secondary hover:bg-background-hover"
                      }`}
                    >
                      <Icon size={14} />
                      {config.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Field label="Titre" full>
                <input
                  autoFocus
                  value={form.title}
                  onChange={(event) =>
                    setForm({ ...form, title: event.target.value })
                  }
                  placeholder="Ex. Visite d'un appartement"
                  className={inputClass}
                />
              </Field>

              <Field label="Date">
                <input
                  type="date"
                  value={form.date}
                  onChange={(event) =>
                    setForm({ ...form, date: event.target.value })
                  }
                  className={inputClass}
                />
              </Field>

              <Field label="Heure">
                <input
                  type="time"
                  value={form.startTime}
                  onChange={(event) =>
                    setForm({ ...form, startTime: event.target.value })
                  }
                  className={inputClass}
                />
              </Field>

              <Field label="Durée" full>
                <div className="flex flex-wrap gap-2">
                  {DURATIONS.map((minutes) => {
                    const active = form.duration === minutes;
                    return (
                      <button
                        key={minutes}
                        type="button"
                        onClick={() => setForm({ ...form, duration: minutes })}
                        aria-pressed={active}
                        className={`rounded-lg border px-3 py-1.5 text-xs font-semibold tabular-nums transition ${
                          active
                            ? "border-primary bg-primary-subtle text-primary-strong"
                            : "border-border text-text-secondary hover:bg-background-hover"
                        }`}
                      >
                        {minutes} min
                      </button>
                    );
                  })}
                </div>
              </Field>

              <Field label="Prospect">
                <select
                  value={form.prospect}
                  disabled={Boolean(editing)}
                  onChange={(event) =>
                    setForm({ ...form, prospect: event.target.value })
                  }
                  className={inputClass}
                  required
                >
                  <option value="">Choisir un prospect</option>
                  {prospects.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.nomAgence || `${p.prenom} ${p.nom}`.trim()}
                    </option>
                  ))}
                </select>
              </Field>
              <Field label="Responsable">
                <input
                  value={form.assignedTo || currentUser?.name || ""}
                  readOnly
                  className={inputClass}
                />
              </Field>

              {form.type === "rendez-vous" && (
                <Field label="Mode du rendez-vous" full>
                  <select
                    className={inputClass}
                    value={form.mode ?? "telephone"}
                    onChange={(event) =>
                      setForm({
                        ...form,
                        mode: event.target.value as
                          "telephone" | "visio" | "presentiel",
                      })
                    }
                  >
                    <option value="telephone">Téléphone</option>
                    <option value="visio">Visioconférence</option>
                    <option value="presentiel">En personne</option>
                  </select>
                </Field>
              )}
              <Field label="Lieu" full>
                <input
                  value={form.location}
                  onChange={(event) =>
                    setForm({ ...form, location: event.target.value })
                  }
                  placeholder="Ex. Odza, Yaoundé"
                  className={inputClass}
                />
              </Field>

              <Field label="Notes (facultatif)" full>
                <textarea
                  rows={3}
                  value={form.description}
                  onChange={(event) =>
                    setForm({ ...form, description: event.target.value })
                  }
                  placeholder="Informations utiles pour cette activité"
                  className={`${inputClass} resize-none`}
                />
              </Field>
            </div>

            {formError && (
              <p
                role="alert"
                className="rounded-lg bg-error-subtle px-3 py-2 text-xs font-medium text-error-text"
              >
                {formError}
              </p>
            )}

            <div className="flex gap-3">
              <button
                type="button"
                onClick={closeForm}
                className="flex-1 rounded-xl border border-border px-4 py-3 text-sm font-semibold text-text-secondary transition hover:bg-background-hover"
              >
                Annuler
              </button>
              <button
                type="submit"
                disabled={mutating}
                className="inline-flex flex-[2] items-center justify-center gap-2 rounded-xl bg-primary px-4 py-3 text-sm font-semibold text-primary-foreground transition hover:bg-primary-hover"
              >
                <Check size={16} />
                {editing ? "Enregistrer" : "Créer l'activité"}
              </button>
            </div>
          </form>
        </Modal>
      )}

      {/* ============ Détail ============ */}
      {viewing && (
        <Modal onClose={() => setViewing(null)}>
          <div className="flex items-start justify-between gap-4 p-6 pb-4">
            <div className="flex items-start gap-4">
              <TypeIcon type={viewing.type} />
              <div>
                <h2 className="text-lg font-bold text-text-title">
                  {viewing.title}
                </h2>
                <div className="mt-2">
                  <StatusBadge status={viewing.status} />
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setViewing(null)}
              aria-label="Fermer"
              className="flex size-9 shrink-0 items-center justify-center rounded-lg text-text-secondary transition hover:bg-background-hover"
            >
              <X size={18} />
            </button>
          </div>

          <div className="space-y-6 p-6 pt-2">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Detail
                icon={<CalendarDays size={17} />}
                label="Date"
                value={formatLongDate(viewing.date)}
              />
              <Detail
                icon={<Clock size={17} />}
                label="Horaire"
                value={`${viewing.startTime} · ${viewing.duration} minutes`}
              />
              <Detail
                icon={<User size={17} />}
                label="Prospect"
                value={viewing.prospect}
              />
              <Detail
                icon={<User size={17} />}
                label="Responsable"
                value={viewing.assignedTo}
              />
              <Detail
                icon={<MapPin size={17} />}
                label="Lieu"
                value={viewing.location}
              />
            </div>

            <div className="rounded-xl bg-background p-4">
              <p className="mb-1 text-xs text-text-tertiary">Notes</p>
              <p className="text-sm text-text-title">
                {viewing.description || "Aucune note."}
              </p>
            </div>

            {viewing.prospectId && (
              <Link
                to={`/prospects/${viewing.prospectId}`}
                className="inline-flex rounded-lg bg-primary-subtle px-3 py-2 text-sm font-semibold text-primary"
              >
                Ouvrir la fiche et renseigner le compte rendu
              </Link>
            )}
            {viewing.automaticPlanId && (
              <p className="text-xs text-text-secondary">
                Créneau proposé depuis les objectifs hebdomadaires. À confirmer
                avec le prospect.
              </p>
            )}
            {pageError && (
              <p role="alert" className="text-sm text-error">
                {pageError}
              </p>
            )}
            {/* Statut rapide */}
            <div>
              <p className="mb-2 text-xs font-semibold text-text-secondary">
                Statut
              </p>
              <div className="flex flex-wrap gap-2">
                {STATUSES.map((status) => {
                  const active = viewing.status === status;
                  return (
                    <button
                      key={status}
                      type="button"
                      disabled={mutating}
                      onClick={() => void updateStatus(viewing.id, status)}
                      aria-pressed={active}
                      className={`rounded-lg border px-3 py-1.5 text-xs font-semibold transition ${
                        active
                          ? "border-primary bg-primary-subtle text-primary-strong"
                          : "border-border text-text-secondary hover:bg-background-hover"
                      }`}
                    >
                      {STATUS_CONFIG[status].label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => {
                  openEdit(viewing);
                  setViewing(null);
                }}
                className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-primary px-4 py-3 text-sm font-semibold text-primary-foreground transition hover:bg-primary-hover"
              >
                <Pencil size={16} />
                Modifier
              </button>

              <button
                type="button"
                onClick={() => setDeleteId(viewing.id)}
                aria-label="Supprimer"
                className="rounded-xl border border-border px-4 text-error transition hover:bg-error-subtle"
              >
                <Trash2 size={17} />
              </button>
            </div>
          </div>
        </Modal>
      )}

      {/* ============ Confirmation de suppression ============ */}
      {deleteId && (
        <Modal
          onClose={() => setDeleteId(null)}
          maxWidth="max-w-sm"
          layer="z-[60]"
        >
          <div className="p-6">
            <div className="mb-4 flex size-11 items-center justify-center rounded-full bg-error-subtle text-error">
              <AlertCircle size={22} />
            </div>

            <h3 className="text-lg font-bold text-text-title">
              Supprimer cette activité ?
            </h3>
            <p className="mt-2 text-sm text-text-secondary">
              Elle sera retirée du calendrier. Cette action est définitive.
            </p>

            <div className="mt-6 flex gap-3">
              <button
                type="button"
                onClick={() => setDeleteId(null)}
                className="flex-1 rounded-xl border border-border py-2.5 text-sm font-semibold text-text-secondary transition hover:bg-background-hover"
              >
                Annuler
              </button>
              <button
                type="button"
                disabled={mutating}
                onClick={() => void removeActivity(deleteId)}
                className="flex-1 rounded-xl bg-error py-2.5 text-sm font-semibold text-error-foreground transition hover:bg-error-hover"
              >
                Supprimer
              </button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
}
