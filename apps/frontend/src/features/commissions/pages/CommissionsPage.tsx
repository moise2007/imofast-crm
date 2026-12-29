// import { useEffect, useMemo, useState, type FormEvent } from "react";
// import {
//   Wallet,
//   TrendingUp,
//   TrendingDown,
//   Plus,
//   X,
//   Check,
//   CalendarDays,
//   ChevronLeft,
//   ChevronRight,
//   History,
//   BarChart3,
//   Receipt,
//   MapPin,
//   Trash2,
//   Home,
//   Building,
//   Building2,
//   BedDouble,
//   Briefcase,
//   Store,
//   Trees,
//   type LucideIcon,
// } from "lucide-react";

// import {
//   AreaChart,
//   Area,
//   CartesianGrid,
//   XAxis,
//   YAxis,
//   Tooltip,
//   ResponsiveContainer,
// } from "recharts";

// /* =====================================================
//    1. TYPES
// ===================================================== */

// type Tab = "statistics" | "history";
// type Interval = "week" | "month" | "year";
// type HistoryMode = "period" | "day";

// interface Commission {
//   id: string;
//   amount: number;
//   city: string;
//   neighborhood: string;
//   propertyType: string;
//   description: string;
//   date: string;
//   createdAt: string;
// }

// type NewCommission = Omit<Commission, "id" | "createdAt">;

// interface ChartPoint {
//   label: string;
//   value: number;
// }

// interface CommissionGroup {
//   key: string;
//   label: string;
//   commissions: Commission[];
//   total: number;
// }

// /* =====================================================
//    2. CONSTANTES
// ===================================================== */

// const INTERVAL_OPTIONS = [
//   { value: "week", label: "Semaine" },
//   { value: "month", label: "Mois" },
//   { value: "year", label: "Année" },
// ] as const;

// const PROPERTY_TYPES = [
//   "Studio",
//   "Appartement",
//   "Maison",
//   "Bureau",
//   "Boutique",
//   "Terrain",
//   "Autre",
// ] as const;

// const PROPERTY_ICONS: Record<string, LucideIcon> = {
//   Studio: BedDouble,
//   Appartement: Building,
//   Maison: Home,
//   Bureau: Briefcase,
//   Boutique: Store,
//   Terrain: Trees,
//   Autre: Building2,
// };

// /* =====================================================
//    3. UTILITAIRES DE DATES
// ===================================================== */

// function parseDate(value: string) {
//   const [year, month, day] = value.split("-").map(Number);
//   return new Date(year, month - 1, day);
// }

// function toISODate(date: Date) {
//   const year = date.getFullYear();
//   const month = String(date.getMonth() + 1).padStart(2, "0");
//   const day = String(date.getDate()).padStart(2, "0");
//   return `${year}-${month}-${day}`;
// }

// function addDays(date: Date, days: number) {
//   const result = new Date(date);
//   result.setDate(result.getDate() + days);
//   return result;
// }

// function getMonday(date: Date) {
//   const result = new Date(date);
//   const day = result.getDay();
//   result.setDate(result.getDate() + (day === 0 ? -6 : 1 - day));
//   return result;
// }

// function getEndOfMonth(date: Date) {
//   return new Date(date.getFullYear(), date.getMonth() + 1, 0);
// }

// function getPeriodBounds(date: Date, interval: Interval) {
//   if (interval === "week") {
//     const start = getMonday(date);
//     return { start, end: addDays(start, 6) };
//   }

//   if (interval === "month") {
//     return {
//       start: new Date(date.getFullYear(), date.getMonth(), 1),
//       end: getEndOfMonth(date),
//     };
//   }

//   return {
//     start: new Date(date.getFullYear(), 0, 1),
//     end: new Date(date.getFullYear(), 11, 31),
//   };
// }

// /** Décale une date d'une période (sans déborder sur le mois suivant : 31 janv. → 28 févr.). */
// function shiftDate(date: Date, interval: Interval, direction: number) {
//   if (interval === "week") return addDays(date, direction * 7);

//   const monthShift = interval === "month" ? direction : direction * 12;
//   const target = new Date(date.getFullYear(), date.getMonth() + monthShift, 1);
//   const lastDay = getEndOfMonth(target).getDate();
//   target.setDate(Math.min(date.getDate(), lastDay));
//   return target;
// }

// function formatDate(date: Date, options?: Intl.DateTimeFormatOptions) {
//   return new Intl.DateTimeFormat("fr-FR", options).format(date);
// }

// function formatRange(start: Date, end: Date) {
//   return `${formatDate(start, { day: "numeric", month: "short" })} – ${formatDate(
//     end,
//     { day: "numeric", month: "short", year: "numeric" }
//   )}`;
// }

// function getPeriodLabel(date: Date, interval: Interval) {
//   if (interval === "week") {
//     const { start } = getPeriodBounds(date, "week");
//     return `Semaine du ${formatDate(start, { day: "numeric", month: "long" })}`;
//   }

//   if (interval === "month") {
//     return formatDate(date, { month: "long", year: "numeric" });
//   }

//   return String(date.getFullYear());
// }

// function isDateBetween(date: string, start: Date, end: Date) {
//   const value = parseDate(date).getTime();
//   const startTime = new Date(start).setHours(0, 0, 0, 0);
//   const endTime = new Date(end).setHours(23, 59, 59, 999);
//   return value >= startTime && value <= endTime;
// }

// /* =====================================================
//    4. FORMATAGE & CALCULS
// ===================================================== */

