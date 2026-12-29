
import type { SelectHTMLAttributes } from "react";

export type SelectOption = {
    label: string;
    value: string;
    disabled?: boolean;
};

type SelectFieldProps = SelectHTMLAttributes<HTMLSelectElement> & {
    label: string;
    options: SelectOption[];
    placeholder?: string;
    required?: boolean;
};

export default function SelectField({
    label,
    options,
    placeholder = "Sélectionner...",
    required = false,
    className = "",
    ...props
}: SelectFieldProps) {
    return (
        <div className="w-full">
            <label className="mb-1.5 block text-sm font-medium text-text-title">
                {label}
                {required && (
                    <span className="ml-1 text-error">*</span>
                )}
            </label>

            <select
                {...props}
                required={required}
                className={`
                    w-full rounded-lg border border-border
                    bg-background px-3 py-2.5
                    text-sm text-text outline-none
                    transition-colors
                    focus:border-primary
                    focus:ring-2 focus:ring-primary/10
                    disabled:cursor-not-allowed
                    disabled:opacity-50
                    ${className}
                `}
            >
                <option value="">{placeholder}</option>

                {options.map((option) => (
                    <option
                        key={option.value}
                        value={option.value}
                        disabled={option.disabled}
                    >
                        {option.label}
                    </option>
                ))}
            </select>
        </div>
    );
}
