
import type { InputHTMLAttributes } from "react";

type FieldProps = InputHTMLAttributes<HTMLInputElement> & {
    label: string;
    required?: boolean;
};

export default function Field({
    label,
    required = false,
    className = "",
    ...props
}: FieldProps) {
    return (
        <div className="w-full">
            <label className="mb-1.5 block text-sm font-medium text-text-title">
                {label}
                {required && (
                    <span className="ml-1 text-error">*</span>
                )}
            </label>

            <input
                {...props}
                required={required}
                className={`
                    w-full rounded-lg border border-border
                    bg-background px-3 py-2.5
                    text-sm text-text outline-none
                    placeholder:text-text-muted
                    transition-colors
                    focus:border-primary
                    focus:ring-2 focus:ring-primary/10
                    disabled:cursor-not-allowed
                    disabled:opacity-50
                    ${className}
                `}
            />
        </div>
    );
}
