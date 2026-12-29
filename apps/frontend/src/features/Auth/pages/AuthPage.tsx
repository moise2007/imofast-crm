
import { Link, Navigate } from "react-router-dom";
import type { InputHTMLAttributes } from "react";

import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  KeyRound,
  LockKeyhole,
  Mail,
  RefreshCw,
  ShieldCheck,
  UserRound,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";

import Logo from "../../../design-system/components/Logo/logo";
import InputCode from "../../../design-system/components/input/inputCode";
import { useAuth } from "../hooks/useAuth";

// ─── Textes ──────────────────────────────────────────

const TITLES = {
  login: "Bienvenue sur ImoFast",
  register: "Créer votre profil",
  verify: "Vérification du compte",
  pending: "Validation en cours",
} as const;

const SUBTITLES = {
  login: "Connectez-vous pour retrouver vos biens, clients et commissions.",
  register: "Créez votre profil pour commencer à utiliser le CRM.",
  verify: "Une dernière étape pour sécuriser votre inscription.",
  pending: "Votre demande est transmise. Elle attend une validation.",
} as const;

const SUBMIT_LABELS = {
  login: "Se connecter",
  register: "Créer mon compte",
  verify: "Confirmer mon inscription",
  pending: "",
} as const;

const CODE_FIELDS = [
  {
    name: "emailCode",
    label: "Code de vérification email",
    description: "Le code envoyé à votre adresse email.",
  },
  {
    name: "adminCode",
    label: "Code administrateur",
    description: "Le code transmis par l'administrateur général.",
  },
] as const;

// ─── Styles ──────────────────────────────────────────

const inputClass =
  "mt-2 w-full rounded-xl border border-input-border bg-input-background px-4 py-3.5 text-sm text-input-text outline-none transition-all duration-200 placeholder:text-text-secondary/60 focus:border-primary focus:ring-4 focus:ring-primary/10 disabled:cursor-not-allowed disabled:opacity-60";

// ─── Composants ──────────────────────────────────────

interface FieldProps extends InputHTMLAttributes<HTMLInputElement> {
  label: string;
  icon: LucideIcon;
}

function Field({
  label,
  icon: Icon,
  className = "",
  ...props
}: FieldProps) {
  return (
    <label className="block">
      <span className="flex items-center gap-2 text-sm font-semibold text-text-primary">
        <Icon size={15} className="text-text-secondary" />
        {label}
      </span>

      <input
        {...props}
        className={`${inputClass} ${className}`}
      />
    </label>
  );
}

function Alert({
  type,
  children,
}: {
  type: "error" | "info";
  children: string;
}) {
  const isError = type === "error";
  const Icon = isError ? ShieldCheck : CheckCircle2;

  return (
    <div
      role={isError ? "alert" : "status"}
      className={`mb-5 flex items-start gap-3 rounded-xl border p-4 text-sm ${
        isError
          ? "border-red-500/20 bg-red-500/5 text-red-600"
          : "border-primary/20 bg-primary/5 text-text-secondary"
      }`}
    >
      <Icon size={17} className="mt-0.5 shrink-0" />
      <p>{children}</p>
    </div>
  );
}

function AuthHeader({
  mode,
}: {
  mode: keyof typeof TITLES;
}) {
  return (
    <header className="mb-8">
      <div className="mb-8 flex items-center justify-between">
        <Logo />

        <span className="rounded-full border border-border px-3 py-1.5 text-xs font-medium text-text-secondary">
          CRM immobilier
        </span>
      </div>

      <h1 className="text-center text-2xl font-bold tracking-tight text-text-title sm:text-3xl">
        {TITLES[mode]}
      </h1>

      <p className="mt-3 text-center text-sm leading-6 text-text-secondary">
        {SUBTITLES[mode]}
      </p>
    </header>
  );
}

// ─── Page ────────────────────────────────────────────

