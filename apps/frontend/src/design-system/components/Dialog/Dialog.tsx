
import { useEffect } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { X } from "lucide-react";

import type { DialogProps } from "./Dialog.types";

const widthClasses = {
    sm: "max-w-sm",
    md: "max-w-md",
    lg: "max-w-lg",
    xl: "max-w-xl",
};

const variantClasses = {
    default: "bg-primary-subtle text-primary",
    success: "bg-success/10 text-success",
    warning: "bg-warning/10 text-warning",
    danger: "bg-error/10 text-error",
    info: "bg-primary-subtle text-primary",
};

const buttonClasses = {
    primary: "bg-primary text-white hover:opacity-90",
    secondary: "bg-surface border border-border text-text hover:bg-background",
    danger: "bg-error text-white hover:opacity-90",
    ghost: "text-text-secondary hover:bg-background",
};

export default function Dialog({
    open,
    onClose,
    title,
    description,
    children,
    icon,
    variant = "default",
    actions = [],
    width = "md",
    closeOnOverlay = true,
    showCloseButton = true,
    className = "",
}: DialogProps) {

    useEffect(() => {
        if (!open) return;

        const handleEscape = (event: KeyboardEvent) => {
            if (event.key === "Escape") onClose();
        };

        window.addEventListener("keydown", handleEscape);

        return () => {
            window.removeEventListener("keydown", handleEscape);
        };
    }, [open, onClose]);

    return (
        <AnimatePresence>
            {open && (
                <motion.div
                    className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 backdrop-blur-[2px]"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    onMouseDown={(event) => {
                        if (
                            closeOnOverlay &&
                            event.target === event.currentTarget
                        ) {
                            onClose();
                        }
                    }}
                >
                    <motion.div
                        role="dialog"
                        aria-modal="true"
                        aria-labelledby={title ? "dialog-title" : undefined}
                        className={`
                            relative w-full ${widthClasses[width]}
                            overflow-hidden rounded-2xl
                            border border-border
                            bg-surface shadow-2xl
                            ${className}
                        `}
                        initial={{ opacity: 0, y: 20, scale: 0.97 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={{ opacity: 0, y: 10, scale: 0.97 }}
                        transition={{ duration: 0.2 }}
                        onMouseDown={(event) => event.stopPropagation()}
                    >
                        {/* Header */}
                        {(title || description || icon || showCloseButton) && (
                            <div className="flex items-start gap-3 border-b border-border-subtle p-5">

                                {icon && (
                                    <div className={`
                                        flex size-11 shrink-0 items-center
                                        justify-center rounded-xl
                                        ${variantClasses[variant]}
                                    `}>
                                        {icon}
                                    </div>
                                )}

                                <div className="min-w-0 flex-1">
                                    {title && (
                                        <h2
                                            id="dialog-title"
                                            className="text-base font-semibold text-text-title"
                                        >
                                            {title}
                                        </h2>
                                    )}

                                    {description && (
                                        <p className="mt-1 text-sm leading-5 text-text-secondary">
                                            {description}
                                        </p>
                                    )}
                                </div>

                                {showCloseButton && (
                                    <button
                                        type="button"
                                        onClick={onClose}
                                        aria-label="Fermer"
                                        className="rounded-lg p-2 text-text-muted transition hover:bg-background hover:text-text"
                                    >
                                        <X size={18} />
                                    </button>
                                )}
                            </div>
                        )}

                        {/* Content */}
                        {children && (
                            <div className="p-5">
                                {children}
                            </div>
                        )}

                        {/* Actions */}
                        {actions.length > 0 && (
                            <div className="flex flex-wrap justify-end gap-2 border-t border-border-subtle bg-background/50 p-4">
                                {actions.map((action, index) => (
                                    <button
                                        key={`${action.label}-${index}`}
                                        type="button"
                                        disabled={action.disabled || action.loading}
                                        onClick={action.onClick}
                                        className={`
                                            inline-flex items-center justify-center
                                            rounded-lg px-4 py-2.5
                                            text-sm font-medium transition
                                            disabled:cursor-not-allowed
                                            disabled:opacity-50
                                            ${buttonClasses[action.variant ?? "secondary"]}
                                        `}
                                    >
                                        {action.loading ? "Chargement..." : action.label}
                                    </button>
                                ))}
                            </div>
                        )}
                    </motion.div>
                </motion.div>
            )}
        </AnimatePresence>
    );
}
