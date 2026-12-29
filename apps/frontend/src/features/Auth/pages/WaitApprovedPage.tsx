
import { motion, AnimatePresence } from "framer-motion";

import {
    ShieldCheck,
    Clock3,
    LoaderCircle,
    RefreshCw,
    LogIn,
    AlertCircle,
    Wifi,
    WifiOff,
    CheckCircle2,
    Home,
} from "lucide-react";

import { useWaitApproved } from "../hooks/useWaitApproved";
import { Link } from "react-router-dom";

export default function WaitApprovedPage() {
    const {
        currentUser,
        isOnline,
        status,
        message,
        error,
        confirmApproval,
        goToLogin,
    } = useWaitApproved();

    const isChecking = status === "checking";
    const isUnauthenticated = status === "unauthenticated";
    const isOffline = !isOnline || status === "offline";
    const isError = status === "error";
    const isSuccess = status === "success";

    return (
        <main className="relative flex min-h-full items-center justify-center overflow-hidden bg-background px-5 py-10 text-text">

            
            {/* Décoration d'arrière-plan */}
            <div className="pointer-events-none absolute -left-32 -top-32 h-96 w-96 rounded-full bg-primary/5 blur-3xl" />

            <div className="pointer-events-none absolute -bottom-32 -right-32 h-96 w-96 rounded-full bg-primary/5 blur-3xl" />

            <div className="relative z-10 w-full max-w-lg">
                <Link className="p-4 text-primary-strong hover:underline" to={"/auth"}>connexion</Link>
                {/* Carte principale */}
                <motion.section
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.1 }}
                    className="rounded-3xl border border-border bg-surface p-6 shadow-xl shadow-neutral-900/5 sm:p-9"
                >
                   

                    {/* Statut */}
                    <div className="mb-6 flex justify-center">
                        <div
                            className={`flex items-center gap-2 rounded-full px-4 py-2 text-xs font-semibold ${
                                isSuccess
                                    ? "bg-success-subtle text-success-text"
                                    : isError
                                      ? "bg-error-subtle text-error-text"
                                      : isOffline
                                        ? "bg-warning-subtle text-warning-text"
                                        : "bg-warning-subtle text-warning-text"
                            }`}
                        >
                            {isChecking ? (
                                <LoaderCircle
                                    size={15}
                                    className="animate-spin"
                                />
                            ) : isSuccess ? (
                                <CheckCircle2 size={15} />
                            ) : (
                                <Clock3 size={15} />
                            )}

                            {isChecking
                                ? "Vérification en cours"
                                : isSuccess
                                  ? "Compte approuvé"
                                  : isError
                                    ? "Vérification interrompue"
                                    : "En attente d'approbation"}
                        </div>
                    </div>

                    {/* Titre et description */}
                    <div className="text-center">
                        <h1 className="text-2xl font-bold tracking-tight text-text-title sm:text-3xl">
                            {isChecking
                                ? "Vérification de votre compte"
                                : isSuccess
                                  ? "Votre compte est approuvé !"
                                  : "Votre compte est presque prêt !"}
                        </h1>

                        <p className="mx-auto mt-3 max-w-sm text-sm leading-6 text-text-tertiary">
                            Bonjour{" "}
                            <span className="font-semibold text-text-title">
                                {currentUser?.name || "Utilisateur"}
                            </span>
                            , nous devons vérifier l'approbation de votre
                            compte avant de vous donner accès à votre espace
                            ImoFast.
                        </p>
                    </div>

                    {/* Connexion Internet */}
                    <div className="mt-7 flex items-center justify-between rounded-xl border border-border bg-surface-subtle px-4 py-3">

                        <div className="flex items-center gap-3">
                            <div
                                className={`flex h-9 w-9 items-center justify-center rounded-lg ${
                                    isOnline
                                        ? "bg-success-subtle text-success-text"
                                        : "bg-error-subtle text-error-text"
                                }`}
                            >
                                {isOnline ? (
                                    <Wifi size={18} />
                                ) : (
                                    <WifiOff size={18} />
                                )}
                            </div>

                            <div>
                                <p className="text-sm font-semibold text-text-title">
                                    Connexion Internet
                                </p>

                                <p className="text-xs text-text-tertiary">
                                    {isOnline
                                        ? "Connexion disponible"
                                        : "Connexion indisponible"}
                                </p>
                            </div>
                        </div>

                        <div
                            className={`h-2.5 w-2.5 rounded-full ${
                                isOnline
                                    ? "bg-status-online"
                                    : "bg-status-offline"
                            }`}
                        />
                    </div>

                    {/* Zone de statut */}
                    <div className="mt-4 rounded-2xl border border-border-subtle bg-background-muted p-4">

                        <div className="flex items-start gap-3">
                            <div
                                className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
                                    isChecking
                                        ? "bg-primary-subtle text-icon-primary"
                                        : isUnauthenticated
                                          ? "bg-info-subtle text-info-text"
                                          : isError
                                            ? "bg-error-subtle text-error-text"
                                            : isSuccess
                                              ? "bg-success-subtle text-success-text"
                                              : isOffline
                                                ? "bg-warning-subtle text-warning-text"
                                                : "bg-primary-subtle text-icon-primary"
                                }`}
                            >
                                {isChecking ? (
                                    <LoaderCircle
                                        size={21}
                                        className="animate-spin"
                                    />
                                ) : isUnauthenticated ? (
                                    <LogIn size={21} />
                                ) : isError ? (
                                    <AlertCircle size={21} />
                                ) : isSuccess ? (
                                    <CheckCircle2 size={21} />
                                ) : isOffline ? (
                                    <WifiOff size={21} />
                                ) : (
                                    <ShieldCheck size={21} />
                                )}
                            </div>

                            <div className="min-w-0 flex-1">
                                <p className="text-sm font-semibold text-text-title">
                                    {isChecking
                                        ? "Nous vérifions votre approbation"
                                        : isUnauthenticated
                                          ? "Authentification requise"
                                          : isError
                                            ? "Une erreur est survenue"
                                            : isSuccess
                                              ? "Approbation confirmée"
                                              : isOffline
                                                ? "Connexion Internet requise"
                                                : "Statut de votre compte"}
                                </p>

                                <p className="mt-1 text-xs leading-5 text-text-tertiary">
                                    {message}
                                </p>
                            </div>
                        </div>

                        {/* Barre de progression */}
                        {isChecking && (
                            <div className="mt-4 h-1.5 overflow-hidden rounded-full bg-border">
                                <motion.div
                                    className="h-full rounded-full bg-primary"
                                    animate={{
                                        x: ["-100%", "100%"],
                                    }}
                                    transition={{
                                        duration: 1.2,
                                        repeat: Infinity,
                                        ease: "easeInOut",
                                    }}
                                    style={{
                                        width: "45%",
                                    }}
                                />
                            </div>
                        )}
                    </div>

                    {/* Message d'erreur */}
                    <AnimatePresence>
                        {error && (
                            <motion.div
                                initial={{
                                    opacity: 0,
                                    height: 0,
                                }}
                                animate={{
                                    opacity: 1,
                                    height: "auto",
                                }}
                                exit={{
                                    opacity: 0,
                                    height: 0,
                                }}
                                className="mt-4 overflow-hidden"
                            >
                                <div className="flex items-start gap-2 rounded-xl border border-error-border bg-error-subtle p-3 text-sm text-error-text">
                                    <AlertCircle
                                        size={17}
                                        className="mt-0.5 shrink-0"
                                    />

                                    <span>{error}</span>
                                </div>
                            </motion.div>
                        )}
                    </AnimatePresence>

                    {/* Boutons */}
                    <div className="mt-7 space-y-3">
                        {isUnauthenticated ? (
                            <button
                                type="button"
                                onClick={goToLogin}
                                className="flex w-full items-center justify-center gap-2 rounded-xl bg-primary px-5 py-3.5 text-sm font-semibold text-primary-foreground transition hover:bg-primary-hover active:scale-[0.99] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2"
                            >
                                <LogIn size={18} />
                                Se connecter
                            </button>
                        ) : (
                            <button
                                type="button"
                                onClick={confirmApproval}
                                disabled={isChecking}
                                className="flex w-full items-center justify-center gap-2 rounded-xl bg-primary px-5 py-3.5 text-sm font-semibold text-primary-foreground transition hover:bg-primary-hover active:scale-[0.99] disabled:cursor-not-allowed disabled:bg-primary-disabled disabled:opacity-70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2"
                            >
                                {isChecking ? (
                                    <>
                                        <LoaderCircle
                                            size={18}
                                            className="animate-spin"
                                        />
                                        Vérification en cours...
                                    </>
                                ) : (
                                    <>
                                        <RefreshCw size={18} />
                                        Confirmer l'approbation
                                    </>
                                )}
                            </button>
                        )}
                    </div>

                    {/* Information */}
                    <div className="mt-6 flex items-start gap-2 border-t border-divider pt-5">
                        <Home
                            size={16}
                            className="mt-0.5 shrink-0 text-icon-muted"
                        />

                        <p className="text-xs leading-5 text-text-muted">
                            Votre espace immobilier sera accessible dès que
                            votre compte aura été approuvé. Vous pouvez revenir
                            ici pour vérifier son statut.
                        </p>
                    </div>
                </motion.section>

                {/* Footer */}
                <p className="mt-7 text-center text-xs text-text-muted">
                    © {new Date().getFullYear()} ImoFast. Tous droits réservés.
                </p>
            </div>
        </main>
    );
}
