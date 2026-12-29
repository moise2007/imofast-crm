
import { useCallback, useEffect, useRef, useState } from "react";

export type InternetStatus = "checking" | "online" | "offline";

const INTERNET_CHECK_URL = "https://www.google.com/generate_204";

const CHECK_INTERVAL = 2000;
const REQUEST_TIMEOUT = 3000;

export function useInternetStatus(): InternetStatus {
    const [status, setStatus] = useState<InternetStatus>("checking");

    const mountedRef = useRef(false);
    const controllerRef = useRef<AbortController | null>(null);
    const timeoutRef = useRef<number | null>(null);
    const requestIdRef = useRef(0);
    const checkingRef = useRef(false);

    const checkInternet = useCallback(async () => {
        if (!mountedRef.current || checkingRef.current) {
            return;
        }

        checkingRef.current = true;

        const controller = new AbortController();
        controllerRef.current = controller;

        const requestId = ++requestIdRef.current;

        timeoutRef.current = window.setTimeout(() => {
            controller.abort();
        }, REQUEST_TIMEOUT);

        try {
            await fetch(
                `${INTERNET_CHECK_URL}?t=${Date.now()}`,
                {
                    method: "GET",
                    mode: "no-cors",
                    cache: "no-store",
                    signal: controller.signal,
                }
            );

            if (
                mountedRef.current &&
                requestId === requestIdRef.current
            ) {
                setStatus("online");
            }

        } catch {
            if (
                mountedRef.current &&
                requestId === requestIdRef.current
            ) {
                setStatus("offline");
            }

        } finally {
            if (timeoutRef.current !== null) {
                window.clearTimeout(timeoutRef.current);
                timeoutRef.current = null;
            }

            if (requestId === requestIdRef.current) {
                controllerRef.current = null;
                checkingRef.current = false;
            }
        }
    }, []);

    useEffect(() => {
        mountedRef.current = true;

        // Vérification immédiate
        void checkInternet();

        // Vérifier immédiatement après un changement réseau
        const handleOnline = () => {
            void checkInternet();
        };

        const handleOffline = () => {
            controllerRef.current?.abort();

            requestIdRef.current++;
            checkingRef.current = false;

            setStatus("offline");
        };

        window.addEventListener("online", handleOnline);
        window.addEventListener("offline", handleOffline);

        // Surveillance continue
        const interval = window.setInterval(() => {
            void checkInternet();
        }, CHECK_INTERVAL);

        return () => {
            mountedRef.current = false;

            controllerRef.current?.abort();

            if (timeoutRef.current !== null) {
                window.clearTimeout(timeoutRef.current);
            }

            requestIdRef.current++;
            checkingRef.current = false;

            window.removeEventListener("online", handleOnline);
            window.removeEventListener("offline", handleOffline);

            window.clearInterval(interval);
        };
    }, [checkInternet]);

    return status;
}
