
import { motion, AnimatePresence } from "framer-motion";
import {
    CheckCircle2,
    Loader2,
    AlertCircle,
    Wifi,
    Database,
    ShieldCheck,
    LayoutDashboard,
} from "lucide-react";

import { useHome, type HomeStep } from "../hooks/useHome";

const stepIcons = [
    Wifi,
    ShieldCheck,
    Database,
    Database,
    LayoutDashboard
];

function StepItem({
    step,
    index,
    isActive,
}: {
    step: HomeStep;
    index: number;
    isActive: boolean;
}) {
    const Icon = stepIcons[index];

    return (
        <motion.div
            layout
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35, delay: index * 0.08 }}
            className="flex items-center gap-4 py-3"
        >
            <div className={`
                flex size-10 shrink-0 items-center justify-center
                rounded-xl transition-colors duration-300
                ${step.complete
                    ? "bg-success/10 text-success"
                    : isActive
                        ? "bg-primary/10 text-primary"
                        : "bg-surface text-text-muted"
                }
            `}>
                {step.complete ? (
                    <CheckCircle2 size={21} />
                ) : isActive ? (
                    <Loader2 size={21} className="animate-spin" />
                ) : (
                    <Icon size={20} />
                )}
            </div>

            <div className="min-w-0 flex-1">
                <p className={`
                    text-sm font-medium
                    ${step.complete
                        ? "text-text"
                        : isActive
                            ? "text-primary"
                            : "text-text-secondary"
                    }
                `}>
                    {step.text}
                </p>

                <p className="mt-1 text-xs text-text-muted">
                    {step.complete
                        ? "Terminé"
                        : isActive
                            ? "En cours..."
                            : "En attente"
                    }
                </p>
            </div>

            {step.complete && (
                <motion.span
                    initial={{ scale: 0 }}
                    animate={{ scale: 1 }}
                    className="text-xs font-semibold text-success"
                >
                    100%
                </motion.span>
            )}
        </motion.div>
    );
}

export default function HomePage() {
     

    const {
        steps,
        progress,
        isLoading,
        error,
        initialize,
    } = useHome();

    const activeIndex = steps.findIndex(step => !step.complete);
    const isCompleted = progress === 100 && !error;

    return (
        <main className="
            min-h-full w-full
            flex items-center justify-center
            bg-background px-5 py-10
        ">
            <motion.section
                initial={{ opacity: 0, y: 25, scale: 0.98 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                transition={{ duration: 0.5, ease: "easeOut" }}
                className="
                    w-full max-w-lg
                    rounded-3xl
                    border border-border
                    bg-surface
                    p-6 sm:p-8
                    shadow-xl
                "
            >
                <div className="mb-8 text-center">
                    <motion.div
                        initial={{ scale: 0.7, opacity: 0 }}
                        animate={{ scale: 1, opacity: 1 }}
                        transition={{ duration: 0.5 }}
                        className="
                            mx-auto mb-5
                            flex size-16 items-center justify-center
                            rounded-2xl bg-primary/10 text-primary
                        "
                    >
                        {isCompleted ? (
                            <CheckCircle2 size={32} />
                        ) : error ? (
                            <AlertCircle size={32} />
                        ) : (
                            <Loader2
                                size={32}
                                className={isLoading ? "animate-spin" : ""}
                            />
                        )}
                    </motion.div>

                    <h1 className="text-xl font-bold text-text-title">
                        {isCompleted
                            ? "Tout est prêt !"
                            : error
                                ? "Une erreur est survenue"
                                : "Préparation de votre espace"
                        }
                    </h1>

                    <p className="mt-2 text-sm text-text-secondary">
                        {isCompleted
                            ? "Votre environnement est prêt à être utilisé."
                            : error
                                ? error
                                : "Nous vérifions les éléments nécessaires au démarrage."
                        }
                    </p>
                </div>

                <div className="mb-7">
                    <div className="mb-2 flex items-center justify-between">
                        <span className="text-xs font-medium text-text-secondary">
                            Progression
                        </span>

                        <motion.span
                            key={progress}
                            initial={{ opacity: 0, y: 5 }}
                            animate={{ opacity: 1, y: 0 }}
                            className="text-sm font-bold text-primary tabular-nums"
                        >
                            {progress}%
                        </motion.span>
                    </div>

                    <div className="h-2 w-full overflow-hidden rounded-full bg-background">
                        <motion.div
                            className="h-full rounded-full bg-primary"
                            initial={{ width: 0 }}
                            animate={{ width: `${progress}%` }}
                            transition={{
                                duration: 0.4,
                                ease: "easeOut",
                            }}
                        />
                    </div>
                </div>

                <div className="divide-y divide-border-subtle">
                    <AnimatePresence>
                        {steps.map((step, index) => (
                            <StepItem
                                key={step.text}
                                step={step}
                                index={index}
                                isActive={
                                    !error &&
                                    isLoading &&
                                    index === activeIndex
                                }
                            />
                        ))}
                    </AnimatePresence>
                </div>

                {error && (
                    <motion.button
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        onClick={() => void initialize()}
                        className="
                            mt-6 w-full rounded-xl
                            bg-primary px-4 py-3
                            text-sm font-semibold text-white
                            transition-opacity hover:opacity-90
                        "
                    >
                        Réessayer
                    </motion.button>
                )}
            </motion.section>
        </main>
    );
}