// function formatMoney(amount: number) {
//   return (
//     new Intl.NumberFormat("fr-FR", { maximumFractionDigits: 0 }).format(
//       amount
//     ) + " FCFA"
//   );
// }

// function formatCompactMoney(amount: number) {
//   return new Intl.NumberFormat("fr-FR", {
//     notation: "compact",
//     maximumFractionDigits: 1,
//   }).format(amount);
// }

// function sumAmounts(commissions: Commission[]) {
//   return commissions.reduce((total, item) => total + item.amount, 0);
// }

// function filterByPeriod(commissions: Commission[], start: Date, end: Date) {
//   return commissions.filter((item) => isDateBetween(item.date, start, end));
// }

// function getChartPoints(
//   commissions: Commission[],
//   anchor: Date,
//   interval: Interval
// ): ChartPoint[] {
//   const bounds = getPeriodBounds(anchor, interval);

//   if (interval === "week") {
//     return Array.from({ length: 7 }, (_, index) => {
//       const day = addDays(bounds.start, index);
//       return {
//         label: formatDate(day, { weekday: "short" }),
//         value: sumAmounts(filterByPeriod(commissions, day, day)),
//       };
//     });
//   }

//   if (interval === "month") {
//     const weeks = Math.ceil(bounds.end.getDate() / 7);

//     return Array.from({ length: weeks }, (_, index) => {
//       const start = addDays(bounds.start, index * 7);
//       const end = addDays(start, 6);
//       const finalEnd = end > bounds.end ? bounds.end : end;

//       return {
//         label: `Sem. ${index + 1}`,
//         value: sumAmounts(filterByPeriod(commissions, start, finalEnd)),
//       };
//     });
//   }

//   return Array.from({ length: 12 }, (_, index) => {
//     const start = new Date(anchor.getFullYear(), index, 1);
//     return {
//       label: formatDate(start, { month: "short" }),
//       value: sumAmounts(filterByPeriod(commissions, start, getEndOfMonth(start))),
//     };
//   });
// }

// function getTypeBreakdown(commissions: Commission[]) {
//   const map = new Map<string, { count: number; total: number }>();

//   commissions.forEach((item) => {
//     const current = map.get(item.propertyType) ?? { count: 0, total: 0 };
//     map.set(item.propertyType, {
//       count: current.count + 1,
//       total: current.total + item.amount,
//     });
//   });

//   return Array.from(map.entries())
//     .map(([type, data]) => ({ type, ...data }))
//     .sort((a, b) => b.total - a.total);
// }

// function buildHistoryGroups(
//   commissions: Commission[],
//   mode: HistoryMode,
//   interval: Interval
// ): CommissionGroup[] {
//   const groups = new Map<string, CommissionGroup>();

//   commissions.forEach((commission) => {
//     const date = parseDate(commission.date);
//     let key: string;
//     let label: string;

//     if (mode === "day") {
//       key = commission.date;
//       label = formatDate(date, { day: "numeric", month: "long", year: "numeric" });
//     } else if (interval === "week") {
//       const monday = getMonday(date);
//       key = toISODate(monday);
//       label = `Semaine du ${formatDate(monday, {
//         day: "numeric",
//         month: "long",
//         year: "numeric",
//       })}`;
//     } else if (interval === "month") {
//       key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
//       label = formatDate(date, { month: "long", year: "numeric" });
//     } else {
//       key = String(date.getFullYear());
//       label = key;
//     }

//     const group = groups.get(key) ?? { key, label, commissions: [], total: 0 };
//     group.commissions.push(commission);
//     group.total += commission.amount;
//     groups.set(key, group);
//   });

//   return Array.from(groups.values())
//     .map((group) => ({
//       ...group,
//       commissions: [...group.commissions].sort((a, b) =>
//         b.date.localeCompare(a.date)
//       ),
//     }))
//     .sort((a, b) => b.key.localeCompare(a.key));
// }

// /* =====================================================
//    5. DONNÉES DE TEST
// ===================================================== */

// function createTestCommissions(): Commission[] {
//   const today = new Date();

//   const samples = [
//     ["Yaoundé", "Odza", "Appartement", 45000, 0],
//     ["Yaoundé", "Bastos", "Studio", 30000, 2],
//     ["Douala", "Bonamoussadi", "Appartement", 55000, 4],
//     ["Yaoundé", "Mimboman", "Studio", 25000, 6],
//     ["Douala", "Akwa", "Bureau", 70000, 9],
//     ["Yaoundé", "Nkolbisson", "Terrain", 85000, 13],
//     ["Yaoundé", "Emana", "Appartement", 40000, 18],
//     ["Bafoussam", "Centre-ville", "Boutique", 35000, 25],
//     ["Douala", "Makepe", "Appartement", 60000, 35],
//     ["Yaoundé", "Essos", "Studio", 28000, 45],
//     ["Yaoundé", "Ngousso", "Appartement", 50000, 55],
//     ["Douala", "Deido", "Terrain", 95000, 65],
//     ["Yaoundé", "Nlongkak", "Bureau", 65000, 80],
//     ["Garoua", "Centre-ville", "Boutique", 40000, 100],
//     ["Douala", "Logbessou", "Studio", 32000, 130],
//     ["Yaoundé", "Biyem-Assi", "Appartement", 45000, 160],
//     ["Kribi", "Centre-ville", "Terrain", 120000, 195],
//     ["Douala", "Bonapriso", "Appartement", 80000, 225],
//     ["Yaoundé", "Mvog-Ada", "Studio", 30000, 260],
//     ["Bafoussam", "Tamdja", "Appartement", 45000, 300],
//     ["Douala", "Bonabéri", "Terrain", 90000, 335],
//     ["Yaoundé", "Anguissa", "Appartement", 50000, 370],
//   ] as const;

