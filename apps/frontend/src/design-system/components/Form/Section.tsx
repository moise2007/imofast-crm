
import type { ReactNode } from "react";

type SectionProps = {
    title: string;
    description?: string;
    icon?: ReactNode;
    children: ReactNode;
    className?: string;
};

export default function Section({
    title,
    description,
    icon,
    children,
    className = "",
}: SectionProps) {
    return (
        <section className={`space-y-4 ${className}`}>
            <div className="flex items-center gap-3">
                {icon && (
                    <div className="
                        flex size-9 shrink-0 items-center
                        justify-center rounded-lg
                        bg-primary-subtle text-primary
                    ">
                        {icon}
                    </div>
                )}

                <div>
                    <h3 className="text-sm font-semibold text-text-title">
                        {title}
                    </h3>

                    {description && (
                        <p className="mt-0.5 text-xs text-text-secondary">
                            {description}
                        </p>
                    )}
                </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                {children}
            </div>
        </section>
    );
}
