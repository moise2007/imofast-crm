
import { useState } from "react";
import type { FormEvent } from "react";

import { useSession } from "../../../store/auth.store";
import { useUserStore } from "../../../store/user.store";
import { accessService } from "../../../services/auth.service";

// ─── Types et constantes ─────────────────────────────

export type AccessMode = "login" | "register" | "verify" | "pending";
export type CodeName = "emailCode" | "adminCode";

type FormGetter = (key: string) => string;

const CODE_LENGTH = 6;

const EMPTY_CODES: Record<CodeName, string> = {
  emailCode: "",
  adminCode: "",
};

// ─── Hook ────────────────────────────────────────────

export function useAuth() {
  // Store de session
  const setSession = useSession((state) => state.set);
  const token = useSession((state) => state.token);

  // Store utilisateur
  const setCurrentUser = useUserStore(
    (state) => state.setCurrentUser,
  );

  // États du formulaire
  const [mode, setMode] = useState<AccessMode>("login");
  const [superAdmin, setSuperAdmin] = useState(false);
  const [registrationId, setRegistrationId] = useState("");
  const [codes, setCodes] = useState(EMPTY_CODES);

  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  const isAuthenticated = Boolean(token);

  // ─── Gestion des messages ──────────────────────────

  const resetFeedback = () => {
    setError("");
    setMessage("");
  };

  const setCode = (name: CodeName, value: string) => {
    const sanitizedValue = value
      .replace(/\D/g, "")
      .slice(0, CODE_LENGTH);

    setCodes((previous) => ({
      ...previous,
      [name]: sanitizedValue,
    }));

    setError("");
  };

  // ─── Connexion ─────────────────────────────────────

  const handleLogin = async (get: FormGetter) => {
    const result = await accessService.login({
      email: get("email").trim(),
      password: get("password"),
      superAdmin,
      superAdminCode: get("superAdminCode"),
    });


    setSession(
      result.accessToken,
      result.refreshToken,
      result.user,
    );

    setCurrentUser(result.user);
    setMessage("Connexion réussie.");
  };

  // ─── Inscription ───────────────────────────────────

  const handleRegister = async (get: FormGetter) => {
    const result = await accessService.register({
      email: get("email").trim(),
      profileName: get("profileName").trim(),
      password: get("password"),
      superAdmin,
      superAdminCode: get("superAdminCode"),
    });

    if (result.status === 'active') {
      setMode('login');
      setMessage(result.message);
      return;
    }
    if (!result.registrationId) throw new Error('Réponse d’inscription incomplète.');
    setRegistrationId(result.registrationId);
    setMessage(result.message);
    setCodes(EMPTY_CODES);
    setMode("verify");
  };

  // ─── Confirmation des codes ────────────────────────

  const handleConfirm = async () => {
    if (
      codes.emailCode.length !== CODE_LENGTH ||
      codes.adminCode.length !== CODE_LENGTH
    ) {
      throw new Error(
        "Veuillez saisir les deux codes à 6 chiffres.",
      );
    }

    if (!registrationId) {
      throw new Error(
        "Aucune inscription en cours. Veuillez recommencer.",
      );
    }

    const result = await accessService.confirm({
      registrationId,
      emailCode: codes.emailCode,
      adminCode: codes.adminCode,
    });


    // Aucun token de session n'est créé ici :
    // le compte attend encore l'approbation.
    setMessage(result.message);
    setCodes(EMPTY_CODES);
    setRegistrationId("");

    // Ce changement déclenche la redirection vers /wait-approved.
    setMode("pending");
  };

  // ─── Soumission du formulaire ──────────────────────

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (busy) return;

    resetFeedback();
    setBusy(true);

    const form = new FormData(event.currentTarget);

    const get: FormGetter = (key) => {
      return String(form.get(key) ?? "");
    };

    try {
      switch (mode) {
        case "login":
          await handleLogin(get);
          break;

        case "register":
          await handleRegister(get);
          break;

        case "verify":
          await handleConfirm();
          break;

        case "pending":
          break;
      }
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Impossible de contacter le service.",
      );
    } finally {
      setBusy(false);
    }
  };

  // ─── Navigation entre les modes ────────────────────

  const toggleMode = () => {
    setMode((current) =>
      current === "login" ? "register" : "login",
    );

    setSuperAdmin(false);
    setRegistrationId("");
    setCodes(EMPTY_CODES);
    resetFeedback();
  };

  const backToLogin = () => {
    setMode("login");
    setSuperAdmin(false);
    setRegistrationId("");
    setCodes(EMPTY_CODES);
    resetFeedback();
  };

  const resendCodes = async () => {
    if (busy || !registrationId) return;
    setBusy(true); resetFeedback();
    try { setMessage(await accessService.resend(registrationId)); setCodes(EMPTY_CODES); }
    catch (error) { setError(error instanceof Error ? error.message : 'Impossible de renvoyer les codes.'); }
    finally { setBusy(false); }
  };

  return {
    mode,
    superAdmin,
    setSuperAdmin,

    registrationId,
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
  };
}