//   return samples.map(([city, neighborhood, propertyType, amount, daysAgo], i) => {
//     const date = toISODate(addDays(today, -daysAgo));
//     return {
//       id: `test-${i + 1}`,
//       city,
//       neighborhood,
//       propertyType,
//       amount,
//       description: `${propertyType} à ${neighborhood}, ${city}`,
//       date,
//       createdAt: new Date(date).toISOString(),
//     };
//   });
// }

// /* =====================================================
//    6. COMPOSANTS DE BASE (réutilisables)
// ===================================================== */

// /** Sélecteur à pastilles (Semaine / Mois / Année, Par période / Date précise…) */
// function Segmented<T extends string>({
//   options,
//   value,
//   onChange,
// }: {
//   options: readonly { value: T; label: string }[];
//   value: T;
//   onChange: (value: T) => void;
// }) {
//   return (
//     <div className="inline-flex gap-1 rounded-xl bg-background-muted p-1">
//       {options.map((option) => {
//         const active = option.value === value;
//         return (
//           <button
//             key={option.value}
//             type="button"
//             onClick={() => onChange(option.value)}
//             aria-pressed={active}
//             className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold transition ${
//               active
//                 ? "bg-surface text-text-title shadow-sm"
//                 : "text-text-tertiary hover:text-text-title"
//             }`}
//           >
//             {option.label}
//           </button>
//         );
//       })}
//     </div>
//   );
// }

// /** Barre de navigation dans le temps : précédent / libellé / suivant + date + aujourd'hui */
// function PeriodNavigator({
//   label,
//   sublabel,
//   date,
//   onPrev,
//   onNext,
//   onDateChange,
//   onToday,
// }: {
//   label: string;
//   sublabel?: string;
//   date: string;
//   onPrev: () => void;
//   onNext: () => void;
//   onDateChange: (value: string) => void;
//   onToday: () => void;
// }) {
//   const arrowClass =
//     "flex size-9 shrink-0 items-center justify-center rounded-lg border border-border bg-surface text-text-secondary transition hover:bg-background-hover";

//   return (
//     <div className="flex flex-wrap items-center justify-between gap-3">
//       <div className="flex items-center gap-3">
//         <button type="button" onClick={onPrev} aria-label="Période précédente" className={arrowClass}>
//           <ChevronLeft size={18} />
//         </button>

//         <div className="min-w-[10rem]">
//           <p className="text-sm font-bold capitalize text-text-title">{label}</p>
//           {sublabel && <p className="text-xs text-text-muted">{sublabel}</p>}
//         </div>

//         <button type="button" onClick={onNext} aria-label="Période suivante" className={arrowClass}>
//           <ChevronRight size={18} />
//         </button>
//       </div>

//       <div className="flex items-center gap-2">
//         <label className="flex items-center gap-2 rounded-lg border border-border bg-surface px-3 py-2 focus-within:border-primary">
//           <CalendarDays size={15} className="text-text-muted" />
//           <input
//             type="date"
//             value={date}
//             onChange={(event) => event.target.value && onDateChange(event.target.value)}
//             className="w-32 bg-transparent text-xs text-text-title outline-none"
//           />
//         </label>

//         <button
//           type="button"
//           onClick={onToday}
//           className="rounded-lg border border-border bg-surface px-3 py-2 text-xs font-semibold text-text-secondary transition hover:bg-background-hover"
//         >
//           Aujourd'hui
//         </button>
//       </div>
//     </div>
//   );
// }

// function StatCard({
//   title,
//   value,
//   hint,
//   icon: Icon,
//   trend,
// }: {
//   title: string;
//   value: string;
//   hint?: string;
//   icon: LucideIcon;
//   trend?: number | null;
// }) {
//   const positive = (trend ?? 0) >= 0;

//   return (
//     <div className="rounded-2xl border border-border bg-surface p-5">
//       <div className="flex items-start justify-between">
//         <div className="flex size-10 items-center justify-center rounded-xl bg-primary-subtle text-primary">
//           <Icon size={19} />
//         </div>

//         {trend !== null && trend !== undefined && (
//           <span
//             className={`inline-flex items-center gap-1 rounded-full px-2 py-1 text-[11px] font-semibold ${
//               positive
//                 ? "bg-success-subtle text-success-text"
//                 : "bg-error-subtle text-error-text"
//             }`}
//           >
//             {positive ? <TrendingUp size={12} /> : <TrendingDown size={12} />}
//             {positive ? "+" : ""}
//             {Math.round(trend)} %
//           </span>
//         )}
//       </div>

//       <p className="mt-4 text-xl font-bold tabular-nums text-text-title">{value}</p>
//       <p className="mt-0.5 text-sm font-medium text-text-secondary">{title}</p>
//       {hint && <p className="mt-1 text-xs text-text-muted">{hint}</p>}
//     </div>
//   );
// }

// function EmptyState({ onAdd }: { onAdd: () => void }) {
//   return (
//     <div className="rounded-2xl border border-dashed border-border bg-surface px-5 py-14 text-center">
//       <div className="mx-auto flex size-14 items-center justify-center rounded-2xl bg-primary-subtle text-primary">
//         <Receipt size={25} />
//       </div>

//       <h3 className="mt-4 font-bold text-text-title">Aucune commission sur cette période</h3>

//       <p className="mx-auto mt-2 max-w-sm text-sm leading-6 text-text-secondary">
//         Change de période ou ajoute une commission pour l'afficher ici.
//       </p>

