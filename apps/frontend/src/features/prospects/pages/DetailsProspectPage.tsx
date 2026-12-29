import { useSession } from "../../../store/auth.store";
import { buildCreateProspectInput } from "../hooks/useCreateProspect";
import { useProspectAssignees } from "../hooks/useProspectAssignees";
import { useState, type ReactNode, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";

import {
  ArrowLeft,
  UserRound,
  Building2,
  Phone,
  Mail,
  MapPin,
  CalendarDays,
  Clock,
  History,
  CheckCircle2,
  AlertCircle,
  MessageSquare,
  BriefcaseBusiness,
  PhoneCall,
  Video,
  MapPinned,
  CalendarPlus,
  Pencil,
  ArrowUpRight,
  Activity,
  CalendarCheck,
  X,
  Save,
  Trash2,
  AlertTriangle,
  LoaderCircle,
} from "lucide-react";

import {
  useProspectDetails,
  type CallHistory,
  type NewActivityValues,
  type NewCallValues,
  type UpcomingActivity,
} from "../hooks/useProspectDetails";

import type {
  ProspectStatus,
  UpdateProspectInput,
} from "../../../types/prospects";

// -----------------------------------------
// CONFIGURATION
// -----------------------------------------

const STATUS_CONFIG = {
  nouveau: {
    label: "Nouveau",
    style: "bg-primary/10 text-primary border-primary/10",
    dot: "bg-primary",
  },
  en_cours: {
    label: "En cours",
    style: "bg-success/10 text-success border-success/10",
    dot: "bg-success",
  },
  reticent: {
    label: "Réticent",
    style: "bg-warning/10 text-warning border-warning/10",
    dot: "bg-warning",
  },
  conclu: {
    label: "Conclu",
    style: "bg-info/10 text-info border-info/10",
    dot: "bg-info",
  },
};

const RESULT_CONFIG = {
  positif: {
    label: "Positif",
    style: "bg-success/10 text-success",
    icon: CheckCircle2,
  },
  neutre: {
    label: "Neutre",
    style: "bg-background text-text-secondary",
    icon: Activity,
  },
  negatif: {
    label: "Négatif",
    style: "bg-error/10 text-error",
    icon: AlertCircle,
  },
};

type ProspectData = NonNullable<
  ReturnType<typeof useProspectDetails>["prospect"]
>;

const inputClass =
  "w-full rounded-lg border border-border bg-background px-3 py-2.5 text-sm text-text-title outline-none transition placeholder:text-text-tertiary focus:border-primary focus:ring-2 focus:ring-primary/10";

const labelClass = "mb-1.5 block text-xs font-semibold text-text-secondary";

// -----------------------------------------
// UTILITAIRES
// -----------------------------------------

function formatDate(date: string) {
  return new Intl.DateTimeFormat("fr-FR", {
    weekday: "long",
    day: "2-digit",
    month: "long",
    year: "numeric",
  }).format(new Date(`${date}T12:00:00`));
}

function formatShortDate(date: string) {
  return new Intl.DateTimeFormat("fr-FR", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(new Date(`${date}T12:00:00`));
}

function getLocalDate() {
  const date = new Date();

  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(
    2,
    "0",
  )}-${String(date.getDate()).padStart(2, "0")}`;
}

function getLocalTime() {
  const date = new Date();

  return `${String(date.getHours()).padStart(2, "0")}:${String(
    date.getMinutes(),
  ).padStart(2, "0")}`;
}

function readText(data: FormData, key: string): string {
  const value = data.get(key);
  return typeof value === "string" ? value.trim() : "";
}

function getErrorMessage(error: unknown, fallback: string): string {
  return error instanceof Error && error.message ? error.message : fallback;
}

// -----------------------------------------
// CONTENEUR DES MODALES
// -----------------------------------------

function ModalShell({
  title,
  description,
  onClose,
  children,
  width = "max-w-lg",
}: {
  title: string;
  description?: string;
  onClose: () => void;
  children: ReactNode;
  width?: string;
}) {
  return (
    <div className="absolute inset-0 z-40 flex items-start justify-center overflow-y-auto rounded-2xl bg-black/40 p-3 backdrop-blur-[2px]">
      <div
        className={`my-3 w-full ${width} overflow-hidden rounded-2xl border border-border bg-surface shadow-2xl`}
      >
        <div className="flex items-start justify-between gap-4 border-b border-border p-5">
          <div className="min-w-0">
            <h2 className="font-bold text-text-title">{title}</h2>

            {description && (
              <p className="mt-1 text-xs leading-5 text-text-secondary">
                {description}
              </p>
            )}
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Fermer"
            className="flex size-8 shrink-0 items-center justify-center rounded-lg text-text-secondary transition hover:bg-background hover:text-text-title"
          >
            <X size={18} />
          </button>
        </div>

        <div className="p-5">{children}</div>
      </div>
    </div>
  );
}

function FormError({ message }: { message: string | null }) {
  if (!message) return null;

  return (
    <div className="flex items-start gap-2 rounded-lg border border-error/20 bg-error/5 p-3 text-xs text-error">
      <AlertCircle size={15} className="mt-0.5 shrink-0" />
      <p>{message}</p>
    </div>
  );
}

function ModalActions({
  onClose,
  isBusy,
  submitLabel,
  icon,
}: {
  onClose: () => void;
  isBusy: boolean;
  submitLabel: string;
  icon: ReactNode;
}) {
  return (
    <div className="flex justify-end gap-2 border-t border-border pt-4">
      <button
        type="button"
        onClick={onClose}
        disabled={isBusy}
        className="rounded-lg border border-border px-4 py-2.5 text-sm font-semibold text-text-secondary transition hover:bg-background disabled:opacity-50"
      >
        Annuler
      </button>

      <button
        type="submit"
        disabled={isBusy}
        className="inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-60"
      >
        {isBusy ? <LoaderCircle size={16} className="animate-spin" /> : icon}
        {submitLabel}
      </button>
    </div>
  );
}

// -----------------------------------------
// MODALE : NOUVEL APPEL
// -----------------------------------------

function NewCallModal({
  open,
  onClose,
  prospect,
  onSubmit,
}: {
  open: boolean;
  onClose: () => void;
  prospect: ProspectData;
  onSubmit: (values: NewCallValues) => Promise<void>;
}) {
  const [isBusy, setIsBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!open) return null;

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const data = new FormData(event.currentTarget);

    setIsBusy(true);
    setError(null);

    try {
      await onSubmit({
        date: readText(data, "date"),
        time: readText(data, "time"),
        duration: Number.parseInt(readText(data, "duration") || "0", 10) || 0,
        subject: readText(data, "subject"),
        summary: readText(data, "summary"),
        result: readText(data, "result") as NewCallValues["result"],
        statusAfterCall: readText(data, "statusAfterCall") as ProspectStatus,
        importantNote: readText(data, "importantNote") || null,
        nextAction: readText(data, "nextAction") || null,
      });

      onClose();
    } catch (err) {
      setError(getErrorMessage(err, "Impossible d'enregistrer l'appel."));
    } finally {
      setIsBusy(false);
    }
  }

  return (
    <ModalShell
      title="Enregistrer un appel"
      description={`Consigner l'échange téléphonique avec ${prospect.name}.`}
      onClose={onClose}
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <FormError message={error} />

        <div>
          <label className={labelClass}>Objet de l'appel</label>

          <input
            name="subject"
            required
            placeholder="Ex. : Présentation des services"
            className={inputClass}
          />
        </div>

        <div className="grid grid-cols-3 gap-3">
          <div>
            <label className={labelClass}>Date</label>

            <input
              type="date"
              name="date"
              required
              max={getLocalDate()}
              defaultValue={getLocalDate()}
              className={inputClass}
            />
          </div>

          <div>
            <label className={labelClass}>Heure</label>

            <input
              type="time"
              name="time"
              required
              defaultValue={getLocalTime()}
              className={inputClass}
            />
          </div>

          <div>
            <label className={labelClass}>Durée (min)</label>

            <input
              type="number"
              name="duration"
              min={0}
              defaultValue={5}
              className={inputClass}
            />
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <label className={labelClass}>Résultat</label>

            <select name="result" defaultValue="neutre" className={inputClass}>
              <option value="positif">Positif</option>
              <option value="neutre">Neutre</option>
              <option value="negatif">Négatif</option>
            </select>
          </div>

          <div>
            <label className={labelClass}>Statut après l'appel</label>

            <select
              name="statusAfterCall"
              defaultValue={prospect.status}
              className={inputClass}
            >
              <option value="nouveau">Nouveau</option>
              <option value="en_cours">En cours</option>
              <option value="reticent">Réticent</option>
              <option value="conclu">Conclu</option>
            </select>
          </div>
        </div>

        <div>
          <label className={labelClass}>Résumé de l'échange</label>

          <textarea
            name="summary"
            rows={3}
            placeholder="Que s'est-il dit pendant l'appel ?"
            className={inputClass}
          />
        </div>

        <div>
          <label className={labelClass}>À retenir</label>

          <input
            name="importantNote"
            placeholder="Information importante à ne pas oublier"
            className={inputClass}
          />
        </div>

        <div>
          <label className={labelClass}>Prochaine action</label>

          <input
            name="nextAction"
            placeholder="Ex. : Envoyer les conditions par e-mail"
            className={inputClass}
          />
        </div>

        <ModalActions
          onClose={onClose}
          isBusy={isBusy}
          submitLabel="Enregistrer"
          icon={<PhoneCall size={16} />}
        />
      </form>
    </ModalShell>
  );
}

