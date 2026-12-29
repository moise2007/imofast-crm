
// import {
//   Users,
//   Phone,
//   CalendarDays,
//   Wallet,
//   TrendingUp,
//   TrendingDown,
//   UserPlus,
//   PhoneCall,
//   CalendarCheck,
//   Banknote,
//   ArrowRight,
//   Target,
// } from "lucide-react";

// import {
//   ResponsiveContainer,
//   BarChart,
//   Bar,
//   XAxis,
//   YAxis,
//   CartesianGrid,
//   Tooltip,
//   PieChart,
//   Pie,
//   Cell,
// } from "recharts";

// import { Link } from "react-router-dom";

// import { useHomeDashboard } from "../hooks/useHomeDashboard";

// // -----------------------------------------
// // Icônes des indicateurs
// // -----------------------------------------

// const STAT_ICONS = [
//   Users,
//   Phone,
//   CalendarDays,
//   Wallet,
// ];

// const ACTIVITY_ICONS = {
//   prospect: UserPlus,
//   call: PhoneCall,
//   appointment: CalendarCheck,
//   commission: Banknote,
// };

// -----------------------------------------
// Home
// -----------------------------------------

export default function Home() {

  // const {
  //   stats,
  //   callsChart,
  //   prospectsChart,
  //   objectives,
  //   recentActivities,
  // } = useHomeDashboard();

  // const formatCurrency = (value: number) =>
  //   new Intl.NumberFormat("fr-FR").format(value);

  return (
    <>
      <h1>en cours de developpement</h1>
    </>
  )
  // return (
  //   <main className="min-h-full space-y-8 bg-background p-6 md:p-8">

  //     {/* ---------------------------------- */}
  //     {/* EN-TÊTE */}
  //     {/* ---------------------------------- */}

  //     <section className="flex flex-wrap items-center justify-between gap-4">

  //       <div>
  //         <h1 className="text-2xl font-bold text-text-title">
  //           Vue d'ensemble
  //         </h1>

  //         <p className="mt-1 text-sm text-text-secondary">
  //           Suivez l'activité de votre agence.
  //         </p>
  //       </div>

  //       <div className="flex items-center gap-2 rounded-lg border border-border bg-surface px-3 py-2">
  //         <span className="size-2 rounded-full bg-status-online" />

  //         <span className="text-xs font-medium text-text-secondary">
  //           Activité locale
  //         </span>
  //       </div>

  //     </section>

  //     {/* ---------------------------------- */}
  //     {/* INDICATEURS */}
  //     {/* ---------------------------------- */}

  //     <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">

  //       {stats.map((stat, index) => {

  //         const Icon = STAT_ICONS[index];

  //         const isPositive = stat.variation >= 0;

  //         return (
  //           <div
  //             key={stat.label}
  //             className="rounded-xl border border-border bg-surface p-5"
  //           >

  //             <div className="flex items-center justify-between">

  //               <div className="flex size-10 items-center justify-center rounded-lg bg-primary/10 text-primary">
  //                 <Icon size={20} />
  //               </div>

  //               <span
  //                 className={`flex items-center gap-1 text-xs font-medium ${
  //                   isPositive
  //                     ? "text-success"
  //                     : "text-error"
  //                 }`}
  //               >
  //                 {isPositive
  //                   ? <TrendingUp size={14} />
  //                   : <TrendingDown size={14} />
  //                 }

  //                 {Math.abs(stat.variation)} %
  //               </span>

  //             </div>

  //             <p className="mt-4 text-sm text-text-secondary">
  //               {stat.label}
  //             </p>

  //             <h2 className="mt-1 text-2xl font-bold text-text-title">
  //               {index === 3
  //                 ? `${formatCurrency(stat.value)} FCFA`
  //                 : formatCurrency(stat.value)
  //               }
  //             </h2>

  //             <p className="mt-2 text-xs text-text-tertiary">
  //               {stat.description}
  //             </p>

  //           </div>
  //         );
  //       })}

  //     </section>

  //     {/* ---------------------------------- */}
  //     {/* GRAPHIQUES */}
  //     {/* ---------------------------------- */}

  //     <section className="grid grid-cols-1 gap-5 xl:grid-cols-3">

  //       {/* Appels */}
  //       <div className="rounded-xl border border-border bg-surface p-5 xl:col-span-2">

  //         <div className="mb-6">
  //           <h2 className="font-semibold text-text-title">
  //             Activité téléphonique
  //           </h2>

  //           <p className="mt-1 text-xs text-text-secondary">
  //             Nombre d'appels et appels aboutis sur les 7 derniers jours.
  //           </p>
  //         </div>

  //         <div className="h-72 w-full">

  //           <ResponsiveContainer width="100%" height="100%">

  //             <BarChart
  //               data={callsChart}
  //               margin={{ top: 5, right: 10, left: -20, bottom: 0 }}
  //             >

  //               <CartesianGrid
  //                 strokeDasharray="3 3"
  //                 vertical={false}
  //                 stroke="var(--color-border)"
  //               />

  //               <XAxis
  //                 dataKey="day"
  //                 axisLine={false}
  //                 tickLine={false}
  //                 tick={{ fill: "var(--color-text-secondary)", fontSize: 12 }}
  //               />

  //               <YAxis
  //                 allowDecimals={false}
  //                 axisLine={false}
  //                 tickLine={false}
  //                 tick={{ fill: "var(--color-text-secondary)", fontSize: 12 }}
  //               />

  //               <Tooltip
  //                 cursor={{ fill: "var(--color-background)" }}
  //                 contentStyle={{
  //                   backgroundColor: "var(--color-surface)",
  //                   border: "1px solid var(--color-border)",
  //                   borderRadius: "10px",
  //                   color: "var(--color-text-title)",
  //                 }}
  //               />

  //               <Bar
  //                 dataKey="calls"
  //                 name="Appels effectués"
  //                 fill="var(--color-primary)"
  //                 radius={[5, 5, 0, 0]}
  //                 maxBarSize={32}
  //               />

  //               <Bar
  //                 dataKey="successful"
  //                 name="Appels aboutis"
  //                 fill="var(--color-success)"
  //                 radius={[5, 5, 0, 0]}
  //                 maxBarSize={32}
  //               />

  //             </BarChart>

  //           </ResponsiveContainer>

  //         </div>

  //       </div>

  //       {/* Répartition des prospects */}
  //       <div className="rounded-xl border border-border bg-surface p-5">

  //         <h2 className="font-semibold text-text-title">
  //           Statut des prospects
  //         </h2>

  //         <p className="mt-1 text-xs text-text-secondary">
  //           Répartition des prospects enregistrés.
  //         </p>

  //         <div className="mt-4 h-56 w-full">

  //           <ResponsiveContainer width="100%" height="100%">

  //             <PieChart>

  //               <Pie
  //                 data={prospectsChart}
  //                 dataKey="value"
  //                 nameKey="name"
  //                 innerRadius={58}
  //                 outerRadius={85}
  //                 paddingAngle={3}
  //                 stroke="none"
  //               >

  //                 {prospectsChart.map((entry) => (
  //                   <Cell
  //                     key={entry.name}
  //                     fill={entry.color}
  //                   />
  //                 ))}

  //               </Pie>

  //               <Tooltip
  //                 contentStyle={{
  //                   backgroundColor: "var(--color-surface)",
  //                   border: "1px solid var(--color-border)",
  //                   borderRadius: "10px",
  //                 }}
  //               />

  //             </PieChart>

  //           </ResponsiveContainer>

  //         </div>

  //         <div className="mt-2 space-y-3">

  //           {prospectsChart.map((item) => (
  //             <div
  //               key={item.name}
  //               className="flex items-center justify-between text-sm"
  //             >

  //               <div className="flex items-center gap-2">
  //                 <span
  //                   className="size-2.5 rounded-full"
  //                   style={{ backgroundColor: item.color }}
  //                 />

  //                 <span className="text-text-secondary">
  //                   {item.name}
  //                 </span>
  //               </div>

  //               <span className="font-semibold text-text-title">
  //                 {item.value}
  //               </span>

  //             </div>
  //           ))}

  //         </div>

  //       </div>

  //     </section>

  //     {/* ---------------------------------- */}
  //     {/* OBJECTIFS ET ACTIVITÉS */}
  //     {/* ---------------------------------- */}

  //     <section className="grid grid-cols-1 gap-5 xl:grid-cols-2">

  //       {/* Objectifs */}
  //       <div className="rounded-xl border border-border bg-surface p-5">

  //         <div className="mb-6 flex items-center justify-between">

  //           <div>
  //             <h2 className="font-semibold text-text-title">
  //               Objectifs hebdomadaires
  //             </h2>

  //             <p className="mt-1 text-xs text-text-secondary">
  //               Progression de votre activité.
  //             </p>
  //           </div>

  //           <Target size={21} className="text-primary" />

  //         </div>

  //         <div className="space-y-6">

  //           {objectives.map((objective) => {

  //             const percentage = objective.target > 0
  //               ? Math.min(
  //                   (objective.current / objective.target) * 100,
  //                   100
  //                 )
  //               : 0;

  //             return (
  //               <div key={objective.label}>

  //                 <div className="mb-2 flex items-center justify-between">

  //                   <span className="text-sm font-medium text-text-title">
  //                     {objective.label}
  //                   </span>

  //                   <span className="text-xs text-text-secondary">
  //                     {objective.current} / {objective.target}
  //                   </span>

  //                 </div>

  //                 <div
  //                   className="h-2 overflow-hidden rounded-full bg-background"
  //                   role="progressbar"
  //                   aria-valuenow={percentage}
  //                   aria-valuemin={0}
  //                   aria-valuemax={100}
  //                   aria-label={objective.label}
  //                 >

  //                   <div
  //                     className="h-full rounded-full bg-primary transition-all"
  //                     style={{ width: `${percentage}%` }}
  //                   />

  //                 </div>

  //                 <p className="mt-1 text-right text-xs text-text-tertiary">
  //                   {Math.round(percentage)} %
  //                 </p>

  //               </div>
  //             );
  //           })}

  //         </div>

  //       </div>

  //       {/* Activités récentes */}
  //       <div className="rounded-xl border border-border bg-surface p-5">

  //         <div className="mb-6 flex items-center justify-between">

  //           <div>
  //             <h2 className="font-semibold text-text-title">
  //               Activités récentes
  //             </h2>

  //             <p className="mt-1 text-xs text-text-secondary">
  //               Dernières opérations enregistrées.
  //             </p>
  //           </div>

  //           <Link
  //             to="/calls"
  //             className="flex items-center gap-1 text-xs font-medium text-primary"
  //           >
  //             Voir tout
  //             <ArrowRight size={14} />
  //           </Link>

  //         </div>

  //         <div className="space-y-5">

  //           {recentActivities.map((activity) => {

  //             const Icon = ACTIVITY_ICONS[activity.type];

  //             return (
  //               <div
  //                 key={activity.id}
  //                 className="flex items-start gap-3"
  //               >

  //                 <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
  //                   <Icon size={17} />
  //                 </div>

  //                 <div className="min-w-0 flex-1">

  //                   <p className="text-sm font-medium text-text-title">
  //                     {activity.title}
  //                   </p>

  //                   <p className="mt-1 text-xs text-text-secondary">
  //                     {activity.description}
  //                   </p>

  //                 </div>

  //                 <span className="shrink-0 text-[11px] text-text-tertiary">
  //                   {activity.date}
  //                 </span>

  //               </div>
  //             );
  //           })}

  //         </div>

  //       </div>

  //     </section>

  //   </main>
  // );
}