//       <button
//         type="button"
//         onClick={onAdd}
//         className="mt-5 inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground transition hover:bg-primary-hover"
//       >
//         <Plus size={16} />
//         Ajouter une commission
//       </button>
//     </div>
//   );
// }

// /* =====================================================
//    7. GRAPHIQUE
// ===================================================== */

// function CommissionChart({ data }: { data: ChartPoint[] }) {
//   return (
//     <div className="h-[280px] w-full text-text-muted">
//       <ResponsiveContainer width="100%" height="100%">
//         <AreaChart data={data} margin={{ top: 20, right: 10, left: 0, bottom: 0 }}>
//           <defs>
//             <linearGradient id="commissionAreaGradient" x1="0" y1="0" x2="0" y2="1">
//               <stop offset="0%" stopColor="var(--color-primary)" stopOpacity={0.22} />
//               <stop offset="95%" stopColor="var(--color-primary)" stopOpacity={0.01} />
//             </linearGradient>
//           </defs>

//           <CartesianGrid
//             strokeDasharray="4 5"
//             vertical={false}
//             stroke="var(--color-divider)"
//           />

//           <XAxis
//             dataKey="label"
//             axisLine={false}
//             tickLine={false}
//             tick={{ fontSize: 11, fill: "currentColor" }}
//             dy={10}
//           />

//           <YAxis
//             axisLine={false}
//             tickLine={false}
//             width={50}
//             tick={{ fontSize: 10, fill: "currentColor" }}
//             tickFormatter={(value) => formatCompactMoney(Number(value))}
//           />

//           <Tooltip
//             cursor={{ stroke: "var(--color-primary)", strokeDasharray: "4 4" }}
//             contentStyle={{
//               backgroundColor: "var(--color-surface)",
//               border: "1px solid var(--color-border)",
//               borderRadius: "12px",
//               color: "var(--color-text-title)",
//               fontSize: "12px",
//               padding: "10px 14px",
//             }}
//             labelStyle={{ fontWeight: 700, marginBottom: 4 }}
//             formatter={(value) => [formatMoney(Number(value)), "Commission"]}
//           />

//           <Area
//             type="monotone"
//             dataKey="value"
//             stroke="var(--color-primary)"
//             strokeWidth={2.5}
//             fill="url(#commissionAreaGradient)"
//             dot={{ r: 3, fill: "var(--color-primary)", strokeWidth: 0 }}
//             activeDot={{ r: 6, stroke: "var(--color-surface)", strokeWidth: 3 }}
//             animationDuration={600}
//           />
//         </AreaChart>
//       </ResponsiveContainer>
//     </div>
//   );
// }

// /* =====================================================
//    8. MODALE D'AJOUT
// ===================================================== */

// function AddCommissionModal({
//   onClose,
//   onSave,
// }: {
//   onClose: () => void;
//   onSave: (commission: NewCommission) => void;
// }) {
//   const [amount, setAmount] = useState("");
//   const [city, setCity] = useState("");
//   const [neighborhood, setNeighborhood] = useState("");
//   const [propertyType, setPropertyType] = useState<string>("Appartement");
//   const [date, setDate] = useState(toISODate(new Date()));
//   const [error, setError] = useState("");

//   // Fermeture avec la touche Échap
//   useEffect(() => {
//     const onKey = (event: KeyboardEvent) => event.key === "Escape" && onClose();
//     window.addEventListener("keydown", onKey);
//     return () => window.removeEventListener("keydown", onKey);
//   }, [onClose]);

//   function handleSubmit(event: FormEvent<HTMLFormElement>) {
//     event.preventDefault();
//     const parsedAmount = Number(amount);

//     if (!city.trim()) return setError("Renseigne la ville.");
//     if (!neighborhood.trim()) return setError("Renseigne le quartier.");
//     if (!Number.isFinite(parsedAmount) || parsedAmount <= 0)
//       return setError("Saisis un montant supérieur à 0.");
//     if (!date) return setError("Sélectionne une date.");

//     onSave({
//       amount: parsedAmount,
//       city: city.trim(),
//       neighborhood: neighborhood.trim(),
//       propertyType,
//       description: `${propertyType} à ${neighborhood.trim()}, ${city.trim()}`,
//       date,
//     });
//   }

//   const labelClass = "mb-1.5 block text-xs font-semibold text-text-secondary";
//   const inputClass =
//     "w-full rounded-xl border border-input-border bg-input-background px-4 py-3 text-sm text-input-text outline-none transition placeholder:text-text-placeholder focus:border-primary";

//   return (
//     <div
//       className="fixed inset-0 z-50 flex items-end justify-center overflow-y-auto bg-scrim p-0 backdrop-blur-[2px] sm:items-center sm:p-4"
//       onMouseDown={(event) => event.target === event.currentTarget && onClose()}
//     >
//       <div
//         role="dialog"
//         aria-modal="true"
//         aria-labelledby="add-commission-title"
//         className="w-full max-w-md overflow-hidden rounded-t-3xl border border-border bg-surface shadow-2xl sm:rounded-2xl"
//       >
//         <div className="flex items-start justify-between p-5 pb-2">
//           <div>
//             <h2 id="add-commission-title" className="text-lg font-bold text-text-title">
//               Ajouter une commission
//             </h2>
//             <p className="mt-1 text-sm text-text-secondary">
//               Renseigne le bien concerné et le montant gagné.
//             </p>
//           </div>