// -----------------------------------------
// MODALE : PLANIFICATION
// -----------------------------------------

function ScheduleModal({
  open,
  onClose,
  prospect,
  onSubmit,
}: {
  open: boolean;
  onClose: () => void;
  prospect: ProspectData;
  onSubmit: (values: NewActivityValues) => Promise<void>;
}) {
  const [isBusy, setIsBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!open) return null;

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const data = new FormData(event.currentTarget);

    setIsBusy(true);
    setError(null);

    try {
      await onSubmit({
        type: readText(data, "type") as NewActivityValues["type"],
        title: readText(data, "title"),
        date: readText(data, "date"),
        time: readText(data, "time"),
        mode: readText(data, "mode") as NewActivityValues["mode"],
        location: readText(data, "location") || null,
        objective: readText(data, "objective") || null,
      });

      onClose();
    } catch (err) {
      setError(getErrorMessage(err, "Impossible de planifier l'activité."));
    } finally {
      setIsBusy(false);
    }
  }

  return (
    <ModalShell
      title="Planifier une activité"
      description={`Programmer un prochain échange avec ${prospect.name}.`}
      onClose={onClose}
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <FormError message={error} />

        <div>
          <label className={labelClass}>Type d'activité</label>

          <select name="type" className={inputClass} defaultValue="appel">
            <option value="appel">Appel téléphonique</option>
            <option value="rendez_vous">Rendez-vous</option>
          </select>
        </div>

        <div>
          <label className={labelClass}>Intitulé</label>

          <input
            name="title"
            required
            placeholder="Ex. : Relancer le prospect"
            className={inputClass}
          />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className={labelClass}>Date</label>

            <input
              type="date"
              name="date"
              required
              min={getLocalDate()}
              defaultValue={getLocalDate()}
              className={inputClass}
            />
          </div>

          <div>
            <label className={labelClass}>Heure</label>

            <input
              type="time"
              name="time"
              required
              defaultValue="09:00"
              className={inputClass}
            />
          </div>
        </div>

        <div>
          <label className={labelClass}>Mode</label>

          <select name="mode" className={inputClass} defaultValue="telephone">
            <option value="telephone">Téléphone</option>
            <option value="visio">Visioconférence</option>
            <option value="presentiel">Présentiel</option>
          </select>
        </div>

        <div>
          <label className={labelClass}>Lieu ou lien de rendez-vous</label>

          <input
            name="location"
            placeholder="Ex. : Yaoundé, Bastos ou lien visio"
            className={inputClass}
          />
        </div>

        <div>
          <label className={labelClass}>Objectif de l'activité</label>

          <textarea
            name="objective"
            rows={3}
            placeholder="Que souhaitez-vous obtenir de cet échange ?"
            className={inputClass}
          />
        </div>

        <ModalActions
          onClose={onClose}
          isBusy={isBusy}
          submitLabel="Planifier"
          icon={<CalendarPlus size={16} />}
        />
      </form>
    </ModalShell>
  );
}

