import logoImg from "../../../assets/logo.png";

export default function Logo({ className = "", size=32 }) {
  return (
    <div className={`flex items-center justify-center gap-2 ${className}`}>
      <span className="seasonal-logo"><img style={{maxWidth: `${size}px`}} className=" md:w-12.5 bg-white/90 rounded-lg " src={logoImg} alt={"logo de l'entreprise imoFast"} /></span>
      <p className="font-bold text-lg sm:text-xl  whitespace-nowrap">
        ImoFast<span className="text-primary">{" "}CRM</span>
      </p>
    </div>
  );
}

export function LogoSimple({ className = "", size=32 }) {
  return (
    <div className={`flex items-center justify-center gap-2 ${className}`}>
      <span className="seasonal-logo"><img style={{maxWidth: `${size}px`}} className=" md:w-12.5  rounded-lg " src={logoImg} alt={"logo de l'entreprise imoFast"} /></span>
    </div>
  );
}


export function LogoSvg({ size = 48 }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 100 100"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
    >
      <defs>
        <linearGradient id="doorGrad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#60a5fa" />
          <stop offset="100%" stopColor="#2563eb" />
        </linearGradient>
      </defs>
      <polygon points="50,5 95,40 85,40 85,90 15,90 15,40 5,40" fill="#0d2257" />
      <rect x="15" y="55" width="20" height="35" fill="#1a3a6e" />
      <polygon points="50,30 72,50 28,50" fill="white" />
      <rect x="33" y="50" width="34" height="40" fill="url(#doorGrad)" />
      <polygon points="53,58 44,72 50,72 47,84 56,68 50,68" fill="white" />
    </svg>
  )
}