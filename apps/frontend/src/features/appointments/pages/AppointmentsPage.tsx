import { businessDateOffset } from "../../../services/business-time";
import { Link } from "react-router-dom";
import { useSession } from "../../../store/auth.store";
import prospectService from "../../../services/prospect.service";
import type { Prospect } from "../../../types/prospects";
import {
  trackingApi,
  type TrackedAppointment,
} from "../../../services/contact-tracking.service";

import {
  useMemo,
  useState,
  useEffect,
  useCallback,
  useRef,
  type FormEvent,
} from "react";
import {
  CalendarDays,
  Plus,
  Search,
  Clock,
  MapPin,
  User,
  Phone,
  Video,
  Pencil,
  Trash2,
  X,
  Check,
  ChevronLeft,
  ChevronRight,
  CalendarCheck,
  CalendarX,
  AlertCircle,
  Filter,
  Eye,
} from "lucide-react";

type AppointmentStatus =
  "planifié" | "confirmé" | "terminé" | "manqué" | "annulé";

type AppointmentType = "physique" | "visioconférence" | "telephone";

interface Appointment {
  prospectId: string;
  userId: string;
  updatedAt: string;
  report: string;
  title?: string;
  id: string;
  prospect: string;
  phone: string;
  assignedTo: string;
  date: string;
  time: string;
  duration: number;
  type: AppointmentType;
  location: string;
  objective: string;
  notes: string;
  status: AppointmentStatus;
}

const dateOffset = businessDateOffset;

const TYPE_LABEL: Record<AppointmentType, string> = {
  physique: "Présentiel",
  visioconférence: "Visioconférence",
  telephone: "Téléphone",
};
const STATUS_FROM_SERVER: Record<string, AppointmentStatus> = {
  scheduled: "planifié",
  confirmed: "confirmé",
  completed: "terminé",
  missed: "manqué",
  cancelled: "annulé",
};
const STATUS_TO_SERVER: Record<AppointmentStatus, string> = {
  planifié: "scheduled",
  confirmé: "confirmed",
  terminé: "completed",
  manqué: "missed",
  annulé: "cancelled",
};
const typeToServer: Record<AppointmentType, string> = {
  physique: "physical",
  visioconférence: "video",
  telephone: "phone",
};
const inputClass =
  "w-full rounded-xl border border-border bg-background px-3 py-2.5 text-sm text-text-title outline-none focus:border-primary";
function fromServer(a: TrackedAppointment): Appointment {
  return {
    id: a.id,
    prospectId: a.prospectId,
    userId: a.userId,
    updatedAt: a.updatedAt,
    title: a.title,
    prospect: a.prospectName,
    phone: a.phone,
    assignedTo: a.userName,
    date: a.date.slice(0, 10),
    time: a.time,
    duration: a.duration,
    type:
      a.type === "phone"
        ? "telephone"
        : a.type === "video"
          ? "visioconférence"
          : "physique",
    location: a.location,
    objective: a.objective,
    notes: a.additionalInfo,
    report: a.report ?? "",
    status: STATUS_FROM_SERVER[a.status],
  };
}

const statusConfig: Record<
  AppointmentStatus,
  { label: string; className: string }
> = {
  planifié: {
    label: "Planifié",
    className: "bg-primary/10 text-primary",
  },
  confirmé: {
    label: "Confirmé",
    className: "bg-success/10 text-success",
  },
  terminé: {
    label: "Terminé",
    className: "bg-surface text-text-secondary",
  },
  manqué: {
    label: "Manqué",
    className: "bg-warning/10 text-warning",
  },
  annulé: {
    label: "Annulé",
    className: "bg-red-500/10 text-red-500",
  },
};

const formatDate = (date: string) =>
  new Date(`${date}T12:00:00`).toLocaleDateString("fr-FR", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });

const formatShortDate = (date: string) =>
  new Date(`${date}T12:00:00`).toLocaleDateString("fr-FR", {
    day: "2-digit",
    month: "short",
  });

const getToday = () => dateOffset(0);

const initialForm = {
  prospect: "",
  phone: "",
  assignedTo: "",
  date: getToday(),
  time: "09:00",
  duration: 30,
  type: "physique" as AppointmentType,
  location: "",
  objective: "",
  notes: "",
  report: "",
  status: "planifié" as AppointmentStatus,
};