// -----------------------------------------
// MODALE : MODIFICATION
// -----------------------------------------

function EditProspectModal({
  open,
  onClose,
  prospect,
  onSubmit,
}: {
  open: boolean;
  onClose: () => void;
  prospect: ProspectData;
  onSubmit: (values: UpdateProspectInput) => Promise<void>;
}) {
  const assignees = useProspectAssignees(open);
  const [isBusy, setIsBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!open) return null;

  const raw = prospect.raw;

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const data = new FormData(event.currentTarget);

    const telephone = readText(data, "telephone");

    if (!telephone) {
      setError("Le téléphone est obligatoire.");
      return;
    }

    setIsBusy(true);
    setError(null);

    try {
      const changes = buildCreateProspectInput(data);
      if (
        changes.typesBiens?.length === raw.typesBiens.length &&
        changes.typesBiens.every((type) => raw.typesBiens.includes(type))
      )
        delete changes.typesBiens;
      await onSubmit({
        ...changes,
        statut: readText(data, "statut") as ProspectStatus,
      });

      onClose();
    } catch (err) {
      setError(getErrorMessage(err, "Impossible de modifier le prospect."));
    } finally {
      setIsBusy(false);
    }
  }

  return (
    <ModalShell
      title="Modifier le prospect"
      description="Modifiez les informations de cette fiche commerciale."
      onClose={onClose}
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <FormError message={error} />

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <label className={labelClass}>Prénom</label>

            <input
              name="prenom"
              defaultValue={raw.prenom}
              className={inputClass}
            />
          </div>

          <div>
            <label className={labelClass}>Nom</label>

            <input name="nom" defaultValue={raw.nom} className={inputClass} />
          </div>
        </div>

        <div>
          <label className={labelClass}>Nom de l'agence</label>

          <input
            name="nomAgence"
            defaultValue={raw.nomAgence ?? ""}
            className={inputClass}
          />
        </div>

        <div>
          <label className={labelClass}>Type de prospect</label>

          <select
            name="type"
            defaultValue={prospect.type}
            className={inputClass}
          >
            <option value="individual">Particulier</option>
            <option value="agency">Agence immobilière</option>
            <option value="landlord">Bailleur</option>
            <option value="investor">Investisseur</option>
            <option value="business">Entreprise</option>
            <option value="other">Autre</option>
          </select>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <label className={labelClass}>Téléphone</label>

            <input
              name="telephone"
              type="tel"
              required
              defaultValue={prospect.phone}
              className={inputClass}
            />
          </div>

          <div>
            <label className={labelClass}>E-mail</label>

            <input
              name="email"
              type="email"
              defaultValue={prospect.email}
              className={inputClass}
            />
          </div>
        </div>

        <div>
          <label className={labelClass}>Quartier</label>

          <input
            name="quartier"
            defaultValue={raw.quartier ?? ""}
            className={inputClass}
          />
        </div>

        <div>
          <label className={labelClass}>Adresse précise</label>

          <input
            name="adresse"
            defaultValue={raw.adresse ?? ""}
            className={inputClass}
          />
        </div>

        <div>
          <label className={labelClass}>Besoin / notes importantes</label>

          <textarea
            name="besoin"
            rows={3}
            defaultValue={prospect.notes}
            className={inputClass}
          />
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {(
            [
              ["pays", "Pays", raw.pays],
              ["region", "Région", raw.region],
              ["ville", "Ville", raw.ville],
              [
                "telephoneSecondaire",
                "Téléphone secondaire",
                raw.telephoneSecondaire ?? "",
              ],
            ] as const
          ).map(([name, label, value]) => (
            <label key={name} className={labelClass}>
              {label}
              <input
                name={name}
                defaultValue={value}
                required={["pays", "region", "ville"].includes(name)}
                className={inputClass}
              />
            </label>
          ))}
          <label className={labelClass}>
            Source
            <select
              name="source"
              defaultValue={raw.source}
              className={inputClass}
            >
              <option value="terrain">Terrain</option>
              <option value="social_media">Réseaux sociaux</option>
              <option value="other">Autre</option>
            </select>
          </label>
          <label className={labelClass}>
            Priorité
            <select
              name="priorite"
              defaultValue={raw.priorite}
              className={inputClass}
            >
              <option value="low">Faible</option>
              <option value="medium">Moyenne</option>
              <option value="high">Élevée</option>
              <option value="urgent">Urgente</option>
            </select>
          </label>
          <label className={labelClass}>
            Statut
            <select
              name="statut"
              defaultValue={raw.statut}
              className={inputClass}
            >
              {Object.entries(STATUS_CONFIG).map(([value, config]) => (
                <option key={value} value={value}>
                  {config.label}
                </option>
              ))}
            </select>
          </label>
          <label className={labelClass}>
            Sexe
            <select
              name="sexe"
              defaultValue={raw.sexe ?? ""}
              className={inputClass}
            >
              <option value="">Non précisé</option>
              <option value="male">Masculin</option>
              <option value="female">Féminin</option>
              <option value="other">Autre</option>
            </select>
          </label>
          <label className={labelClass}>
            Âge
            <input
              type="number"
              name="age"
              min={0}
              max={120}
              step={1}
              defaultValue={raw.age ?? ""}
              className={inputClass}
            />
          </label>
          <label className={labelClass}>
            Nombre de biens
            <input
              type="number"
              name="nombreBiens"
              min={0}
              step={1}
              defaultValue={raw.nombreBiens}
              className={inputClass}
            />
          </label>
        </div>
        <fieldset>
          <legend className={labelClass}>Types de biens</legend>
          <div className="flex flex-wrap gap-4">
            {[
              ["logement", "Logement"],
              ["bureau", "Bureau"],
              ["boutique", "Boutique"],
              ["terrain", "Terrain"],
              ["autre", "Autre"],
            ].map(([value, label]) => (
              <label
                key={value}
                className="flex items-center gap-2 text-sm text-text-title"
              >
                <input
                  type="checkbox"
                  name="typesBiens"
                  value={value}
                  defaultChecked={raw.typesBiens.some((t) => t === value)}
                  className="accent-primary"
                />
                {label}
              </label>
            ))}
          </div>
        </fieldset>
        {assignees.canAssign && (
          <label className={labelClass}>
            Responsable
            <select
              name="assignedToId"
              defaultValue={raw.assignedToId ?? ""}
              className={inputClass}
            >
              <option value="">Non attribué</option>
              {raw.assignedToId &&
                !assignees.users.some((u) => u.id === raw.assignedToId) && (
                  <option value={raw.assignedToId}>Responsable actuel</option>
                )}
              {assignees.users.map((u) => (
                <option key={u.id} value={u.id}>
                  {u.firstName} {u.lastName}
                </option>
              ))}
            </select>
            {assignees.error && (
              <span role="alert" className="text-error">
                {assignees.error}
              </span>
            )}
          </label>
        )}

        <ModalActions
          onClose={onClose}
          isBusy={isBusy}
          submitLabel="Enregistrer"
          icon={<Save size={16} />}
        />
      </form>
    </ModalShell>
  );
}