//           <button
//             type="button"
//             onClick={onClose}
//             aria-label="Fermer"
//             className="flex size-9 shrink-0 items-center justify-center rounded-lg text-text-secondary transition hover:bg-background-hover"
//           >
//             <X size={18} />
//           </button>
//         </div>

//         <form onSubmit={handleSubmit} className="space-y-5 p-5">
//           {/* Montant */}
//           <div>
//             <label className={labelClass}>Montant de la commission</label>
//             <div className="relative">
//               <input
//                 type="number"
//                 min="1"
//                 step="1"
//                 required
//                 autoFocus
//                 value={amount}
//                 onChange={(event) => setAmount(event.target.value)}
//                 placeholder="25 000"
//                 className={`${inputClass} pr-16 text-lg font-bold tabular-nums`}
//               />
//               <span className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-xs font-semibold text-text-muted">
//                 FCFA
//               </span>
//             </div>
//           </div>

//           {/* Type de bien */}
//           <div>
//             <label className={labelClass}>Type de bien</label>
//             <div className="flex flex-wrap gap-2">
//               {PROPERTY_TYPES.map((type) => {
//                 const Icon = PROPERTY_ICONS[type];
//                 const active = propertyType === type;
//                 return (
//                   <button
//                     key={type}
//                     type="button"
//                     onClick={() => setPropertyType(type)}
//                     aria-pressed={active}
//                     className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold transition ${
//                       active
//                         ? "border-primary bg-primary-subtle text-primary-strong"
//                         : "border-border text-text-secondary hover:bg-background-hover"
//                     }`}
//                   >
//                     <Icon size={14} />
//                     {type}
//                   </button>
//                 );
//               })}
//             </div>
//           </div>

//           {/* Localisation */}
//           <div className="grid grid-cols-2 gap-3">
//             <div>
//               <label className={labelClass}>Ville</label>
//               <input
//                 type="text"
//                 required
//                 value={city}
//                 onChange={(event) => setCity(event.target.value)}
//                 placeholder="Yaoundé"
//                 className={inputClass}
//               />
//             </div>

//             <div>
//               <label className={labelClass}>Quartier</label>
//               <input
//                 type="text"
//                 required
//                 value={neighborhood}
//                 onChange={(event) => setNeighborhood(event.target.value)}
//                 placeholder="Odza"
//                 className={inputClass}
//               />
//             </div>
//           </div>

//           {/* Date */}
//           <div>
//             <label className={labelClass}>Date de la commission</label>
//             <input
//               type="date"
//               required
//               value={date}
//               onChange={(event) => setDate(event.target.value)}
//               className={inputClass}
//             />
//           </div>

//           {error && (
//             <p role="alert" className="rounded-lg bg-error-subtle px-3 py-2 text-xs font-medium text-error-text">
//               {error}
//             </p>
//           )}

//           <div className="flex gap-2 pt-1">
//             <button
//               type="button"
//               onClick={onClose}
//               className="flex-1 rounded-xl border border-border px-4 py-3 text-sm font-semibold text-text-secondary transition hover:bg-background-hover"
//             >
//               Annuler
//             </button>

//             <button
//               type="submit"
//               className="inline-flex flex-[2] items-center justify-center gap-2 rounded-xl bg-primary px-4 py-3 text-sm font-semibold text-primary-foreground transition hover:bg-primary-hover"
//             >
//               <Check size={16} />
//               Enregistrer
//             </button>
//           </div>
//         </form>
//       </div>
//     </div>
//   );
// }

// /* =====================================================
//    9. LIGNE DE COMMISSION
// ===================================================== */

// function CommissionRow({
//   commission,
//   showDate,
//   onDelete,
// }: {
//   commission: Commission;
//   showDate: boolean;
//   onDelete: (id: string) => void;
// }) {
//   const [confirming, setConfirming] = useState(false);
//   const Icon = PROPERTY_ICONS[commission.propertyType] ?? Building2;

//   return (
//     <div className="flex items-center gap-3 border-b border-divider px-4 py-3.5 last:border-b-0">
//       <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-success-subtle text-success-text">
//         <Icon size={18} />
//       </div>

//       <div className="min-w-0 flex-1">
//         <p className="truncate text-sm font-semibold text-text-title">
//           {commission.propertyType}
//         </p>

//         <p className="mt-0.5 flex flex-wrap items-center gap-x-2 text-xs text-text-tertiary">
//           <span className="inline-flex items-center gap-1">
//             <MapPin size={12} />
//             {commission.neighborhood}, {commission.city}
//           </span>
//           {showDate && (
//             <span className="text-text-muted">
//               {formatDate(parseDate(commission.date), { day: "numeric", month: "short" })}
//             </span>
//           )}
//         </p>
//       </div>

//       <p className="shrink-0 text-sm font-bold tabular-nums text-success-text">
//         +{formatMoney(commission.amount)}
//       </p>

//       {confirming ? (
//         <div className="flex shrink-0 items-center gap-1">
//           <button
//             type="button"
//             onClick={() => onDelete(commission.id)}
//             className="rounded-lg bg-error px-2.5 py-1.5 text-xs font-semibold text-error-foreground transition hover:bg-error-hover"
//           >
//             Supprimer
//           </button>
//           <button
//             type="button"
//             onClick={() => setConfirming(false)}
//             aria-label="Annuler la suppression"
//             className="rounded-lg p-1.5 text-text-muted transition hover:bg-background-hover"
//           >
//             <X size={15} />
//           </button>
//         </div>
//       ) : (
//         <button
//           type="button"
//           onClick={() => setConfirming(true)}
//           title="Supprimer cette commission"
//           aria-label="Supprimer cette commission"
//           className="shrink-0 rounded-lg p-2 text-text-muted transition hover:bg-error-subtle hover:text-error"
//         >
//           <Trash2 size={16} />
//         </button>
//       )}
//     </div>
//   );
// }

