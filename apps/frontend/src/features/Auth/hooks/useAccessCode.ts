import { desktopFlow } from "../../../services/desktop-client.service";

import { useCallback, useRef, useState } from "react";
import { useSession } from "../../../store/auth.store";
import { applyDesktopSession } from "../../../services/auth.service";
import { apiFetch } from "../../../hooks/useFetchStore";
import { useNavigate } from "react-router-dom";
import { useUserStore } from "../../../store/user.store";

export function useAccessCode() {
    const navigate = useNavigate();
    const length = 6;

    // Récupération de l'utilisateur connecté dans Zustand
    const currentUser = useUserStore((state) => state.currentUser);

    const nom = currentUser?.name ?? "";

    const [code, setCode] = useState("");
    const [isView, setIsView] = useState(false);
    const [isLoading, setIsLoading] = useState(false);
    const [textError, setTextError] = useState("");

    const isVerifying = useRef(false);

    // Vérification du code d'accès
    const handleSubmit = useCallback(
        async (codeToVerify: string) => {
            if (
                codeToVerify.length !== length ||
                isVerifying.current
            ) {
                return;
            }

            if (!currentUser) {
                setTextError("Aucun utilisateur connecté.");
                return;
            }

            isVerifying.current = true;
            setIsLoading(true);
            setTextError("");

            try {
                if (window.desktop?.client) {
                    const session = await desktopFlow.unlock(codeToVerify, useSession.getState().pinMode === 'setup');
                    applyDesktopSession(session);
                } else {
                    const result = await apiFetch<{accessToken: string}>({path: useSession.getState().pinMode === 'setup' ? 'auth/access-code' : 'auth/verify-access-code', method: 'POST', body: {code: codeToVerify}});
                    useSession.getState().setTokens(result.data.accessToken, useSession.getState().refreshToken || '');
                    useSession.getState().updateLock(true);
                }
                navigate("/dashboard", { replace: true });

            } catch (error) {
                console.error("Erreur :", error);
                setTextError(error instanceof Error ? error.message : "Une erreur est survenue. Réessayez.");
                setCode("");
            } finally {
                isVerifying.current = false;
                setIsLoading(false);
            }
        },
        [currentUser, navigate]
    );

    // Gestion de la saisie
    const handleChangeValue = useCallback(
        (value: string) => {
            if (isVerifying.current) return;

            const newCode = value
                .replace(/\D/g, "")
                .slice(0, length);

            setCode(newCode);
            setTextError("");

            // Vérification automatique dès que le code est complet
            if (newCode.length === length) {
                void handleSubmit(newCode);
            }
        },
        [handleSubmit]
    );

    // Afficher / masquer le code
    const toggleView = useCallback(() => {
        setIsView((previous) => !previous);
    }, []);

    // Réinitialiser le formulaire
    const resetCode = useCallback(() => {
        if (isVerifying.current) return;

        setCode("");
        setTextError("");
        setIsView(false);
    }, []);

    return {
        nom,
        code,
        length,
        isView,
        isLoading,
        textError,
        handleChangeValue,
        handleSubmit: () => handleSubmit(code),
        toggleView,
        resetCode,
    };
}