export default function AppointmentsPage() {
  const [appointments, setAppointments] = useState<Appointment[]>([]);

  const currentUser = useSession((state) => state.user);
  const canDelete = Boolean(currentUser && currentUser.role !== "agent");
  const [prospects, setProspects] = useState<Prospect[]>([]);
  const [loading, setLoading] = useState(true),
    [pageError, setPageError] = useState(""),
    [formError, setFormError] = useState(""),
    [busy, setBusy] = useState(false);
  const generation = useRef(0);
  const load = useCallback(async () => {
    const request = ++generation.current;
    try {
      const [rows, contacts] = await Promise.all([
        trackingApi.appointments(),
        prospectService.getAll(),
      ]);
      if (request !== generation.current) return;
      const mapped = rows.map(fromServer);
      setAppointments(mapped);
      setProspects(contacts);
      setViewing((prev) =>
        prev ? (mapped.find((a) => a.id === prev.id) ?? null) : null,
      );
      setPageError("");
    } catch (e) {
      if (request === generation.current)
        setPageError(
          e instanceof Error ? e.message : "Rendez-vous indisponibles",
        );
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

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("tous");
  const [typeFilter, setTypeFilter] = useState("tous");
  const [selectedDate, setSelectedDate] = useState(getToday());
  const [showModal, setShowModal] = useState(false);
  const [editing, setEditing] = useState<Appointment | null>(null);
  const [viewing, setViewing] = useState<Appointment | null>(null);
  const [form, setForm] = useState(initialForm);
  const [showDelete, setShowDelete] = useState<string | null>(null);

  const todayAppointments = appointments.filter(
    (item) => item.date === getToday() && item.status !== "annulé",
  );

  const upcomingAppointments = appointments.filter(
    (item) =>
      item.date >= getToday() && ["planifié", "confirmé"].includes(item.status),
  );

  const completedAppointments = appointments.filter(
    (item) => item.status === "terminé",
  );

  const missedAppointments = appointments.filter(
    (item) => item.status === "manqué",
  );

  const filteredAppointments = useMemo(() => {
    return appointments
      .filter((item) => {
        const query = search.toLowerCase();

        const matchesSearch =
          item.prospect.toLowerCase().includes(query) ||
          item.phone.toLowerCase().includes(query) ||
          item.assignedTo.toLowerCase().includes(query) ||
          item.objective.toLowerCase().includes(query) ||
          item.location.toLowerCase().includes(query);

        const matchesStatus =
          statusFilter === "tous" || item.status === statusFilter;

        const matchesType = typeFilter === "tous" || item.type === typeFilter;

        return matchesSearch && matchesStatus && matchesType;
      })
      .sort((a, b) =>
        `${a.date} ${a.time}`.localeCompare(`${b.date} ${b.time}`),
      );
  }, [appointments, search, statusFilter, typeFilter]);

  const selectedDateAppointments = filteredAppointments.filter(
    (item) => item.date === selectedDate,
  );

  const openCreateModal = () => {
    setEditing(null);
    setFormError("");
    setForm({
      ...initialForm,
      date: selectedDate,
      assignedTo: currentUser?.name ?? "",
    });
    setShowModal(true);
  };

  const openEditModal = (appointment: Appointment) => {
    setEditing(appointment);
    setFormError("");
    setForm({
      prospect: appointment.prospectId,
      phone: appointment.phone,
      assignedTo: appointment.assignedTo,
      date: appointment.date,
      time: appointment.time,
      duration: appointment.duration,
      type: appointment.type,
      location: appointment.location,
      objective: appointment.objective,
      notes: appointment.notes,
      report: appointment.report,
      status: appointment.status,
    });
    setShowModal(true);
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (busy) return;
    if (!form.prospect || !form.objective.trim())
      return setFormError("Choisis un prospect et renseigne l’objectif.");
    setBusy(true);
    setFormError("");
    try {
      const body = {
        title: editing?.title || form.objective.trim(),
        date: form.date,
        time: form.time,
        duration: form.duration,
        type: typeToServer[form.type],
        location: form.location.trim(),
        objective: form.objective.trim(),
        additionalInfo: form.notes,
        status: STATUS_TO_SERVER[form.status],
      };
      await trackingApi.saveAppointment(
        editing
          ? {
              ...body,
              report: form.report,
              expectedUpdatedAt: editing.updatedAt,
            }
          : { ...body, prospectId: form.prospect },
        editing?.id,
      );
      setSelectedDate(form.date);
      setShowModal(false);
      setEditing(null);
      setForm(initialForm);
      await load();
    } catch (e) {
      setFormError(
        e instanceof Error ? e.message : "Enregistrement impossible",
      );
    } finally {
      setBusy(false);
    }
  };
  const updateStatus = async (id: string, status: AppointmentStatus) => {
    if (busy) return;
    setBusy(true);
    const original = appointments.find((a) => a.id === id);
    try {
      await trackingApi.appointmentStatus(
        id,
        STATUS_TO_SERVER[status],
        original?.updatedAt,
      );
      await load();
    } catch (e) {
      setPageError(
        e instanceof Error ? e.message : "Changement de statut impossible",
      );
    } finally {
      setBusy(false);
    }
  };
  const deleteAppointment = async (id: string) => {
    if (busy || !canDelete) return;
    setBusy(true);
    try {
      await trackingApi.removeAppointment(id);
      setShowDelete(null);
      setViewing(null);
      await load();
    } catch (e) {
      setPageError(e instanceof Error ? e.message : "Suppression impossible");
    } finally {
      setBusy(false);
    }
  };

  const changeDate = (days: number) => {
    const date = new Date(`${selectedDate}T12:00:00`);
    date.setDate(date.getDate() + days);

    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");

    setSelectedDate(`${year}-${month}-${day}`);
  };

  return (
    <div className="min-h-screen bg-background p-4 md:p-6 space-y-6">
      {loading && (
        <p role="status" className="text-sm text-text-secondary">
          Chargement des rendez-vous…
        </p>
      )}
      {pageError && (
        <p
          role="alert"
          className="rounded-xl bg-red-500/10 p-3 text-sm text-red-600"
        >
          {pageError}
        </p>
      )}

      {/* HEADER */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-primary mb-2">
            <CalendarDays size={20} />
            <span className="text-sm font-medium">Gestion commerciale</span>
          </div>

          <h1 className="text-2xl font-bold text-text-title">Rendez-vous</h1>

          <p className="text-sm text-text-secondary mt-1">
            Organisez et suivez vos rendez-vous avec vos prospects.
          </p>
        </div>

        <button
          onClick={openCreateModal}
          className="flex items-center justify-center gap-2 rounded-xl bg-primary px-5 py-3 text-primary-foreground font-medium hover:opacity-90 transition"
        >
          <Plus size={18} />
          Nouveau rendez-vous
        </button>
      </div>

      {/* INDICATEURS */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <StatCard
          title="Aujourd'hui"
          value={todayAppointments.length}
          description="Rendez-vous prévus"
          icon={<CalendarDays size={21} />}
          color="primary"
        />

        <StatCard
          title="À venir"
          value={upcomingAppointments.length}
          description="Planifiés et confirmés"
          icon={<CalendarCheck size={21} />}
          color="success"
        />

        <StatCard
          title="Terminés"
          value={completedAppointments.length}
          description="Rendez-vous réalisés"
          icon={<Check size={21} />}
          color="neutral"
        />

        <StatCard
          title="Manqués"
          value={missedAppointments.length}
          description="Rendez-vous non honorés"
          icon={<CalendarX size={21} />}
          color="warning"
        />
      </div>

      {/* RENDEZ-VOUS DU JOUR */}
      <section className="rounded-2xl border border-border bg-surface p-5">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-5">
          <div>
            <h2 className="font-semibold text-text-title">
              Planning journalier
            </h2>
            <p className="text-sm text-text-secondary mt-1 capitalize">
              {formatDate(selectedDate)}
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => changeDate(-1)}
              className="p-2 rounded-lg border border-border hover:bg-background"
              aria-label="Jour précédent"
            >
              <ChevronLeft size={18} />
            </button>

            <button
              onClick={() => setSelectedDate(getToday())}
              className="px-3 py-2 text-sm rounded-lg border border-border hover:bg-background"
            >
              Aujourd'hui
            </button>

            <button
              onClick={() => changeDate(1)}
              className="p-2 rounded-lg border border-border hover:bg-background"
              aria-label="Jour suivant"
            >
              <ChevronRight size={18} />
            </button>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row gap-3 mb-5">
          <input
            type="date"
            value={selectedDate}
            onChange={(event) => setSelectedDate(event.target.value)}
            className="rounded-lg border border-border bg-background px-3 py-2 text-sm text-text-title outline-none focus:border-primary"
          />

          <span className="text-sm text-text-secondary self-center">
            {selectedDateAppointments.length} rendez-vous pour cette journée
          </span>
        </div>

        {selectedDateAppointments.length === 0 ? (
          <div className="py-10 text-center">
            <CalendarDays
              size={35}
              className="mx-auto text-text-tertiary mb-3"
            />
            <p className="font-medium text-text-title">
              Aucun rendez-vous prévu
            </p>
            <p className="text-sm text-text-secondary mt-1">
              Aucun rendez-vous ne correspond à cette journée et aux filtres
              actifs.
            </p>
            <button
              onClick={openCreateModal}
              className="mt-4 text-sm font-medium text-primary hover:underline"
            >
              Programmer un rendez-vous
            </button>
          </div>
        ) : (
          <div className="space-y-3">
            {selectedDateAppointments.map((appointment) => (
              <AppointmentCard
                key={appointment.id}
                appointment={appointment}
                onView={() => setViewing(appointment)}
                onEdit={() => openEditModal(appointment)}
                onDelete={
                  canDelete ? () => setShowDelete(appointment.id) : undefined
                }
              />
            ))}
          </div>
        )}
      </section>

      {/* LISTE DES RENDEZ-VOUS */}
      <section className="rounded-2xl border border-border bg-surface p-5">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 mb-5">
          <div>
            <h2 className="font-semibold text-text-title">
              Tous les rendez-vous
            </h2>
            <p className="text-sm text-text-secondary mt-1">
              Consultez et gérez l'ensemble de vos rendez-vous.
            </p>
          </div>

          <div className="flex flex-col sm:flex-row gap-2">
            <div className="relative">
              <Search
                size={17}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-text-tertiary"
              />
              <input
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Rechercher..."
                className="w-full sm:w-56 pl-9 pr-3 py-2.5 rounded-lg border border-border bg-background text-sm outline-none focus:border-primary"
              />
            </div>

            <select
              value={statusFilter}
              onChange={(event) => setStatusFilter(event.target.value)}
              className="rounded-lg border border-border bg-background px-3 py-2.5 text-sm outline-none"
            >
              <option value="tous">Tous les statuts</option>
              <option value="planifié">Planifiés</option>
              <option value="confirmé">Confirmés</option>
              <option value="terminé">Terminés</option>
              <option value="manqué">Manqués</option>
              <option value="annulé">Annulés</option>
            </select>

            <select
              value={typeFilter}
              onChange={(event) => setTypeFilter(event.target.value)}
              className="rounded-lg border border-border bg-background px-3 py-2.5 text-sm outline-none"
            >
              <option value="tous">Tous les types</option>
              <option value="telephone">Téléphone</option>
              <option value="physique">Présentiel</option>
              <option value="visioconférence">Visioconférence</option>
            </select>
          </div>
        </div>

        {filteredAppointments.length === 0 ? (
          <div className="py-12 text-center text-text-secondary">
            <Filter size={30} className="mx-auto mb-3 text-text-tertiary" />
            Aucun rendez-vous trouvé.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left min-w-[760px]">
              <thead>
                <tr className="border-b border-border text-text-secondary">
                  <th className="font-medium py-3 px-3">Prospect</th>
                  <th className="font-medium py-3 px-3">Date et heure</th>
                  <th className="font-medium py-3 px-3">Type</th>
                  <th className="font-medium py-3 px-3">Responsable</th>
                  <th className="font-medium py-3 px-3">Statut</th>
                  <th className="font-medium py-3 px-3 text-right">Actions</th>
                </tr>
              </thead>

              <tbody>
                {filteredAppointments.map((appointment) => (
                  <tr
                    key={appointment.id}
                    className="border-b border-border last:border-0 hover:bg-background/70 transition"
                  >
                    <td className="py-4 px-3">
                      <p className="font-medium text-text-title">
                        {appointment.prospect}
                      </p>
                      <p className="text-xs text-text-secondary mt-1">
                        {appointment.objective}
                      </p>
                    </td>

                    <td className="py-4 px-3">
                      <p className="text-text-title">
                        {formatShortDate(appointment.date)}
                      </p>
                      <p className="text-xs text-text-secondary mt-1">
                        {appointment.time} · {appointment.duration} min
                      </p>
                    </td>

                    <td className="py-4 px-3">
                      <span className="flex items-center gap-2 text-text-secondary">
                        {appointment.type === "physique" ? (
                          <MapPin size={15} />
                        ) : appointment.type === "telephone" ? (
                          <Phone size={15} />
                        ) : (
                          <Video size={15} />
                        )}
                        {TYPE_LABEL[appointment.type]}
                      </span>
                    </td>

                    <td className="py-4 px-3 text-text-secondary">
                      {appointment.assignedTo}
                    </td>

                    <td className="py-4 px-3">
                      <StatusBadge status={appointment.status} />
                    </td>

                    <td className="py-4 px-3">
                      <div className="flex items-center justify-end gap-1">
                        <ActionButton
                          label="Consulter"
                          onClick={() => setViewing(appointment)}
                        >
                          <Eye size={16} />
                        </ActionButton>

                        <ActionButton
                          label="Modifier"
                          onClick={() => openEditModal(appointment)}
                        >
                          <Pencil size={16} />
                        </ActionButton>

                        {canDelete && (
                          <ActionButton
                            label="Supprimer"
                            onClick={() => setShowDelete(appointment.id)}
                          >
                            <Trash2 size={16} />
                          </ActionButton>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* MODAL CRÉATION / MODIFICATION */}
      {showModal && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
          <div className="w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-2xl bg-surface border border-border shadow-xl">
            <div className="flex items-center justify-between p-5 border-b border-border">
              <div>
                <h2 className="font-semibold text-lg text-text-title">
                  {editing ? "Modifier le rendez-vous" : "Nouveau rendez-vous"}
                </h2>
                <p className="text-sm text-text-secondary mt-1">
                  Renseignez les informations du rendez-vous.
                </p>
              </div>

              <button
                onClick={() => setShowModal(false)}
                className="p-2 rounded-lg hover:bg-background text-text-secondary"
                aria-label="Fermer"
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-5 space-y-5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <FormField label="Prospect">
                  <select
                    value={form.prospect}
                    disabled={Boolean(editing)}
                    required
                    onChange={(event) => {
                      const p = prospects.find(
                        (p) => p.id === event.target.value,
                      );
                      setForm({
                        ...form,
                        prospect: event.target.value,
                        phone: p?.telephone ?? "",
                      });
                    }}
                    className={inputClass}
                  >
                    <option value="">Choisir un prospect</option>
                    {prospects.map((p) => (
                      <option value={p.id} key={p.id}>
                        {p.nomAgence || `${p.prenom} ${p.nom}`.trim()}
                      </option>
                    ))}
                  </select>
                </FormField>
                <FormField label="Téléphone">
                  <input readOnly value={form.phone} className={inputClass} />
                </FormField>
                <FormField label="Responsable">
                  <input
                    readOnly
                    value={form.assignedTo || currentUser?.name || ""}
                    className={inputClass}
                  />
                </FormField>

                <FormField label="Type de rendez-vous">
                  <select
                    value={form.type}
                    onChange={(event) =>
                      setForm({
                        ...form,
                        type: event.target.value as AppointmentType,
                      })
                    }
                    className={inputClass}
                  >
                    <option value="telephone">Téléphone</option>
                    <option value="physique">Présentiel</option>
                    <option value="visioconférence">Visioconférence</option>
                  </select>
                </FormField>

                <FormField label="Date">
                  <input
                    required
                    type="date"
                    value={form.date}
                    onChange={(event) =>
                      setForm({ ...form, date: event.target.value })
                    }
                    className={inputClass}
                  />
                </FormField>

                <FormField label="Heure">
                  <input
                    required
                    type="time"
                    value={form.time}
                    onChange={(event) =>
                      setForm({ ...form, time: event.target.value })
                    }
                    className={inputClass}
                  />
                </FormField>

                <FormField label="Durée (minutes)">
                  <input
                    required
                    min={15}
                    max={480}
                    type="number"
                    value={form.duration}
                    onChange={(event) =>
                      setForm({
                        ...form,
                        duration: Number(event.target.value),
                      })
                    }
                    className={inputClass}
                  />
                </FormField>

                <FormField label="Lieu / lien">
                  <input
                    required={form.type !== "telephone"}
                    value={form.location}
                    onChange={(event) =>
                      setForm({ ...form, location: event.target.value })
                    }
                    placeholder="Ex : Bastos, Yaoundé"
                    className={inputClass}
                  />
                </FormField>

                <FormField label="Objectif" full>
                  <input
                    required
                    value={form.objective}
                    onChange={(event) =>
                      setForm({ ...form, objective: event.target.value })
                    }
                    placeholder="Objectif du rendez-vous"
                    className={inputClass}
                  />
                </FormField>

                <FormField label="Statut" full>
                  <select
                    value={form.status}
                    onChange={(event) =>
                      setForm({
                        ...form,
                        status: event.target.value as AppointmentStatus,
                      })
                    }
                    className={inputClass}
                  >
                    <option value="planifié">Planifié</option>
                    <option value="confirmé">Confirmé</option>
                    <option value="terminé">Terminé</option>
                    <option value="manqué">Manqué</option>
                    <option value="annulé">Annulé</option>
                  </select>
                </FormField>

                <FormField label="Informations complémentaires" full>
                  <textarea
                    rows={3}
                    value={form.notes}
                    onChange={(event) =>
                      setForm({ ...form, notes: event.target.value })
                    }
                    placeholder="Notes sur le rendez-vous..."
                    className={`${inputClass} resize-none`}
                  />
                </FormField>
              </div>

              {editing && (
                <FormField label="Compte rendu du rendez-vous" full>
                  <textarea
                    rows={4}
                    maxLength={2000}
                    value={form.report}
                    onChange={(event) =>
                      setForm({ ...form, report: event.target.value })
                    }
                    placeholder="Résultats, points abordés et prochaines actions…"
                    className={`${inputClass} resize-none`}
                  />
                </FormField>
              )}
              {editing &&
                (form.date !== editing.date || form.time !== editing.time) && (
                  <p className="text-xs text-text-secondary">
                    Un report remet le rendez-vous à « planifié » pour le
                    reconfirmer.
                  </p>
                )}
              {formError && (
                <p role="alert" className="text-sm text-red-600">
                  {formError}
                </p>
              )}
              <div className="flex justify-end gap-3 pt-3 border-t border-border">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="px-4 py-2.5 rounded-lg border border-border text-text-secondary hover:bg-background"
                >
                  Annuler
                </button>

                <button
                  type="submit"
                  disabled={busy}
                  className="px-5 py-2.5 rounded-lg bg-primary text-primary-foreground font-medium hover:opacity-90"
                >
                  {editing ? "Enregistrer" : "Créer le rendez-vous"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL DÉTAILS */}
      {viewing && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
          <div className="w-full max-w-lg rounded-2xl bg-surface border border-border shadow-xl max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-start p-5 border-b border-border">
              <div>
                <p className="text-xs text-text-secondary mb-1">{viewing.id}</p>
                <h2 className="text-lg font-semibold text-text-title">
                  {viewing.prospect}
                </h2>
                <div className="mt-2">
                  <StatusBadge status={viewing.status} />
                </div>
              </div>

              <button
                onClick={() => setViewing(null)}
                className="p-2 rounded-lg hover:bg-background"
                aria-label="Fermer"
              >
                <X size={19} />
              </button>
            </div>

            <div className="p-5 space-y-4">
              <DetailRow
                icon={<CalendarDays size={17} />}
                label="Date"
                value={formatDate(viewing.date)}
              />
              <DetailRow
                icon={<Clock size={17} />}
                label="Heure et durée"
                value={`${viewing.time} · ${viewing.duration} minutes`}
              />
              <DetailRow
                icon={
                  viewing.type === "physique" ? (
                    <MapPin size={17} />
                  ) : viewing.type === "telephone" ? (
                    <Phone size={17} />
                  ) : (
                    <Video size={17} />
                  )
                }
                label="Type et lieu"
                value={`${TYPE_LABEL[viewing.type]} · ${viewing.location}`}
              />
              <DetailRow
                icon={<Phone size={17} />}
                label="Téléphone"
                value={viewing.phone}
              />
              <DetailRow
                icon={<User size={17} />}
                label="Responsable"
                value={viewing.assignedTo}
              />

              <div className="rounded-xl bg-background p-4">
                <p className="text-xs text-text-secondary mb-1">Objectif</p>
                <p className="text-sm text-text-title font-medium">
                  {viewing.objective}
                </p>
              </div>

              <div className="rounded-xl bg-background p-4">
                <p className="text-xs text-text-secondary mb-1">
                  Informations complémentaires
                </p>
                <p className="text-sm text-text-title">
                  {viewing.notes || "Aucune information complémentaire."}
                </p>
              </div>

              <div className="border-t border-border pt-4">
                <p className="text-sm font-medium text-text-title mb-3">
                  Mettre à jour le statut
                </p>

                <div className="flex flex-wrap gap-2">
                  {(
                    [
                      "planifié",
                      "confirmé",
                      "terminé",
                      "manqué",
                      "annulé",
                    ] as AppointmentStatus[]
                  ).map((status) => (
                    <button
                      key={status}
                      disabled={busy}
                      onClick={() => void updateStatus(viewing.id, status)}
                      className={`px-3 py-2 rounded-lg text-xs border transition ${
                        viewing.status === status
                          ? "border-primary bg-primary/10 text-primary"
                          : "border-border text-text-secondary hover:bg-background"
                      }`}
                    >
                      {statusConfig[status].label}
                    </button>
                  ))}
                </div>
              </div>

              <Link
                className="text-sm font-semibold text-primary underline"
                to={`/prospects/${viewing.prospectId}`}
              >
                Ouvrir la fiche du prospect
              </Link>
              {viewing.report && (
                <div className="rounded-xl bg-background p-4">
                  <h3 className="text-xs font-semibold text-text-secondary">
                    Compte rendu
                  </h3>
                  <p className="mt-2 whitespace-pre-wrap text-sm">
                    {viewing.report}
                  </p>
                </div>
              )}
              {pageError && (
                <p role="alert" className="text-sm text-red-600">
                  {pageError}
                </p>
              )}
              <div className="flex gap-2 pt-2">
                <button
                  onClick={() => {
                    openEditModal(viewing);
                    setViewing(null);
                  }}
                  className="flex-1 flex items-center justify-center gap-2 rounded-lg bg-primary text-primary-foreground py-2.5 font-medium"
                >
                  <Pencil size={16} />
                  Modifier
                </button>

                {canDelete && (
                  <button
                    onClick={() => setShowDelete(viewing.id)}
                    className="px-4 rounded-lg border border-border text-red-500 hover:bg-red-500/10"
                    aria-label="Supprimer le rendez-vous"
                  >
                    <Trash2 size={17} />
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* CONFIRMATION SUPPRESSION */}
      {showDelete && canDelete && (
        <div className="fixed inset-0 z-[60] bg-black/40 flex items-center justify-center p-4">
          <div className="bg-surface rounded-2xl border border-border p-6 w-full max-w-sm shadow-xl">
            <div className="w-11 h-11 rounded-full bg-red-500/10 text-red-500 flex items-center justify-center mb-4">
              <AlertCircle size={22} />
            </div>

            <h3 className="font-semibold text-text-title text-lg">
              Supprimer ce rendez-vous ?
            </h3>
            <p className="text-sm text-text-secondary mt-2">
              Cette opération supprimera le rendez-vous de la liste de
              démonstration.
            </p>

            <div className="flex gap-3 mt-6">
              <button
                onClick={() => setShowDelete(null)}
                className="flex-1 py-2.5 rounded-lg border border-border text-text-secondary"
              >
                Annuler
              </button>
              <button
                onClick={() => deleteAppointment(showDelete)}
                className="flex-1 py-2.5 rounded-lg bg-red-500 text-white font-medium"
              >
                Supprimer
              </button>
            </div>
          </div>
        </div>
      )}

      <p className="text-xs text-text-tertiary text-center">
        Les horaires sont ceux du Cameroun. Les modifications sont conservées
        localement et synchronisées en ligne.
      </p>
    </div>
  );
}

function StatCard({
  title,
  value,
  description,
  icon,
  color,
}: {
  title: string;
  value: number;
  description: string;
  icon: React.ReactNode;
  color: "primary" | "success" | "neutral" | "warning";
}) {
  const colorClasses = {
    primary: "bg-primary/10 text-primary",
    success: "bg-success/10 text-success",
    neutral: "bg-background text-text-secondary",
    warning: "bg-warning/10 text-warning",
  };

  return (
    <div className="rounded-2xl border border-border bg-surface p-5">
      <div className="flex items-center justify-between">
        <div className="text-sm text-text-secondary">{title}</div>
        <div className={`rounded-xl p-2.5 ${colorClasses[color]}`}>{icon}</div>
      </div>

      <div className="mt-3 text-3xl font-bold text-text-title">{value}</div>
      <p className="mt-1 text-xs text-text-secondary">{description}</p>
    </div>
  );
}

function StatusBadge({ status }: { status: AppointmentStatus }) {
  const config = statusConfig[status];

  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-1 text-xs font-medium ${config.className}`}
    >
      {config.label}
    </span>
  );
}

function AppointmentCard({
  appointment,
  onView,
  onEdit,
  onDelete,
}: {
  appointment: Appointment;
  onView: () => void;
  onEdit: () => void;
  onDelete?: () => void;
}) {
  return (
    <div className="flex flex-col md:flex-row md:items-center gap-4 rounded-xl border border-border p-4 hover:border-primary/40 transition">
      <div className="flex items-center gap-4 md:w-28 shrink-0">
        <div className="rounded-xl bg-primary/10 text-primary p-3 text-center min-w-16">
          <p className="text-lg font-bold">{appointment.time}</p>
          <p className="text-[10px]">HEURE</p>
        </div>

        <div className="md:hidden">
          <StatusBadge status={appointment.status} />
        </div>
      </div>

      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2 flex-wrap">
          <h3 className="font-semibold text-text-title">
            {appointment.prospect}
          </h3>
          <span className="hidden md:inline-flex">
            <StatusBadge status={appointment.status} />
          </span>
        </div>

        <p className="text-sm text-text-secondary mt-1">
          {appointment.objective}
        </p>

        <div className="flex flex-wrap gap-x-4 gap-y-2 mt-3 text-xs text-text-secondary">
          <span className="flex items-center gap-1.5">
            {appointment.type === "physique" ? (
              <MapPin size={14} />
            ) : appointment.type === "telephone" ? (
              <Phone size={14} />
            ) : (
              <Video size={14} />
            )}
            {appointment.location}
          </span>

          <span className="flex items-center gap-1.5">
            <Clock size={14} />
            {appointment.duration} min
          </span>

          <span className="flex items-center gap-1.5">
            <User size={14} />
            {appointment.assignedTo}
          </span>
        </div>
      </div>

      <div className="flex items-center gap-2 self-end md:self-center">
        <button
          onClick={onView}
          className="p-2 rounded-lg text-text-secondary hover:bg-background hover:text-primary"
          title="Consulter"
        >
          <Eye size={17} />
        </button>
        <button
          onClick={onEdit}
          className="p-2 rounded-lg text-text-secondary hover:bg-background hover:text-primary"
          title="Modifier"
        >
          <Pencil size={17} />
        </button>
        {onDelete && (
          <button
            onClick={onDelete}
            className="p-2 rounded-lg text-text-secondary hover:bg-red-500/10 hover:text-red-500"
            title="Supprimer"
          >
            <Trash2 size={17} />
          </button>
        )}
      </div>
    </div>
  );
}

function FormField({
  label,
  children,
  full = false,
}: {
  label: string;
  children: React.ReactNode;
  full?: boolean;
}) {
  return (
    <div className={full ? "sm:col-span-2" : ""}>
      <label className="block text-sm font-medium text-text-title mb-1.5">
        {label}
      </label>
      {children}
    </div>
  );
}

function ActionButton({
  children,
  onClick,
  label,
}: {
  children: React.ReactNode;
  onClick: () => void;
  label: string;
}) {
  return (
    <button
      onClick={onClick}
      title={label}
      aria-label={label}
      className="p-2 rounded-lg text-text-secondary hover:bg-background hover:text-primary transition"
    >
      {children}
    </button>
  );
}

function DetailRow({
  icon,
  label,
  value,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
}) {
  return (
    <div className="flex items-start gap-3">
      <div className="text-primary mt-0.5">{icon}</div>
      <div>
        <p className="text-xs text-text-secondary">{label}</p>
        <p className="text-sm text-text-title font-medium mt-0.5">{value}</p>
      </div>
    </div>
  );
}