// /* =====================================================
//    10. SECTIONS DE LA PAGE
// ===================================================== */

// function WalletCard({
//   total,
//   count,
//   average,
//   lastDate,
// }: {
//   total: number;
//   count: number;
//   average: number;
//   lastDate?: string;
// }) {
//   return (
//     <section className="rounded-3xl bg-text-title p-6 text-text-inverse sm:p-7">
//       <div className="flex items-center gap-2 text-text-inverse/70">
//         <Wallet size={17} />
//         <span className="text-sm font-medium">Total des commissions</span>
//       </div>

//       <p className="mt-3 text-3xl font-bold tabular-nums sm:text-5xl">
//         {formatMoney(total)}
//       </p>

//       <dl className="mt-6 grid grid-cols-3 gap-4 border-t border-text-inverse/15 pt-5">
//         <div>
//           <dt className="text-xs text-text-inverse/60">Opérations</dt>
//           <dd className="mt-1 text-base font-bold tabular-nums sm:text-lg">{count}</dd>
//         </div>

//         <div>
//           <dt className="text-xs text-text-inverse/60">Moyenne</dt>
//           <dd className="mt-1 text-base font-bold tabular-nums sm:text-lg">
//             {formatCompactMoney(average)}
//             <span className="ml-1 text-xs font-medium text-text-inverse/60">FCFA</span>
//           </dd>
//         </div>

//         <div>
//           <dt className="text-xs text-text-inverse/60">Dernière</dt>
//           <dd className="mt-1 text-base font-bold sm:text-lg">
//             {lastDate
//               ? formatDate(parseDate(lastDate), { day: "numeric", month: "short" })
//               : "—"}
//           </dd>
//         </div>
//       </dl>
//     </section>
//   );
// }

// function TypeBreakdown({
//   items,
//   total,
// }: {
//   items: ReturnType<typeof getTypeBreakdown>;
//   total: number;
// }) {
//   return (
//     <section className="rounded-2xl border border-border bg-surface p-5">
//       <h3 className="font-bold text-text-title">Répartition par type de bien</h3>
//       <p className="mt-1 text-xs text-text-tertiary">
//         Ce qui rapporte le plus sur la période.
//       </p>

//       {items.length === 0 ? (
//         <p className="mt-5 text-sm text-text-muted">Pas de données pour cette période.</p>
//       ) : (
//         <ul className="mt-5 space-y-4">
//           {items.map((item) => {
//             const Icon = PROPERTY_ICONS[item.type] ?? Building2;
//             const percent = total > 0 ? (item.total / total) * 100 : 0;

//             return (
//               <li key={item.type}>
//                 <div className="flex items-center justify-between gap-3 text-sm">
//                   <span className="inline-flex items-center gap-2 font-semibold text-text-title">
//                     <Icon size={15} className="text-text-muted" />
//                     {item.type}
//                     <span className="text-xs font-normal text-text-muted">× {item.count}</span>
//                   </span>
//                   <span className="font-bold tabular-nums text-text-title">
//                     {formatMoney(item.total)}
//                   </span>
//                 </div>

//                 <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-background-muted">
//                   <div
//                     className="h-full rounded-full bg-primary transition-all"
//                     style={{ width: `${percent}%` }}
//                   />
//                 </div>
//               </li>
//             );
//           })}
//         </ul>
//       )}
//     </section>
//   );
// }

/* =====================================================
   11. PAGE COMMISSIONS
===================================================== */

