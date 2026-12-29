
import Router from "./routes/app.routes";

import { useSnackBarStore } from "./store/snackbarStore";
import { useLoadingStore } from "./store/loading";

import { SnackBar } from "./design-system/components/Alert/snackBar";
import Loading from "./design-system/components/Loading/simpleLoading";
import TitleBar from "./design-system/patterns/TitleBar";

export default function App() {
  // Gestion du chargement
  const isLoading = useLoadingStore(
    (state) => state.isLoading
  );

  // Gestion des notifications
  const snackBars = useSnackBarStore(
    (state) => state.snacksBar
  );

  return (
    <div className="flex h-screen w-full flex-col">

      {/* Barre de titre custom Electron (remplace la barre native) */}
      <TitleBar />

      {/* Indicateur de chargement */}
      {isLoading && <Loading />}

      {/* Notifications */}
      {snackBars.length > 0 && (
        <div
          className="
            pointer-events-none fixed z-1001
            flex w-full max-w-160 flex-col
            items-center gap-2
            inset-x-0 top-2 mx-auto px-2
            lg:inset-x-auto lg:right-4
            lg:bottom-4 lg:top-auto
            lg:mx-0 lg:w-auto
            lg:max-w-none lg:items-end lg:px-0
          "
          aria-live="polite"
        >
          {snackBars.slice(0, 2).map((snack) => (
            <div
              key={snack.id}
              className="pointer-events-auto"
            >
              <SnackBar
                id={snack.id}
                type={snack.type}
                duree={snack.duree}
                title={snack.title}
                description={snack.description}
              />
            </div>
          ))}
        </div>
      )}

      {/* Navigation */}
      <div className="min-h-0 flex-1 overflow-y-auto">
        <Router />
      </div>

    </div>
  );
}