// -----------------------------------------
// MODALE : SUPPRESSION
// -----------------------------------------

function DeleteProspectModal({
  open,
  onClose,
  prospect,
  onConfirm,
}: {
  open: boolean;
  onClose: () => void;
  prospect: ProspectData;
  onConfirm: () => Promise<void>;
}) {
  const [isBusy, setIsBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!open) return null;

  async function handleDelete() {
    setIsBusy(true);
    setError(null);

    try {
      await onConfirm();
    } catch (err) {
      setError(getErrorMessage(err, "Impossible de supprimer le prospect."));
      setIsBusy(false);
    }
  }

  return (
    <ModalShell
      title="Supprimer ce prospect"
      description="Cette action est définitive."
      onClose={onClose}
      width="max-w-md"
    >
      <div className="space-y-4">
        <FormError message={error} />

        <div className="flex items-start gap-3 rounded-xl border border-error/20 bg-error/5 p-4">
          <div className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-error/10 text-error">
            <AlertTriangle size={20} />
          </div>

          <div>
            <p className="text-sm font-semibold text-text-title">
              Voulez-vous vraiment supprimer ce prospect ?
            </p>

            <p className="mt-1 text-xs leading-5 text-text-secondary">
              La fiche de <strong>{prospect.name}</strong> sera supprimée avec
              tout son historique d'appels et ses activités planifiées.
            </p>
          </div>
        </div>
      </div>

      <div className="mt-5 flex justify-end gap-2">
        <button
          type="button"
          onClick={onClose}
          disabled={isBusy}
          className="rounded-lg border border-border px-4 py-2.5 text-sm font-semibold text-text-secondary transition hover:bg-background disabled:opacity-50"
        >
          Annuler
        </button>

        <button
          type="button"
          onClick={() => void handleDelete()}
          disabled={isBusy}
          className="inline-flex items-center gap-2 rounded-lg bg-error px-4 py-2.5 text-sm font-semibold text-white transition hover:opacity-90 disabled:opacity-60"
        >
          {isBusy ? (
            <LoaderCircle size={16} className="animate-spin" />
          ) : (
            <Trash2 size={16} />
          )}
          Confirmer
        </button>
      </div>
    </ModalShell>
  );
}

// -----------------------------------------
// TITRE DE SECTION
// -----------------------------------------