export default function CommissionsPage() {
  // const [activeTab, setActiveTab] = useState<Tab>("statistics");
  // const [commissions, setCommissions] = useState<Commission[]>(createTestCommissions);
  // const [showAddModal, setShowAddModal] = useState(false);

  // // Statistiques
  // const [statsInterval, setStatsInterval] = useState<Interval>("month");
  // const [statsDate, setStatsDate] = useState(toISODate(new Date()));

  // // Historique
  // const [historyMode, setHistoryMode] = useState<HistoryMode>("period");
  // const [historyInterval, setHistoryInterval] = useState<Interval>("month");
  // const [historyDate, setHistoryDate] = useState(toISODate(new Date()));

  // /* ---------- Actions ---------- */

  // function handleAddCommission(newCommission: NewCommission) {
  //   const commission: Commission = {
  //     ...newCommission,
  //     id: `commission-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
  //     createdAt: new Date().toISOString(),
  //   };

  //   setCommissions((current) =>
  //     [commission, ...current].sort((a, b) => b.date.localeCompare(a.date))
  //   );

  //   setShowAddModal(false);

  //   // On affiche directement la commission ajoutée dans l'historique
  //   setHistoryMode("day");
  //   setHistoryDate(commission.date);
  //   setActiveTab("history");
  // }

  // function handleDeleteCommission(id: string) {
  //   setCommissions((current) => current.filter((item) => item.id !== id));
  // }

  // /* ---------- Portefeuille (global) ---------- */

  // const totalWallet = useMemo(() => sumAmounts(commissions), [commissions]);
  // const average = commissions.length > 0 ? Math.round(totalWallet / commissions.length) : 0;
  // const latestDate = useMemo(
  //   () => commissions.map((item) => item.date).sort().at(-1),
  //   [commissions]
  // );

  // /* ---------- Statistiques (période) ---------- */

  // const statsDateObject = parseDate(statsDate);
  // const statsBounds = getPeriodBounds(statsDateObject, statsInterval);

  // const statsCommissions = useMemo(
  //   () => filterByPeriod(commissions, statsBounds.start, statsBounds.end),
  //   [commissions, statsDate, statsInterval]
  // );

  // const periodTotal = sumAmounts(statsCommissions);

  // const previousTotal = useMemo(() => {
  //   const previous = getPeriodBounds(shiftDate(statsDateObject, statsInterval, -1), statsInterval);
  //   return sumAmounts(filterByPeriod(commissions, previous.start, previous.end));
  // }, [commissions, statsDate, statsInterval]);

  // const trend = previousTotal > 0 ? ((periodTotal - previousTotal) / previousTotal) * 100 : null;

  // const chartData = useMemo(
  //   () => getChartPoints(commissions, statsDateObject, statsInterval),
  //   [commissions, statsDate, statsInterval]
  // );

  // const typeBreakdown = useMemo(() => getTypeBreakdown(statsCommissions), [statsCommissions]);

  // const previousLabel =
  //   statsInterval === "week"
  //     ? "la semaine précédente"
  //     : statsInterval === "month"
  //       ? "le mois précédent"
  //       : "l'année précédente";

  // /* ---------- Historique ---------- */

  // const historyDateObject = parseDate(historyDate);
  // const historyBounds = getPeriodBounds(historyDateObject, historyInterval);

  // const historyCommissions = useMemo(
  //   () =>
  //     historyMode === "day"
  //       ? commissions.filter((item) => item.date === historyDate)
  //       : filterByPeriod(commissions, historyBounds.start, historyBounds.end),
  //   [commissions, historyDate, historyMode, historyInterval]
  // );

  // const historyTotal = sumAmounts(historyCommissions);

  // const historyGroups = useMemo(
  //   () => buildHistoryGroups(historyCommissions, historyMode, historyInterval),
  //   [historyCommissions, historyMode, historyInterval]
  // );

  // function navigateHistory(direction: number) {
  //   setHistoryDate(
  //     toISODate(
  //       historyMode === "day"
  //         ? addDays(historyDateObject, direction)
  //         : shiftDate(historyDateObject, historyInterval, direction)
  //     )
  //   );
  // }

  // /* ---------- Rendu ---------- */

  // const tabs = [
  //   { id: "statistics", label: "Statistiques", icon: BarChart3 },
  //   { id: "history", label: "Historique", icon: History },
  // ] as const;

  return (
    <>
      <h1>en cours de developpement</h1>
    </>
  )
  // return (
  //   <div className="mx-auto w-full max-w-5xl space-y-6 pb-24 sm:pb-6">
  //     {/* En-tête */}
  //     <header className="flex items-start justify-between gap-4">
  //       <div>
  //         <h1 className="text-2xl font-bold text-text-title">Commissions</h1>
  //         <p className="mt-1 max-w-lg text-sm leading-6 text-text-secondary">
  //           Suis ce que tes activités ImoFast te rapportent, période après période.
  //         </p>
  //       </div>

  //       <button
  //         type="button"
  //         onClick={() => setShowAddModal(true)}
  //         className="hidden shrink-0 items-center gap-2 rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground transition hover:bg-primary-hover sm:inline-flex"
  //       >
  //         <Plus size={17} />
  //         Ajouter une commission
  //       </button>
  //     </header>

  //     {/* Portefeuille */}
  //     <WalletCard
  //       total={totalWallet}
  //       count={commissions.length}
  //       average={average}
  //       lastDate={latestDate}
  //     />

  //     {/* Onglets */}
  //     <nav className="flex gap-1 border-b border-border" aria-label="Sections">
  //       {tabs.map(({ id, label, icon: Icon }) => {
  //         const active = activeTab === id;
  //         return (
  //           <button
  //             key={id}
  //             type="button"
  //             onClick={() => setActiveTab(id)}
  //             aria-current={active ? "page" : undefined}
  //             className={`relative inline-flex items-center gap-2 px-4 py-3 text-sm font-semibold transition ${
  //               active ? "text-primary" : "text-text-tertiary hover:text-text-title"
  //             }`}
  //           >
  //             <Icon size={17} />
  //             {label}
  //             {active && (
  //               <span className="absolute inset-x-0 -bottom-px h-0.5 rounded-full bg-primary" />
  //             )}
  //           </button>
  //         );
  //       })}
  //     </nav>

  //     {/* ================= STATISTIQUES ================= */}
  //     {activeTab === "statistics" && (
  //       <div className="space-y-5">
  //         {/* Barre de période */}
  //         <div className="space-y-4 rounded-2xl border border-border bg-surface p-4">
  //           <Segmented
  //             options={INTERVAL_OPTIONS}
  //             value={statsInterval}
  //             onChange={setStatsInterval}
  //           />

  //           <PeriodNavigator
  //             label={getPeriodLabel(statsDateObject, statsInterval)}
  //             sublabel={formatRange(statsBounds.start, statsBounds.end)}
  //             date={statsDate}
  //             onPrev={() => setStatsDate(toISODate(shiftDate(statsDateObject, statsInterval, -1)))}
  //             onNext={() => setStatsDate(toISODate(shiftDate(statsDateObject, statsInterval, 1)))}
  //             onDateChange={setStatsDate}
  //             onToday={() => setStatsDate(toISODate(new Date()))}
  //           />
  //         </div>

  //         {/* Chiffres clés */}
  //         <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
  //           <StatCard
  //             title="Total de la période"
  //             value={formatMoney(periodTotal)}
  //             hint={trend !== null ? `Par rapport à ${previousLabel}` : undefined}
  //             icon={Wallet}
  //             trend={trend}
  //           />
  //           <StatCard
  //             title="Opérations"
  //             value={String(statsCommissions.length)}
  //             hint="Commissions enregistrées"
  //             icon={Receipt}
  //           />
  //           <StatCard
  //             title="Moyenne par opération"
  //             value={formatMoney(
  //               statsCommissions.length > 0 ? Math.round(periodTotal / statsCommissions.length) : 0
  //             )}
  //             hint="Montant moyen"
  //             icon={TrendingUp}
  //           />
  //         </div>

  //         {/* Graphique */}
  //         <section className="rounded-2xl border border-border bg-surface p-5">
  //           <h3 className="font-bold text-text-title">Évolution des commissions</h3>
  //           <p className="mt-1 text-xs text-text-tertiary">
  //             {statsInterval === "week"
  //               ? "Jour par jour."
  //               : statsInterval === "month"
  //                 ? "Semaine par semaine."
  //                 : "Mois par mois."}
  //           </p>

  //           <div className="mt-5">
  //             <CommissionChart data={chartData} />
  //           </div>
  //         </section>

  //         {/* Répartition */}
  //         <TypeBreakdown items={typeBreakdown} total={periodTotal} />
  //       </div>
  //     )}

  //     {/* ================= HISTORIQUE ================= */}
  //     {activeTab === "history" && (
  //       <div className="space-y-5">
  //         {/* Filtres */}
  //         <div className="space-y-4 rounded-2xl border border-border bg-surface p-4">
  //           <div className="flex flex-wrap items-center gap-3">
  //             <Segmented
  //               options={[
  //                 { value: "period", label: "Par période" },
  //                 { value: "day", label: "Date précise" },
  //               ] as const}
  //               value={historyMode}
  //               onChange={setHistoryMode}
  //             />

  //             {historyMode === "period" && (
  //               <Segmented
  //                 options={INTERVAL_OPTIONS}
  //                 value={historyInterval}
  //                 onChange={setHistoryInterval}
  //               />
  //             )}
  //           </div>

  //           <PeriodNavigator
  //             label={
  //               historyMode === "day"
  //                 ? formatDate(historyDateObject, { weekday: "long", day: "numeric", month: "long", year: "numeric" })
  //                 : getPeriodLabel(historyDateObject, historyInterval)
  //             }
  //             sublabel={
  //               historyMode === "period"
  //                 ? formatRange(historyBounds.start, historyBounds.end)
  //                 : undefined
  //             }
  //             date={historyDate}
  //             onPrev={() => navigateHistory(-1)}
  //             onNext={() => navigateHistory(1)}
  //             onDateChange={setHistoryDate}
  //             onToday={() => setHistoryDate(toISODate(new Date()))}
  //           />
  //         </div>

  //         {/* Résumé */}
  //         <div className="grid grid-cols-2 gap-4">
  //           <div className="rounded-2xl border border-border bg-surface p-4">
  //             <p className="text-xs font-medium text-text-tertiary">Total</p>
  //             <p className="mt-2 text-lg font-bold tabular-nums text-text-title sm:text-xl">
  //               {formatMoney(historyTotal)}
  //             </p>
  //           </div>

  //           <div className="rounded-2xl border border-border bg-surface p-4">
  //             <p className="text-xs font-medium text-text-tertiary">Opérations</p>
  //             <p className="mt-2 text-lg font-bold tabular-nums text-text-title sm:text-xl">
  //               {historyCommissions.length}
  //             </p>
  //           </div>
  //         </div>

  //         {/* Liste */}
  //         {historyGroups.length === 0 ? (
  //           <EmptyState onAdd={() => setShowAddModal(true)} />
  //         ) : (
  //           <div className="space-y-4">
  //             {historyGroups.map((group) => (
  //               <section
  //                 key={group.key}
  //                 className="overflow-hidden rounded-2xl border border-border bg-surface"
  //               >
  //                 <div className="flex items-center justify-between gap-3 border-b border-divider bg-surface-subtle px-4 py-3">
  //                   <div>
  //                     <h3 className="text-sm font-bold capitalize text-text-title">{group.label}</h3>
  //                     <p className="text-xs text-text-muted">
  //                       {group.commissions.length} opération{group.commissions.length > 1 ? "s" : ""}
  //                     </p>
  //                   </div>

  //                   <p className="text-sm font-bold tabular-nums text-text-title">
  //                     {formatMoney(group.total)}
  //                   </p>
  //                 </div>

  //                 <div>
  //                   {group.commissions.map((commission) => (
  //                     <CommissionRow
  //                       key={commission.id}
  //                       commission={commission}
  //                       showDate={historyMode === "period"}
  //                       onDelete={handleDeleteCommission}
  //                     />
  //                   ))}
  //                 </div>
  //               </section>
  //             ))}
  //           </div>
  //         )}
  //       </div>
  //     )}

  //     {/* Bouton flottant (mobile) */}
  //     <button
  //       type="button"
  //       onClick={() => setShowAddModal(true)}
  //       aria-label="Ajouter une commission"
  //       className="fixed bottom-5 right-5 z-40 flex size-14 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-lg transition hover:bg-primary-hover sm:hidden"
  //     >
  //       <Plus size={24} />
  //     </button>

  //     {showAddModal && (
  //       <AddCommissionModal
  //         onClose={() => setShowAddModal(false)}
  //         onSave={handleAddCommission}
  //       />
  //     )}
  //   </div>
  // );
}