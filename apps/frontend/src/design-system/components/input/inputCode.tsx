
import { useRef, useState, useEffect } from "react";

const LENGTH = 6;

type InputCodeProps = {
    label?: string;
    isView?: boolean;
    value?: string;
    textError?: string;
    length?: number;
    onChangeValue?: (val: string) => void;
};

export default function InputCode({
    label,
    isView = true,
    value = "",
    textError,
    length = LENGTH,
    onChangeValue
}: InputCodeProps) {

    const divRef = useRef<HTMLDivElement>(null);

    const [valueTab, setValueTab] = useState<string[]>(
        () => Array.from({ length }, (_, i) => value[i] || "")
    );

    const [activeIndex, setActiveIndex] = useState(0);

    useEffect(() => {
        setValueTab(
            Array.from({ length }, (_, i) => value[i] || "")
        );
    }, [value, length]);

    function updateValue(tab: string[]) {
        setValueTab(tab);
        onChangeValue?.(tab.join(""));
    }

    function focusInput(index: number) {
        const inputs = divRef.current?.querySelectorAll("input");
        const target = Math.max(0, Math.min(index, length - 1));

        inputs?.[target]?.focus();
        setActiveIndex(target);
    }

    function handleChange(index: number, val: string) {
        // Accepter uniquement les chiffres
        const digits = val.replace(/\D/g, "");

        if (!digits) {
            const tab = [...valueTab];
            tab[index] = "";
            updateValue(tab);
            return;
        }

        const tab = [...valueTab];

        // Gestion du collage ou de plusieurs chiffres
        if (digits.length > 1) {
            digits.split("").slice(0, length - index)
                .forEach((digit, i) => {
                    tab[index + i] = digit;
                });

            updateValue(tab);
            focusInput(Math.min(index + digits.length, length - 1));
            return;
        }

        tab[index] = digits[0];
        updateValue(tab);

        if (index < length - 1) {
            focusInput(index + 1);
        }
    }

    function handleKeyDown(
        index: number,
        e: React.KeyboardEvent<HTMLInputElement>
    ) {
        if (e.key === "Backspace") {
            e.preventDefault();

            const tab = [...valueTab];

            if (tab[index]) {
                tab[index] = "";
                updateValue(tab);
            } else if (index > 0) {
                tab[index - 1] = "";
                updateValue(tab);
                focusInput(index - 1);
            }

            return;
        }

        if (e.key === "ArrowLeft" && index > 0) {
            focusInput(index - 1);
        }

        if (e.key === "ArrowRight" && index < length - 1) {
            focusInput(index + 1);
        }
    }

    function handlePaste(e: React.ClipboardEvent<HTMLInputElement>) {
        e.preventDefault();

        const digits = e.clipboardData
            .getData("text")
            .replace(/\D/g, "")
            .slice(0, length);

        if (!digits) return;

        const tab = Array.from(
            { length },
            (_, i) => digits[i] || ""
        );

        updateValue(tab);
        focusInput(Math.min(digits.length, length - 1));
    }

    return (
        <div className="w-full space-y-4">

            {label && (
                <div className="space-y-1">
                    <p className="text-sm sm:text-base font-semibold text-gray-800">
                        {label}
                    </p>
                    <p className="text-xs sm:text-sm text-gray-500">
                        Saisissez le code de vérification à {length} chiffres.
                    </p>
                </div>
            )}

            <div
                ref={divRef}
                className="flex items-center justify-center sm:justify-start gap-2 sm:gap-3 md:gap-4 w-full"
            >
                {valueTab.map((val, index) => (
                    <input
                        key={index}
                        type={isView ? "text" : "password"}
                        inputMode="numeric"
                        autoComplete="one-time-code"
                        maxLength={length}
                        value={val}
                        onFocus={() => setActiveIndex(index)}
                        onChange={(e) => handleChange(index, e.target.value)}
                        onKeyDown={(e) => handleKeyDown(index, e)}
                        onPaste={handlePaste}
                        aria-label={`Chiffre ${index + 1} sur ${length}`}
                        className={`
                            min-w-0 flex-1
                            max-w-[52px]
                            h-12 sm:h-14 md:h-16
                            rounded-xl
                            border-2
                            text-center
                            text-lg sm:text-xl md:text-2xl
                            font-bold
                            outline-none
                            transition-all duration-200
                            ${
                                textError
                                ? "border-red-400 bg-red-50 text-red-600"
                                : activeIndex === index
                                ? "border-primary bg-primary/5 shadow-md shadow-primary/10"
                                : val
                                ? "border-primary/40 bg-primary/5 text-primary"
                                : "border-gray-200 bg-gray-50 hover:border-gray-300"
                            }
                            focus:border-primary
                            focus:bg-white
                            focus:ring-4
                            focus:ring-primary/10
                        `}
                    />
                ))}
            </div>

            {textError && (
                <p className="flex items-center gap-2 text-sm text-red-500">
                    <span>!</span>
                    {textError}
                </p>
            )}

        </div>
    );
}
