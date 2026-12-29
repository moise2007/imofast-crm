
interface HouseLoadingProps {
  text?: string;
  size?: number;
}

export default function HouseLoading({
  text,
  size = 80,
}: HouseLoadingProps) {
  return (
    <div className="flex flex-col items-center justify-center gap-4">
      <svg
        width={size}
        height={size}
        viewBox="0 0 100 100"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        role="status"
        aria-label={text || "Chargement en cours"}
      >
        {/* Base de la maison */}
        <path
          d="M20 45 L50 20 L80 45 L80 82 L20 82 Z"
          stroke="currentColor"
          strokeWidth="4"
          strokeLinejoin="round"
          className="text-border-input/15"
        />

        {/* Contour animé */}
        <path
          d="M20 45 L50 20 L80 45 L80 82 L20 82 Z"
          stroke="currentColor"
          strokeWidth="4"
          strokeLinecap="round"
          strokeLinejoin="round"
          className="text-primary"
          strokeDasharray="220"
          strokeDashoffset="220"
        >
          <animate
            attributeName="stroke-dashoffset"
            values="220;0;0;-220"
            keyTimes="0;0.5;0.7;1"
            dur="2s"
            repeatCount="indefinite"
          />
        </path>

        {/* Porte animée */}
        <rect
          x="42"
          y="58"
          width="16"
          height="24"
          rx="2"
          fill="currentColor"
          className="text-primary"
          opacity="0"
        >
          <animate
            attributeName="opacity"
            values="0;0;1;1;0"
            keyTimes="0;0.5;0.65;0.9;1"
            dur="2s"
            repeatCount="indefinite"
          />
        </rect>

        {/* Point lumineux au sommet */}
        <circle
          cx="50"
          cy="20"
          r="3"
          fill="currentColor"
          className="text-primary"
        >
          <animate
            attributeName="r"
            values="2;4;2"
            dur="1s"
            repeatCount="indefinite"
          />

          <animate
            attributeName="opacity"
            values="0.4;1;0.4"
            dur="1s"
            repeatCount="indefinite"
          />
        </circle>
      </svg>

      {text && (
        <p className="text-secondText text-sm font-medium">
          {text}
        </p>
      )}
    </div>
  );
}
