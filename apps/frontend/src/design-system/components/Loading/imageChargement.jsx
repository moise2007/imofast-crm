
import { memo, useState } from "react";
import { Play, ImageOff } from "lucide-react";
import { useTranslation } from "react-i18next";

/* ============================================================
   IMAGE
============================================================ */

const ImageContent = memo(function ImageContent({
  src,
  alt,
  classImage,
  isVideo,
  videoSize,
  priority,
  width,
  height,
  sizes,
  srcSet,
  onLoad,
  onError
}) {
  const { t } = useTranslation();
  const [loaded, setLoaded] = useState(false);
  const [error, setError] = useState(!src);

  return (
    <div className="relative h-full w-full min-h-0 min-w-0 overflow-hidden bg-surface-muted">

      {/* IMAGE IMMÉDIATEMENT PRÉSENTE DANS LE DOM */}
      {!error && (
        <img
          src={src}
          srcSet={srcSet}
          sizes={sizes}
          alt={alt}
          width={width}
          height={height}
          loading={priority ? "eager" : "lazy"}
          fetchPriority={priority ? "high" : "auto"}
          decoding="async"
          onLoad={event => {
            setLoaded(true);
            onLoad?.(event);
          }}
          onError={event => {
            setError(true);
            onError?.(event);
          }}
          className={`
            block h-full w-full min-h-0 min-w-0
            object-cover object-center
            transition-opacity duration-200
            opacity-100
            ${classImage}
          `}
        />
      )}

      {/* CHARGEMENT */}
      {!loaded && !error && (
        <div
          aria-hidden="true"
          className="
            pointer-events-none absolute inset-0
            flex items-center justify-center
          "
        >
          <span className="sr-only">
            {t("tenant.loading", {
              defaultValue: "Chargement"
            })}
          </span>
        </div>
      )}

      {/* ERREUR */}
      {error && (
        <div className="
          absolute inset-0 flex flex-col
          items-center justify-center gap-2
          bg-surface-muted p-3 text-center
          text-text-secondary
        ">
          <ImageOff
            size={24}
            strokeWidth={1.5}
            aria-hidden="true"
          />

          <span className="text-xs">
            {t(
              isVideo
                ? "common.unavailableVideo"
                : "common.unavailableImage"
            )}
          </span>
        </div>
      )}

      {/* INDICATEUR VIDÉO */}
      {isVideo && !error && (
        <span
          aria-hidden="true"
          className="
            pointer-events-none absolute inset-0 z-10
            flex items-center justify-center
            bg-black/10
          "
        >
          <span className={`
            flex shrink-0 items-center justify-center
            rounded-full bg-black/55 text-white
            shadow-lg backdrop-blur-sm
            ${videoSize === "md" ? "size-9" : "size-14"}
          `}>
            <Play
              size={videoSize === "md" ? 17 : 25}
              fill="currentColor"
            />
          </span>
        </span>
      )}
    </div>
  );
});

/* ============================================================
   COMPOSANT PRINCIPAL
============================================================ */

const ImageAvecChargement = memo(function ImageAvecChargement({
  src,
  alt = "",
  className = "",
  classImage = "",
  isHover = true,
  onClick,
  isVideo = false,
  videoSize = "md",
  isview = false,

  // OPTIMISATION SEO / PERFORMANCE
  priority = false,
  width,
  height,
  sizes,
  srcSet,
  onLoad,
  onError
}) {
  const { t } = useTranslation();
  const interactive = typeof onClick === "function";
  const hover = !isview && isHover;

  const classes = `
    relative block h-full w-full min-h-0 min-w-0
    overflow-hidden
    ${interactive ? "cursor-pointer" : ""}
    ${interactive && hover ? "motion-safe:active:scale-[0.99]" : ""}
    ${hover ? "motion-safe:transition-transform motion-safe:duration-200 hover:scale-[0.98]" : ""}
    ${interactive ? "focus-visible:outline-2 focus-visible:outline-primary focus-visible:outline-offset-2" : ""}
    ${className}
  `;

  const content = (
    <ImageContent
      key={src || "__empty__"}
      src={src}
      alt={alt}
      classImage={classImage}
      isVideo={isVideo}
      videoSize={videoSize}
      priority={priority}
      width={width}
      height={height}
      sizes={sizes}
      srcSet={srcSet}
      onLoad={onLoad}
      onError={onError}
    />
  );

  if (interactive) {
    return (
      <button
        type="button"
        onClick={onClick}
        aria-label={alt || t("common.viewMedia")}
        className={`${classes} appearance-none border-0 p-0 text-left`}
      >
        {content}
      </button>
    );
  }

  return (
    <div className={classes}>
      {content}
    </div>
  );
});

export default ImageAvecChargement;
