import { useEffect, useState } from "react";
import { Copy, Minus, Square, X } from "lucide-react";
import { LogoSimple } from "../components/Logo/logo";

export default function TitleBar() {
  const [isMaximized, setIsMaximized] = useState(false);

  const windowControls = window.desktop?.window;
  const isMac = window.desktop?.platform === "darwin";

  useEffect(() => {
    if (!windowControls) return;

    let mounted = true;

    void windowControls.isMaximized().then((value) => {
      if (mounted) setIsMaximized(value);
    });

    const unsubscribe = windowControls.onMaximizeChange(setIsMaximized);

    return () => {
      mounted = false;
      unsubscribe();
    };
  }, [windowControls]);

  if (!windowControls) return null;

  const handleToggleMaximize = async () => {
    setIsMaximized(await windowControls.toggleMaximize());
  };

  return (
    <div
      className="flex h-10 shrink-0 select-none items-center  bg-surface text-text-secondary [-webkit-app-region:drag]"
      onDoubleClick={() => void handleToggleMaximize()}
    >
      <div className="flex min-w-0 items-center gap-2 px-3">
        {isMac && <span className="w-16 shrink-0" aria-hidden="true" />}
        <LogoSimple size={22} />
        <span className="truncate text-xs font-semibold tracking-wide">
          ImoFast CRM
        </span>
      </div>

      <div className="flex-1" />

      {!isMac && (
        <div className="flex h-full shrink-0 items-stretch [-webkit-app-region:no-drag]">
          <button
            type="button"
            aria-label="Réduire la fenêtre"
            title="Réduire"
            onClick={() => void windowControls.minimize()}
            className="flex w-11 items-center justify-center transition-colors hover:bg-background hover:text-text-title"
          >
            <Minus size={16} />
          </button>

          <button
            type="button"
            aria-label={isMaximized ? "Restaurer la fenêtre" : "Agrandir la fenêtre"}
            title={isMaximized ? "Restaurer" : "Agrandir"}
            onClick={() => void handleToggleMaximize()}
            className="flex w-11 items-center justify-center transition-colors hover:bg-background hover:text-text-title"
          >
            {isMaximized ? <Copy size={14} /> : <Square size={13} />}
          </button>

          <button
            type="button"
            aria-label="Fermer la fenêtre"
            title="Fermer"
            onClick={() => void windowControls.close()}
            className="flex w-11 items-center justify-center transition-colors hover:bg-red-500 hover:text-white"
          >
            <X size={17} />
          </button>
        </div>
      )}
    </div>
  );
}
