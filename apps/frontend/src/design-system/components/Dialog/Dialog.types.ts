
import type { ReactNode } from "react";

export type DialogVariant =
    | "default"
    | "success"
    | "warning"
    | "danger"
    | "info";

export type DialogAction = {
    label: string;
    onClick: () => void;
    variant?: "primary" | "secondary" | "danger" | "ghost";
    loading?: boolean;
    disabled?: boolean;
};

export type DialogProps = {
    open: boolean;
    onClose: () => void;

    title?: string;
    description?: string;
    children?: ReactNode;

    icon?: ReactNode;
    variant?: DialogVariant;

    actions?: DialogAction[];

    width?: "sm" | "md" | "lg" | "xl";
    closeOnOverlay?: boolean;
    showCloseButton?: boolean;

    className?: string;
};