function SectionHeading({
  icon: Icon,
  title,
  description,
  action,
}: {
  icon: typeof Phone;
  title: string;
  description?: string;
  action?: ReactNode;
}) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3">
      <div className="flex min-w-0 items-start gap-3">
        <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
          <Icon size={18} />
        </div>

        <div className="min-w-0">
          <h2 className="font-bold text-text-title">{title}</h2>

          {description && (
            <p className="mt-1 text-xs text-text-secondary">{description}</p>
          )}
        </div>
      </div>

      {action}
    </div>
  );
}

// -----------------------------------------
// INFORMATIONS DU PROSPECT
// -----------------------------------------

function InfoItem({
  icon: Icon,
  label,
  value,
}: {
  icon: typeof Phone;
  label: string;
  value: string;
}) {
  return (
    <div className="flex min-w-0 items-start gap-3">
      <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-background text-text-secondary">
        <Icon size={16} />
      </div>

      <div className="min-w-0">
        <p className="text-xs text-text-tertiary">{label}</p>

        <p className="mt-1 wrap-break-word text-sm font-medium text-text-title">
          {value || "Non renseigné"}
        </p>
      </div>
    </div>
  );
}

function ProspectInformation({ prospect }: { prospect: ProspectData }) {
  const status = STATUS_CONFIG[prospect.status];
  const isAgency = prospect.type === "agency";

  return (
    <section className="overflow-hidden rounded-2xl border border-border bg-surface">
      <div className="border-b border-border p-5">
        <div className="flex min-w-0 items-center gap-3">
          <div className="flex size-12 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
            {isAgency ? <Building2 size={25} /> : <UserRound size={25} />}
          </div>

          <div className="min-w-0 flex-1">
            <h2 className="truncate text-lg font-bold text-text-title">
              {prospect.name}
            </h2>

            <p className="mt-1 text-xs text-text-secondary">
              {prospect.typeLabel} · #{prospect.id.slice(0, 8)}
            </p>
          </div>

          {status && (
            <span
              className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-semibold ${status.style}`}
            >
              <span className={`size-1.5 rounded-full ${status.dot}`} />
              {status.label}
            </span>
          )}
        </div>

        <div className="mt-4 flex flex-wrap gap-2">
          {prospect.email && (
            <a
              href={`mailto:${prospect.email}`}
              className="inline-flex items-center gap-2 rounded-lg border border-border px-3 py-2 text-xs font-medium text-text-title transition hover:bg-background"
            >
              <Mail size={14} />
              E-mail
            </a>
          )}
        </div>
      </div>

      <div className="p-5">
        <h3 className="mb-5 text-sm font-bold text-text-title">
          Informations générales
        </h3>

        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
          <InfoItem icon={Phone} label="Téléphone" value={prospect.phone} />

          <InfoItem icon={Mail} label="Adresse e-mail" value={prospect.email} />

          <InfoItem
            icon={MapPin}
            label="Quartier"
            value={prospect.neighborhood}
          />

          <InfoItem
            icon={MapPinned}
            label="Adresse complète"
            value={prospect.address}
          />

          <InfoItem
            icon={BriefcaseBusiness}
            label="Nombre de biens"
            value={`${prospect.propertyCount} bien(s)`}
          />

          <InfoItem
            icon={CalendarDays}
            label="Inscription"
            value={formatShortDate(prospect.createdAt)}
          />
        </div>

        {prospect.propertyTypes.length > 0 && (
          <div className="mt-6 border-t border-border pt-5">
            <p className="mb-3 text-xs font-semibold uppercase tracking-wide text-text-tertiary">
              Types de biens
            </p>

            <div className="flex flex-wrap gap-2">
              {prospect.propertyTypes.map((type) => (
                <span
                  key={type}
                  className="rounded-lg border border-border bg-background px-3 py-2 text-xs font-medium text-text-secondary"
                >
                  {type}
                </span>
              ))}
            </div>
          </div>
        )}

        {prospect.notes && (
          <div className="mt-5 rounded-xl bg-background p-4">
            <div className="mb-2 flex items-center gap-2">
              <MessageSquare size={15} className="text-primary" />

              <p className="text-xs font-bold text-text-title">
                Besoin et notes importantes
              </p>
            </div>

            <p className="text-sm leading-6 text-text-secondary">
              {prospect.notes}
            </p>
          </div>
        )}
      </div>
    </section>
  );
}

// -----------------------------------------
// STATISTIQUES
// -----------------------------------------

function Metric({
  label,
  value,
  icon: Icon,
  description,
}: {
  label: string;
  value: number;
  icon: typeof Phone;
  description: string;
}) {
  return (
    <div className="rounded-xl border border-border bg-surface p-4 transition hover:border-primary/30">
      <div className="flex items-center justify-between">
        <div className="flex size-9 items-center justify-center rounded-lg bg-primary/10 text-primary">
          <Icon size={18} />
        </div>

        <ArrowUpRight size={16} className="text-text-tertiary" />
      </div>

      <p className="mt-4 text-2xl font-bold tabular-nums text-text-title">
        {value.toLocaleString("fr-FR")}
      </p>

      <p className="mt-1 text-sm font-semibold text-text-title">{label}</p>

      <p className="mt-1 text-xs text-text-tertiary">{description}</p>
    </div>
  );
}

// -----------------------------------------
// PROCHAINES ACTIVITÉS
// -----------------------------------------

function ActivityCard({ activity }: { activity: UpcomingActivity }) {
  const isAppointment = activity.type === "rendez_vous";
  const isVideo = activity.mode === "visio";

  const Icon = isAppointment ? CalendarCheck : PhoneCall;

  return (
    <article className="rounded-xl border border-border bg-surface p-4 transition hover:border-primary/30">
      <div className="flex items-start gap-3">
        <div className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
          <Icon size={19} />
        </div>

        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div>
              <h3 className="text-sm font-semibold text-text-title">
                {activity.title}
              </h3>

              <p className="mt-1 text-xs text-text-tertiary">
                {isAppointment ? "Rendez-vous" : "Appel téléphonique"}
              </p>
            </div>

            <span className="rounded-full bg-success/10 px-2.5 py-1 text-[11px] font-medium text-success">
              {activity.status === "confirme" ? "Confirmé" : "Planifié"}
            </span>
          </div>

          <div className="mt-3 flex flex-wrap gap-x-4 gap-y-2 text-xs text-text-secondary">
            <span className="flex items-center gap-1.5">
              <CalendarDays size={13} />
              {formatDate(activity.date)}
            </span>

            <span className="flex items-center gap-1.5">
              <Clock size={13} />
              {activity.time}
            </span>

            <span className="flex items-center gap-1.5">
              {isVideo ? <Video size={13} /> : <MapPin size={13} />}
              {activity.location || "Lieu non précisé"}
            </span>
          </div>

          <div className="mt-3 rounded-lg bg-background p-3">
            <p className="text-[11px] font-semibold text-text-tertiary">
              OBJECTIF
            </p>

            <p className="mt-1 text-xs leading-5 text-text-secondary">
              {activity.objective || "Non précisé"}
            </p>
          </div>
        </div>
      </div>
    </article>
  );
}

// -----------------------------------------
// HISTORIQUE DES APPELS
// -----------------------------------------

function CallHistoryCard({ call }: { call: CallHistory }) {
  const result = RESULT_CONFIG[call.result];
  const ResultIcon = result.icon;
  const status = STATUS_CONFIG[call.statusAfterCall];

  return (
    <article className="relative border-l border-border pb-6 pl-5 last:border-l-transparent last:pb-0">
      <div className="absolute -left-1.75 top-1 size-3.5 rounded-full border-[3px] border-primary bg-surface" />

      <div className="rounded-xl border border-border bg-surface p-4 transition hover:border-primary/30">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div className="min-w-0">
            <h3 className="text-sm font-semibold text-text-title">
              {call.subject}
            </h3>

            <div className="mt-2 flex flex-wrap gap-x-3 gap-y-2 text-xs text-text-tertiary">
              <span className="flex items-center gap-1">
                <CalendarDays size={13} />
                {formatShortDate(call.date)}
              </span>

              <span className="flex items-center gap-1">
                <Clock size={13} />
                {call.time}
              </span>

              <span className="flex items-center gap-1">
                <Phone size={13} />
                {call.duration} min
              </span>
            </div>
          </div>

          <span
            className={`inline-flex shrink-0 items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-semibold ${result.style}`}
          >
            <ResultIcon size={13} />
            {result.label}
          </span>
        </div>

        <p className="mt-3 text-xs text-text-secondary">
          Statut avant l’appel :{" "}
          {call.statusBeforeCall
            ? STATUS_CONFIG[call.statusBeforeCall].label
            : "Non renseigné dans l’historique"}
        </p>
        {call.summary && (
          <div className="mt-4">
            <p className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-text-secondary">
              <MessageSquare size={13} className="text-primary" />
              Résumé
            </p>

            <p className="text-xs leading-5 text-text-secondary">
              {call.summary}
            </p>
          </div>
        )}

        {call.importantNote && (
          <div className="mt-3 rounded-lg bg-background p-3">
            <p className="text-[11px] font-semibold text-text-tertiary">
              À RETENIR
            </p>

            <p className="mt-1 text-xs leading-5 text-text-title">
              {call.importantNote}
            </p>
          </div>
        )}

        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-border pt-3">
          <div>
            <p className="text-[11px] text-text-tertiary">
              Statut après l'appel
            </p>

            <span
              className={`mt-1.5 inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-medium ${status.style}`}
            >
              <span className={`size-1.5 rounded-full ${status.dot}`} />
              {status.label}
            </span>
          </div>

          {call.nextAction && (
            <div className="max-w-45">
              <p className="text-[11px] text-text-tertiary">Prochaine action</p>

              <p className="mt-1 text-xs font-semibold text-primary">
                {call.nextAction}
              </p>
            </div>
          )}
        </div>
      </div>
    </article>
  );
}

// -----------------------------------------
// PAGE PRINCIPALE
// -----------------------------------------

export default function ProspectDetailsPage() {
  const navigate = useNavigate();
  const role = useSession((state) => state.user?.role);
  const canDelete =
    role === "super_admin" || role === "admin" || role === "manager";

  const {
    prospect,
    callHistory,
    activities,
    statistics,
    isLoading,
    error,
    notFound,
    refresh,
    updateProspect,
    deleteProspect,
    addCall,
    scheduleActivity,
    changeActivityStatus,
    updatingActivity,
    properties,
  } = useProspectDetails();

  const [isCallModalOpen, setIsCallModalOpen] = useState(false);
  const [isScheduleModalOpen, setIsScheduleModalOpen] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);

  // CHARGEMENT

  if (isLoading && !prospect) {
    return (
      <section className="flex min-h-[60vh] items-center justify-center">
        <div className="flex items-center gap-2 text-sm text-text-secondary">
          <LoaderCircle size={18} className="animate-spin text-primary" />
          Chargement du prospect...
        </div>
      </section>
    );
  }

  // ERREUR DE CHARGEMENT

  if (error) {
    return (
      <section className="flex min-h-[60vh] flex-col items-center justify-center gap-4 text-center">
        <div className="flex size-16 items-center justify-center rounded-2xl bg-error/10 text-error">
          <AlertCircle size={32} />
        </div>

        <div>
          <h1 className="text-xl font-bold text-text-title">
            Impossible de charger la fiche
          </h1>

          <p className="mt-2 text-sm text-text-secondary">{error}</p>
        </div>

        <button
          type="button"
          onClick={() => void refresh()}
          className="rounded-lg bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground transition hover:opacity-90"
        >
          Réessayer
        </button>
      </section>
    );
  }

  // INTROUVABLE

  if (notFound || !prospect) {
    return (
      <section className="flex min-h-[60vh] flex-col items-center justify-center gap-4 text-center">
        <div className="flex size-16 items-center justify-center rounded-2xl bg-background text-text-tertiary">
          <AlertCircle size={32} />
        </div>

        <div>
          <h1 className="text-xl font-bold text-text-title">
            Prospect introuvable
          </h1>

          <p className="mt-2 text-sm text-text-secondary">
            Ce prospect n'existe pas ou n'est plus disponible.
          </p>
        </div>

        <Link
          to="/prospects"
          className="inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground transition hover:opacity-90"
        >
          <ArrowLeft size={16} />
          Retour aux prospects
        </Link>
      </section>
    );
  }

  const handleConfirmDelete = async () => {
    const deleted = await deleteProspect();

    if (!deleted) {
      throw new Error("Le prospect n'a pas pu être supprimé.");
    }

    navigate("/prospects", { replace: true });
  };

  return (
    <section className="w-full space-y-6">
      {/* EN-TÊTE */}

      <header className="space-y-4">
        <Link
          to="/prospects"
          className="inline-flex items-center gap-2 text-sm font-medium text-text-secondary transition hover:text-primary"
        >
          <ArrowLeft size={17} />
          Retour aux prospects
        </Link>

        <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-end">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-primary">
              Gestion commerciale
            </p>

            <h1 className="mt-2 text-2xl font-bold text-text-title">
              Fiche du prospect
            </h1>

            <p className="mt-1 text-sm text-text-secondary">
              Informations et suivi de la relation commerciale.
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setIsEditModalOpen(true)}
              className="inline-flex items-center gap-2 rounded-lg border border-border bg-surface px-3.5 py-2.5 text-sm font-semibold text-text-title transition hover:bg-background"
            >
              <Pencil size={15} />
              Modifier
            </button>

            <button
              type="button"
              onClick={() => setIsCallModalOpen(true)}
              className="inline-flex items-center gap-2 rounded-lg bg-primary px-3.5 py-2.5 text-sm font-semibold text-primary-foreground transition hover:opacity-90"
            >
              <PhoneCall size={16} />
              Nouvel appel
            </button>

            <button
              type="button"
              onClick={() => setIsScheduleModalOpen(true)}
              className="inline-flex items-center gap-2 rounded-lg border border-border bg-surface px-3.5 py-2.5 text-sm font-semibold text-text-title transition hover:bg-background"
            >
              <CalendarPlus size={16} />
              Planifier
            </button>

            {canDelete && (
              <button
                type="button"
                onClick={() => setIsDeleteModalOpen(true)}
                aria-label="Supprimer le prospect"
                title="Supprimer le prospect"
                className="inline-flex items-center justify-center rounded-lg border border-error/20 bg-surface px-3.5 py-2.5 text-error transition hover:bg-error/5"
              >
                <Trash2 size={16} />
              </button>
            )}
          </div>
        </div>
      </header>

      {/* CONTENU EN DEUX COLONNES */}

      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,1.1fr)_minmax(340px,0.9fr)]">
        {/* COLONNE GAUCHE */}

        <div className="relative min-w-0 space-y-6">
          <ProspectInformation prospect={prospect} />

          {/* STATISTIQUES */}

          <section className="space-y-4">
            <div>
              <h2 className="font-bold text-text-title">
                Activité commerciale
              </h2>

              <p className="mt-1 text-xs text-text-secondary">
                Synthèse des interactions avec ce prospect.
              </p>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <Metric
                label="Appels effectués"
                value={statistics.totalCalls}
                icon={Phone}
                description="Total des échanges"
              />

              <Metric
                label="Appels positifs"
                value={statistics.successfulCalls}
                icon={CheckCircle2}
                description="Résultats favorables"
              />

              <Metric
                label="Prochains appels"
                value={statistics.upcomingCalls}
                icon={PhoneCall}
                description="Contacts à effectuer"
              />

              <Metric
                label="Rendez-vous prévus"
                value={statistics.upcomingAppointments}
                icon={CalendarDays}
                description="Rencontres programmées"
              />
            </div>
          </section>

          {/* PROCHAINES ACTIVITÉS */}

          <section className="space-y-4">
            <SectionHeading
              icon={CalendarDays}
              title="Prochaines activités"
              description="Vos appels et rendez-vous programmés."
              action={
                <span className="rounded-lg bg-background px-2.5 py-1.5 text-xs font-medium text-text-secondary">
                  {activities.length} activité(s)
                </span>
              }
            />

            {activities.length > 0 ? (
              <div className="space-y-3">
                {activities.map((activity) => (
                  <div key={activity.id}>
                    <ActivityCard activity={activity} />
                    <div className="mt-2 flex flex-wrap justify-end gap-2 text-xs">
                      <button
                        type="button"
                        disabled={updatingActivity !== null}
                        onClick={() =>
                          void changeActivityStatus(activity.id, "realise")
                        }
                        className="rounded-lg border border-border px-3 py-2 text-text-title disabled:opacity-50"
                      >
                        Marquer terminé
                      </button>
                      <button
                        type="button"
                        disabled={updatingActivity !== null}
                        onClick={() => {
                          if (window.confirm("Annuler cette activité ?"))
                            void changeActivityStatus(activity.id, "annule");
                        }}
                        className="rounded-lg border border-border px-3 py-2 text-text-secondary disabled:opacity-50"
                      >
                        Annuler
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="rounded-xl border border-dashed border-border bg-surface px-4 py-8 text-center">
                <CalendarDays
                  size={25}
                  className="mx-auto text-text-tertiary"
                />

                <p className="mt-3 text-sm font-semibold text-text-title">
                  Aucune activité programmée
                </p>

                <p className="mt-1 text-xs text-text-secondary">
                  Les prochains appels et rendez-vous apparaîtront ici.
                </p>

                <button
                  type="button"
                  onClick={() => setIsScheduleModalOpen(true)}
                  className="mt-4 inline-flex items-center gap-2 rounded-lg border border-border px-3 py-2 text-xs font-semibold text-text-title transition hover:bg-background"
                >
                  <CalendarPlus size={14} />
                  Programmer une activité
                </button>
              </div>
            )}
          </section>

          {/* MODALES */}

          <NewCallModal
            open={isCallModalOpen}
            onClose={() => setIsCallModalOpen(false)}
            prospect={prospect}
            onSubmit={addCall}
          />

          <ScheduleModal
            open={isScheduleModalOpen}
            onClose={() => setIsScheduleModalOpen(false)}
            prospect={prospect}
            onSubmit={scheduleActivity}
          />

          <EditProspectModal
            open={isEditModalOpen}
            onClose={() => setIsEditModalOpen(false)}
            prospect={prospect}
            onSubmit={updateProspect}
          />

          <DeleteProspectModal
            open={isDeleteModalOpen}
            onClose={() => setIsDeleteModalOpen(false)}
            prospect={prospect}
            onConfirm={handleConfirmDelete}
          />
        </div>

        {/* COLONNE DROITE : HISTORIQUE */}

        <aside className="min-w-0 lg:sticky lg:top-5">
          <section className="overflow-hidden rounded-2xl border border-border bg-surface">
            <div className="border-b border-border p-5">
              <SectionHeading
                icon={History}
                title="Historique des appels"
                description="Suivi chronologique des échanges."
                action={
                  <span className="rounded-lg bg-background px-2.5 py-1.5 text-xs font-medium text-text-secondary">
                    {callHistory.length}
                  </span>
                }
              />
            </div>

            <div className="max-h-[calc(100vh-190px)] overflow-y-auto p-5">
              {callHistory.length > 0 ? (
                <div className="ml-1">
                  {callHistory.map((call) => (
                    <CallHistoryCard key={call.id} call={call} />
                  ))}
                </div>
              ) : (
                <div className="flex min-h-87.5 flex-col items-center justify-center px-4 text-center">
                  <div className="flex size-14 items-center justify-center rounded-2xl bg-background text-text-tertiary">
                    <History size={26} />
                  </div>

                  <h3 className="mt-4 font-semibold text-text-title">
                    Aucun appel enregistré
                  </h3>

                  <p className="mt-2 max-w-65 text-xs leading-5 text-text-secondary">
                    Les échanges téléphoniques avec ce prospect apparaîtront ici
                    après leur enregistrement.
                  </p>

                  <button
                    type="button"
                    onClick={() => setIsCallModalOpen(true)}
                    className="mt-5 inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-2.5 text-xs font-semibold text-primary-foreground transition hover:opacity-90"
                  >
                    <PhoneCall size={15} />
                    Enregistrer un appel
                  </button>
                </div>
              )}
            </div>
          </section>
        </aside>
      </div>
      <section className="rounded-2xl border border-border bg-surface p-5">
        <h2 className="text-base font-semibold text-text-title">
          Biens associés
        </h2>
        {properties.length ? (
          <ul className="mt-3 divide-y divide-border">
            {properties.map((property) => (
              <li
                key={property.id}
                className="py-3 text-sm text-text-secondary"
              >
                <span className="font-medium text-text-title">
                  {property.description}
                </span>
                <p>
                  {new Intl.NumberFormat("fr-FR").format(property.price)}{" "}
                  {property.currency} · {property.status}
                </p>
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-3 text-sm text-text-secondary">
            Aucun bien associé à cette fiche.
          </p>
        )}
      </section>
      <section className="rounded-2xl border border-border bg-surface p-5">
        <h2 className="text-base font-semibold text-text-title">
          Historique de la fiche
        </h2>
        <ol className="mt-3 max-h-80 divide-y divide-border overflow-y-auto">
          {[...(prospect.raw.history ?? [])].reverse().map((entry) => (
            <li key={entry.id} className="py-3 text-sm text-text-secondary">
              <p>
                <span className="font-medium text-text-title">
                  {(
                    {
                      CALL_RECORDED: "Appel enregistré",
                      CREATED: "Création",
                      UPDATED: "Modification",
                      STATUS_CHANGED: "Changement de statut",
                      FOLLOW_UP_CHANGED: "Mise à jour du suivi",
                      LEGACY_IMPORTED: "Import de l’ancienne base",
                    } as Record<string, string>
                  )[entry.action] ?? entry.action}
                </span>{" "}
                · {entry.userName}
              </p>
              <time dateTime={entry.date}>
                {new Date(entry.date).toLocaleString("fr-FR")}
              </time>
              {entry.details && <p>{entry.details}</p>}
            </li>
          ))}
        </ol>
      </section>
    </section>
  );
}
