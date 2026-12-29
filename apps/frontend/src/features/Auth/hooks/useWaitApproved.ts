
import {
    useCallback,
    useState
} from "react";

import { useNavigate } from "react-router-dom";

import { accessService } from "../../../services/auth.service";
import { useUserStore } from "../../../store/user.store";
import { useInternetStatus } from "../../../hooks/useInternetStatus";

type ApprovalStatus =
    | "idle"
    | "checking"
    | "success"
    | "unauthenticated"
    | "offline"
    | "error";

export function useWaitApproved() {
    const navigate = useNavigate();

    const isOnline = useInternetStatus() === "online";

    const currentUser = useUserStore(
        state => state.currentUser
    );

    const [status, setStatus] = useState<ApprovalStatus>("idle");

    const [message, setMessage] = useState(
        "Votre compte est en attente de validation."
    );

    const [error, setError] = useState<string | null>(null);

    const confirmApproval = useCallback(async () => {
        try {
            setError(null);

            setStatus("checking");
            setMessage(
                "Nous vérifions actuellement le statut de votre compte..."
            );

            // Vérification de l'approbation
            const result = await accessService.checkApproval();

            // Utilisateur non connecté
            if (!result.authenticated) {
                setStatus("unauthenticated");
                setMessage(result.message);
                return;
            }

            // Approbation réussie
            if (result.approved) {

                setStatus("success");
                setMessage(result.message);

                navigate("/code-access", {
                    replace: true
                });

                return;
            }

            setStatus("idle");
            setMessage(result.message);

        } catch (err) {
            const errorMessage = err instanceof Error
                ? err.message
                : "Une erreur est survenue pendant la vérification.";

            setStatus("error");
            setError(errorMessage);
            setMessage(
                "Impossible de vérifier votre approbation pour le moment."
            );
        }
    }, [
        navigate,
    ]);

    const goToLogin = useCallback(() => {
        navigate("/auth", {
            replace: true
        });
    }, [navigate]);

    return {
        currentUser,
        isOnline,
        status,
        message,
        error,
        confirmApproval,
        goToLogin
    };
}
