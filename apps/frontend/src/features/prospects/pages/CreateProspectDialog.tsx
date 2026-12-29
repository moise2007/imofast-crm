import { useProspectAssignees } from "../hooks/useProspectAssignees";
import { useRef } from "react";
import { Dialog } from "../../../design-system/components/Dialog";
import {
  UserRound,
  MapPin,
  BriefcaseBusiness,
  FileText,
  AlertCircle,
} from "lucide-react";
import {
  Field,
  Section,
  SelectField,
} from "../../../design-system/components/Form";

import { useCreateProspect } from "../hooks/useCreateProspect";

const inputClass = `
    w-full rounded-lg border border-border bg-background
    px-3 py-2.5 text-sm text-text outline-none
    placeholder:text-text-muted
    focus:border-primary focus:ring-2 focus:ring-primary/10
`;

const labelClass = "mb-1.5 block text-sm font-medium text-text-title";

export default function CreateProspectModal({
  open,
  onClose,
  onCreated,
}: {
  open: boolean;
  onClose: () => void;
  /** Appelé après une création réussie (utile pour rafraîchir la liste). */
  onCreated?: () => void;
}) {
  const assignees = useProspectAssignees(open);
  const formRef = useRef<HTMLFormElement>(null);

  const { createProspect, isSubmitting, error, resetError } =
    useCreateProspect();

  const handleClose = () => {
    if (isSubmitting) return;

    formRef.current?.reset();
    resetError();
    onClose();
  };

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (isSubmitting) return;

    const created = await createProspect(new FormData(event.currentTarget));

    // En cas d'erreur, on garde le formulaire ouvert avec les valeurs saisies
    if (!created) return;

    formRef.current?.reset();
    onCreated?.();
    onClose();
  };

  return (
    <Dialog
      open={open}
      onClose={handleClose}
      title="Nouveau prospect"
      description="Renseignez les informations pour ajouter un prospect à votre portefeuille."
      width="xl"
      showCloseButton
      closeOnOverlay={false}
      actions={[
        {
          label: "Annuler",
          variant: "secondary",
          onClick: handleClose,
        },
        {
          label: isSubmitting ? "Création..." : "Créer le prospect",
          variant: "primary",
          onClick: () => formRef.current?.requestSubmit(),
        },
      ]}
    >
      <form
        ref={formRef}
        onSubmit={handleSubmit}
        className="max-h-[65vh] space-y-7 overflow-y-auto pr-1"
      >
        {/* ERREUR */}
        {error && (
          <div className="flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-red-700 dark:border-red-500/20 dark:bg-red-500/10 dark:text-red-400">
            <AlertCircle size={18} className="mt-0.5 shrink-0" />
            <p className="text-sm">{error}</p>
          </div>
        )}

        {/* IDENTIFICATION ET CONTACT */}
        <Section
          title="Identification et contact"
          description="Les informations personnelles et les coordonnées du prospect."
          icon={<UserRound size={18} />}
        >
          <Field label="Nom" name="nom" placeholder="Nom du prospect" required />

          <Field
            label="Prénom"
            name="prenom"
            placeholder="Prénom du prospect"
          />

          <Field
            label="Nom de l'agence"
            name="nomAgence"
            placeholder="Nom de l'agence"
          />

          <Field
            label="Téléphone principal"
            name="telephone"
            placeholder="+237 6XX XXX XXX"
            required
          />

          <Field
            label="Téléphone secondaire"
            name="telephoneSecondaire"
            placeholder="Numéro secondaire"
          />

          <Field
            label="Adresse e-mail"
            name="email"
            placeholder="exemple@email.com"
            type="email"
          />

          <SelectField
            label="Sexe"
            name="sexe"
            options={[
              { label: "Masculin", value: "male" },
              { label: "Féminin", value: "female" },
              { label: "Non précisé", value: "other" },
            ]}
          />

          <Field label="Âge" name="age" placeholder="Ex. 28" type="number" />
        </Section>

        <div className="border-t border-border-subtle" />

        {/* LOCALISATION */}
        <Section
          title="Localisation"
          description="Où se trouve le prospect ?"
          icon={<MapPin size={18} />}
        >
          <Field
            label="Pays"
            name="pays"
            placeholder="Ex. Cameroun"
            defaultValue="Cameroun"
            required
          />

          <Field
            label="Région"
            name="region"
            defaultValue="Centre"
            placeholder="Ex. Centre"
            required
          />

          <Field
            label="Ville"
            name="ville"
            placeholder="Ex. Yaoundé"
            defaultValue="Yaoundé"
            required
          />

          <Field label="Quartier" name="quartier" placeholder="Ex. Odza" />
          <Field label="Adresse" name="adresse" placeholder="Adresse précise" />
        </Section>

        <div className="border-t border-border-subtle" />

        {/* INFORMATIONS COMMERCIALES */}
        <Section
          title="Informations commerciales"
          description="Définissez l'origine et le profil du prospect."
          icon={<BriefcaseBusiness size={18} />}
        >
          <SelectField
            label="Source d'acquisition du contact"
            name="source"
            required
            options={[
              { label: "Terrain", value: "terrain" },
              { label: "Réseaux sociaux", value: "social_media" },
              { label: "Autres", value: "other" },
            ]}
          />

          <SelectField
            label="Type de prospect"
            name="type"
            required
            options={[
              { label: "Particulier", value: "individual" },
              { label: "Agence immobilière", value: "agency" },
              { label: "Bailleur", value: "landlord" },
              { label: "Investisseur", value: "investor" },
              { label: "Entreprise", value: "business" },
              { label: "Autre", value: "other" },
            ]}
          />

          <SelectField
            label="Priorité"
            name="priorite"
            required
            options={[
              { label: "Faible", value: "low" },
              { label: "Moyenne", value: "medium" },
              { label: "Élevée", value: "high" },
              { label: "Urgente", value: "urgent" },
            ]}
          />

          <Field
            label="Nombre total de biens"
            name="nombreBiens"
            placeholder="Ex. 5"
            type="number"
          />
          <fieldset className="sm:col-span-2">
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
                    className="accent-primary"
                  />
                  {label}
                </label>
              ))}
            </div>
          </fieldset>
          {assignees.canAssign && (
            <label className="sm:col-span-2 text-sm text-text-title">
              Responsable
              <select name="assignedToId" className={inputClass}>
                <option value="">Moi-même</option>
                {assignees.users.map((user) => (
                  <option key={user.id} value={user.id}>
                    {user.firstName} {user.lastName}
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
        </Section>

        <div className="border-t border-border-subtle" />

        {/* BESOIN */}
        <Section
          title="Besoin et observations"
          description="Précisez les attentes exprimées par le prospect."
          icon={<FileText size={18} />}
        >
          <div className="sm:col-span-2">
            <label htmlFor="besoin" className={labelClass}>
              Besoin exprimé
            </label>

            <textarea
              id="besoin"
              name="besoin"
              rows={4}
              className={inputClass}
              placeholder="Décrivez ici les besoins, les attentes ou les informations communiquées par le prospect..."
            />
          </div>
        </Section>

        <p className="text-xs text-text-muted">
          * Champs obligatoires. Les autres informations peuvent être complétées
          ultérieurement.
        </p>
      </form>
    </Dialog>
  );
}
