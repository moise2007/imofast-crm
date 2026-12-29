import InterfaceText from "../../../i18n/InterfaceText";
import { useLoadingStore } from "../../../store/loading";
import { useEffect } from "react";
import "../../tokens/component/loading.css";

export default function Loading() {
    const { text, percentage, rotateMessage, isLoading } = useLoadingStore();
    const progress = Number(percentage) || 0;
    const showProgress = progress > 0 && progress < 100;

    useEffect(()=>{
        if(!isLoading) return
        const id = setInterval(rotateMessage, 3000)
        return ()=> clearInterval(id)
    },[isLoading, rotateMessage])

    return (
        <div className="containerLoadingPage relative z-9999 flex flex-col items-center justify-center">
            <div className="relative flex h-28 w-28 items-center justify-center">
                {showProgress ? (
                    <>
                        <svg className="h-28 w-28 -rotate-90" viewBox="0 0 100 100">
                            <circle
                                cx="50"
                                cy="50"
                                r="42"
                                fill="none"
                                stroke="currentColor"
                                strokeWidth="8"
                                className="text-gray-200 dark:text-gray-800"
                            />
                            <circle
                                cx="50"
                                cy="50"
                                r="42"
                                fill="none"
                                stroke="currentColor"
                                strokeWidth="8"
                                strokeLinecap="round"
                                className="text-primary transition-all duration-300"
                                strokeDasharray={2 * Math.PI * 42}
                                strokeDashoffset={
                                    2 * Math.PI * 42 * (1 - progress / 100)
                                }
                            />
                        </svg>

                        <span className="absolute text-xl font-bold text-text">
                            {progress}%
                        </span>
                    </>
                ) : (
                    <div className="loading" />
                )}
            </div>

            <div className="mt-6 flex flex-col items-center gap-2">
                <p className="text-center text-lg font-semibold text-text tracking-wide">
                    {text}
                </p>
                <p className="text-center text-sm text-neutral-400 opacity-80"> <InterfaceText id="interfaceCopy.text_bac2d9e2bd" /> </p>
            </div>
        </div>
    );
}