export default function AuthPage() {
  const {
    mode,
    superAdmin,
    setSuperAdmin,

    codes,
    setCode,

    error,
    message,
    busy,
    isAuthenticated,

    submit,
    toggleMode,
    backToLogin,
    resendCodes,
  } = useAuth();

  if (isAuthenticated) {
    return <Navigate to="/code-access" replace />;
  }

  const isCredentials =mode === "login" || mode === "register";

  return (
    <main className="flex min-h-full items-center justify-center bg-background px-4 py-10 text-text-primary">
      <div className="w-full max-w-xl">
        {mode === "pending" && <Link to={"/wait-approved"} className="p-4 text-primary-strong"> continuer l'approbation</Link>}
        <section className="rounded-2xl border border-border bg-surface p-6 shadow-sm sm:p-8">
          <AuthHeader mode={mode} />

          {/* Messages */}
          {error && (
            <Alert type="error">
              {error}
            </Alert>
          )}

          {message && (
            <Alert type="info">
              {message}
            </Alert>
          )}

          {/* Formulaire */}
          <form onSubmit={submit}>
            <fieldset
              disabled={busy}
              className="space-y-5"
            >
              {/* Nom du profil */}
              {mode === "register" && (
                <Field
                  label="Nom du profil"
                  icon={UserRound}
                  name="profileName"
                  autoComplete="nickname"
                  placeholder="Ex. : Agence Dupont"
                  maxLength={100}
                  required
                />
              )}

              {/* Identifiants */}
              {isCredentials && (
                <>
                  <Field
                    label="Adresse email"
                    icon={Mail}
                    name="email"
                    type="email"
                    autoComplete="username"
                    placeholder="nom@exemple.com"
                    required
                  />

                  <Field
                    label="Mot de passe"
                    icon={LockKeyhole}
                    name="password"
                    type="password"
                    autoComplete={
                      mode === "login"
                        ? "current-password"
                        : "new-password"
                    }
                    placeholder="Saisissez votre mot de passe"
                    minLength={
                      mode === "register" ? 10 : 1
                    }
                    maxLength={72}
                    required
                  />

                  {/* Accès super administrateur */}
                  <div className="rounded-xl border border-border bg-surface-secondary p-4">
                    <label className="flex cursor-pointer items-center gap-3">
                      <input
                        type="checkbox"
                        checked={superAdmin}
                        onChange={(event) =>
                          setSuperAdmin(event.target.checked)
                        }
                        className="h-4 w-4 accent-primary"
                      />

                      <span className="flex-1">
                        <span className="block text-sm font-semibold text-text-primary">
                          Accès super administrateur
                        </span>

                        <span className="mt-1 block text-xs text-text-secondary">
                          Connexion avec privilèges administrateur.
                        </span>
                      </span>

                      <ShieldCheck
                        size={19}
                        className="text-text-secondary"
                      />
                    </label>

                    {superAdmin && (
                      <div className="mt-4 border-t border-border pt-4">
                        <Field
                          label="Code secret super_admin"
                          icon={KeyRound}
                          name="superAdminCode"
                          type="password"
                          autoComplete="off"
                          placeholder="Saisissez votre code secret"
                          maxLength={200}
                          required
                        />
                      </div>
                    )}
                  </div>
                </>
              )}

              {/* Vérification des codes */}
              {mode === "verify" && (
                <div className="space-y-6">
                  {CODE_FIELDS.map(
                    ({ name, label, description }, index) => (
                      <div key={name}>
                        <InputCode
                          label={`${label} (${index + 1}/2)`}
                          value={codes[name]}
                          onChangeValue={(value) =>
                            setCode(name, value)
                          }
                        />

                        <p className="mt-2 text-xs text-text-secondary">
                          {description}
                        </p>
                      </div>
                    ),
                  )}
                </div>
              )}

              {/* Bouton de soumission */}
              <button
                type="submit"
                disabled={busy}
                className="group flex w-full items-center justify-center gap-3 rounded-xl bg-primary px-5 py-4 text-sm font-semibold text-white shadow-lg shadow-primary/15 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-xl hover:shadow-primary/20 focus:outline-none focus:ring-4 focus:ring-primary/20 disabled:cursor-not-allowed disabled:opacity-60 disabled:hover:translate-y-0"
              >
                {busy ? (
                  <>
                    <RefreshCw
                      size={17}
                      className="animate-spin"
                    />
                    Traitement en cours…
                  </>
                ) : (
                  <>
                    {SUBMIT_LABELS[mode]}

                    <ArrowRight
                      size={17}
                      className="transition-transform group-hover:translate-x-1"
                    />
                  </>
                )}
              </button>
            </fieldset>
          </form>

          {/* Liens secondaires */}
          <div className="mt-7 space-y-3 border-t border-border pt-6 text-center">
            {mode === "login" && (
              <button
                type="button"
                disabled={busy}
                onClick={toggleMode}
                className="group inline-flex items-center gap-2 text-sm text-text-secondary transition-colors hover:text-primary disabled:opacity-50"
              >
                Pas encore de compte ?

                <span className="font-semibold text-primary">
                  S'inscrire
                </span>

                <ArrowRight
                  size={15}
                  className="transition-transform group-hover:translate-x-1"
                />
              </button>
            )}

            {mode !== "login" && (
              <button
                type="button"
                disabled={busy}
                onClick={backToLogin}
                className="inline-flex items-center gap-2 text-sm font-medium text-text-secondary transition-colors hover:text-primary disabled:opacity-50"
              >
                <ArrowLeft size={15} />
                Retour à la connexion
              </button>
            )}

            {/* Renvoyer les codes */}
            {mode === "verify" && (
              <button
                type="button"
                disabled={busy}
                onClick={resendCodes}
                className="flex w-full items-center justify-center gap-2 text-xs font-medium text-text-secondary transition-colors hover:text-primary disabled:opacity-50"
              >
                <RefreshCw size={14} />
                Renvoyer les codes
              </button>
            )}
          </div>
        </section>
      </div>
    </main>
  );
}
