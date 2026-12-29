
import { motion } from "framer-motion";
import {
  AlertTriangle,
  CheckCircle,
  Info,
  X,
  XCircle,
} from "lucide-react";
import { useEffect, useState } from "react";

import {
  useSnackBarStore,
  type SnackBarType,
} from "../../../store/snackbarStore";

// -----------------------------------------
// TYPES
// -----------------------------------------

interface SnackBarProps {
  id: string;
  type?: SnackBarType;
  duree?: number;
  title: string;
  description?: string;
}

// -----------------------------------------
// CONFIGURATION DES VARIANTES
// -----------------------------------------

const VARIANTS = {
  success: {
    Icon: CheckCircle,
    color: "var(--color-success)",
    soft: "var(--color-success-subtle)",
    border: "var(--color-success-border)",
  },

  error: {
    Icon: XCircle,
    color: "var(--color-error)",
    soft: "var(--color-error-subtle)",
    border: "var(--color-error-border)",
  },

  warning: {
    Icon: AlertTriangle,
    color: "var(--color-warning)",
    soft: "var(--color-warning-subtle)",
    border: "var(--color-warning-border)",
  },

  info: {
    Icon: Info,
    color: "var(--color-info)",
    soft: "var(--color-info-subtle)",
    border: "var(--color-info-border)",
  },
} satisfies Record<
  SnackBarType,
  {
    Icon: typeof Info;
    color: string;
    soft: string;
    border: string;
  }
>;

// -----------------------------------------
// COMPONENT SNACKBAR
// -----------------------------------------

export function SnackBar({
  id,
  type = "info",
  duree = 4,
  title,
  description,
}: SnackBarProps) {

  const deleteSnack = useSnackBarStore(
    (state) => state.delete
  );

  const [visible, setVisible] = useState(true);

  const {
    Icon,
    color,
    soft,
    border,
  } = VARIANTS[type] ?? VARIANTS.info;

  // ---------------------------------------
  // FERMETURE AUTOMATIQUE
  // ---------------------------------------

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setVisible(false);
    }, duree * 1000);

    return () => window.clearTimeout(timer);
  }, [duree]);

  // ---------------------------------------
  // SUPPRESSION APRES ANIMATION
  // ---------------------------------------

  const handleAnimationComplete = () => {
    if (!visible) {
      deleteSnack(id);
    }
  };

  // ---------------------------------------
  // AFFICHAGE
  // ---------------------------------------

  return (
    <motion.div
      role={type === "error" ? "alert" : "status"}

      initial={{
        opacity: 0,
        x: 40,
        scale: 0.96,
      }}

      animate={
        visible
          ? {
              opacity: 1,
              x: 0,
              scale: 1,
            }
          : {
              opacity: 0,
              x: 40,
              scale: 0.96,
            }
      }

      transition={{
        duration: 0.25,
        ease: "easeOut",
      }}

      onAnimationComplete={handleAnimationComplete}

      whileHover={{ scale: 1.02 }}

      className="
        relative flex w-80 max-w-[calc(100vw-2rem)]
        items-start gap-3 overflow-hidden
        rounded-2xl border bg-dialog-background
        p-3 pr-2 shadow-(--shadow-ux)
      "

      style={{
        borderColor: border,
      }}
    >

      {/* Icône */}
      <div
        className="grid size-9 shrink-0 place-items-center rounded-xl"
        style={{
          backgroundColor: soft,
          color,
        }}
      >
        <Icon size={19} />
      </div>

      {/* Texte */}
      <div className="min-w-0 flex-1 py-0.5">

        <h3
          className="text-sm font-semibold leading-tight text-text"
          style={{ color }}
        >
          {title}
        </h3>

        {description && (
          <p className="mt-1 text-xs leading-snug text-secondText">
            {description}
          </p>
        )}

      </div>

      {/* Bouton fermer */}
      <button
        type="button"
        aria-label="Fermer"
        onClick={() => setVisible(false)}
        className="
          grid size-7 shrink-0 cursor-pointer
          place-items-center rounded-lg
          text-secondText transition-colors
          hover:bg-(--color-navbar-third)
          hover:text-text
          focus-visible:outline-none
          focus-visible:ring-2
          focus-visible:ring-focus-ring
        "
      >
        <X size={16} />
      </button>

    </motion.div>
  );
}
