
// import { useState, type FormEvent } from "react";
// import {
//   Settings,
//   Building2,
//   Bell,
//   CalendarDays,
//   Wallet,
//   ShieldCheck,
//   BriefcaseBusiness,
//   Phone,
//   Plug,
//   Database,
//   ChevronRight,
//   Save,
//   RotateCcw,
//   Upload,
//   Mail,
//   MessageSquare,
//   Smartphone,
//   Eye,
//   EyeOff,
//   Check,
//   Plus,
//   X,
//   Download,
//   Info,
//   Palette,
// } from "lucide-react";

// type SectionId =
//   | "general"
//   | "preferences"
//   | "real-estate"
//   | "prospection"
//   | "calendar"
//   | "notifications"
//   | "payments"
//   | "security"
//   | "integrations"
//   | "maintenance";

// type SettingsState = {
//   general: {
//     name: string;
//     description: string;
//     email: string;
//     phone: string;
//     website: string;
//     language: string;
//     currency: string;
//     timezone: string;
//   };
//   preferences: {
//     dateFormat: string;
//     defaultView: string;
//     compactMode: boolean;
//     confirmDelete: boolean;
//     rememberFilters: boolean;
//   };
//   realEstate: {
//     propertyTypes: string[];
//     statuses: string[];
//     transactionTypes: string[];
//     defaultListingDuration: string;
//     requirePhotos: boolean;
//     minimumPhotos: number;
//   };
//   prospection: {
//     callResults: string[];
//     defaultCallDuration: string;
//     callbackReminder: boolean;
//     defaultCallbackDelay: string;
//     requireCallNotes: boolean;
//   };
//   calendar: {
//     startHour: string;
//     endHour: string;
//     defaultAppointmentDuration: string;
//     reminderBefore: string;
//     workingDays: string[];
//     enableReminders: boolean;
//   };
//   notifications: {
//     email: boolean;
//     browser: boolean;
//     newLeads: boolean;
//     newVisits: boolean;
//     callbacks: boolean;
//     newListings: boolean;
//     payments: boolean;
//     dailySummary: boolean;
//   };
//   payments: {
//     currency: string;
//     commissionType: string;
//     commissionValue: string;
//     paymentMethods: string[];
//     paymentReferencePrefix: string;
//   };
//   security: {
//     twoFactor: boolean;
//     sessionDuration: string;
//     loginAlerts: boolean;
//   };
// };

// const initialSettings: SettingsState = {
//   general: {
//     name: "ImoFast CRM",
//     description: "Gestion immobilière et suivi commercial.",
//     email: "contact@imofast.org",
//     phone: "",
//     website: "https://www.imofast.org",
//     language: "Français",
//     currency: "XAF",
//     timezone: "Africa/Douala",
//   },
//   preferences: {
//     dateFormat: "DD/MM/YYYY",
//     defaultView: "Tableau de bord",
//     compactMode: false,
//     confirmDelete: true,
//     rememberFilters: true,
//   },
//   realEstate: {
//     propertyTypes: [
//       "Studio",
//       "Chambre",
//       "Appartement",
//       "Maison",
//       "Villa",
//       "Duplex",
//       "Bureau",
//       "Boutique",
//       "Immeuble",
//       "Terrain",
//     ],
//     statuses: [
//       "Libre",
//       "Occupé",
//       "Réservé",
//       "En construction",
//       "Indisponible",
//     ],
//     transactionTypes: ["Location", "Vente"],
//     defaultListingDuration: "30",
//     requirePhotos: true,
//     minimumPhotos: 3,
//   },
//   prospection: {
//     callResults: [
//       "Intéressé",
//       "Sans réponse",
//       "À rappeler",
//       "Non intéressé",
//       "Converti",
//     ],
//     defaultCallDuration: "5",
//     callbackReminder: true,
//     defaultCallbackDelay: "2",
//     requireCallNotes: false,
//   },
//   calendar: {
//     startHour: "08:00",
//     endHour: "18:00",
//     defaultAppointmentDuration: "30",
//     reminderBefore: "30",
//     workingDays: ["Lundi", "Mardi", "Mercredi", "Jeudi", "Vendredi", "Samedi"],
//     enableReminders: true,
//   },
//   notifications: {
//     email: true,
//     browser: true,
//     newLeads: true,
//     newVisits: true,
//     callbacks: true,
//     newListings: true,
//     payments: true,
//     dailySummary: false,
//   },
//   payments: {
//     currency: "XAF",
//     commissionType: "percentage",
//     commissionValue: "5",
//     paymentMethods: ["Orange Money", "MTN Mobile Money"],
//     paymentReferencePrefix: "IMO",
//   },
//   security: {
//     twoFactor: false,
//     sessionDuration: "24",
//     loginAlerts: true,
//   },
// };

// const sections: {
//   id: SectionId;
//   label: string;
//   description: string;
//   icon: typeof Settings;
// }[] = [
//   {
//     id: "general",
//     label: "Général",
//     description: "Identité et informations du CRM",
//     icon: Building2,
//   },
//   {
//     id: "preferences",
//     label: "Préférences",
//     description: "Affichage et comportement",
//     icon: Palette,
//   },
//   {
//     id: "real-estate",
//     label: "Gestion immobilière",
//     description: "Types de biens et règles",
//     icon: BriefcaseBusiness,
//   },
//   {
//     id: "prospection",
//     label: "Prospection",
//     description: "Appels et relances",
//     icon: Phone,
//   },
//   {
//     id: "calendar",
//     label: "Calendrier",
//     description: "Horaires et rendez-vous",
//     icon: CalendarDays,
//   },
//   {
//     id: "notifications",
//     label: "Notifications",
//     description: "Alertes et rappels",
//     icon: Bell,
//   },
//   {
//     id: "payments",
//     label: "Paiements et commissions",
//     description: "Méthodes et règles financières",
//     icon: Wallet,
//   },
//   {
//     id: "security",
//     label: "Sécurité",
//     description: "Protection et sessions",
//     icon: ShieldCheck,
//   },
//   {
//     id: "integrations",
//     label: "Intégrations",
//     description: "Services et connexions externes",
//     icon: Plug,
//   },
//   {
//     id: "maintenance",
//     label: "Maintenance",
//     description: "Données et informations système",
//     icon: Database,
//   },
// ];

// const weekDays = [
//   "Lundi",
//   "Mardi",
//   "Mercredi",
//   "Jeudi",
//   "Vendredi",
//   "Samedi",
//   "Dimanche",
// ];

// function Toggle({
//   checked,
//   onChange,
//   label,
//   description,
// }: {
//   checked: boolean;
//   onChange: (value: boolean) => void;
//   label: string;
//   description?: string;
// }) {
//   return (
//     <div className="flex items-center justify-between gap-4 py-3">
//       <div>
//         <p className="text-sm font-medium text-text-title">{label}</p>
//         {description && (
//           <p className="text-xs text-text-secondary mt-1">{description}</p>
//         )}
//       </div>

//       <button
//         type="button"
//         role="switch"
//         aria-checked={checked}
//         onClick={() => onChange(!checked)}
//         className={`w-11 h-6 rounded-full p-1 shrink-0 transition ${
//           checked ? "bg-primary" : "bg-border"
//         }`}
//       >
//         <span
//           className={`block w-4 h-4 rounded-full bg-white transition ${
//             checked ? "translate-x-5" : "translate-x-0"
//           }`}
//         />
//       </button>
//     </div>
//   );
// }

// function Field({
//   label,
//   value,
//   onChange,
//   placeholder,
//   type = "text",
//   description,
// }: {
//   label: string;
//   value: string | number;
//   onChange: (value: string) => void;
//   placeholder?: string;
//   type?: string;
//   description?: string;
// }) {
//   return (
//     <label className="block">
//       <span className="text-sm font-medium text-text-title">{label}</span>
//       {description && (
//         <span className="block text-xs text-text-secondary mt-1">
//           {description}
//         </span>
//       )}
//       <input
//         type={type}
//         value={value}
//         onChange={(e) => onChange(e.target.value)}
//         placeholder={placeholder}
//         className="mt-2 w-full bg-background border border-border rounded-xl px-3 py-2.5 text-sm text-text-title outline-none focus:border-primary"
//       />
//     </label>
//   );
// }

// function SelectField({
//   label,
//   value,
//   onChange,
//   options,
//   description,
// }: {
//   label: string;
//   value: string;
//   onChange: (value: string) => void;
//   options: { label: string; value: string }[];
//   description?: string;
// }) {
//   return (
//     <label className="block">
//       <span className="text-sm font-medium text-text-title">{label}</span>
//       {description && (
//         <span className="block text-xs text-text-secondary mt-1">
//           {description}
//         </span>
//       )}
//       <select
//         value={value}
//         onChange={(e) => onChange(e.target.value)}
//         className="mt-2 w-full bg-background border border-border rounded-xl px-3 py-2.5 text-sm text-text-title outline-none focus:border-primary"
//       >
//         {options.map((option) => (
//           <option key={option.value} value={option.value}>
//             {option.label}
//           </option>
//         ))}
//       </select>
//     </label>
//   );
// }

// function SectionHeading({
//   title,
//   description,
// }: {
//   title: string;
//   description: string;
// }) {
//   return (
//     <div className="mb-6">
//       <h2 className="text-lg font-semibold text-text-title">{title}</h2>
//       <p className="text-sm text-text-secondary mt-1">{description}</p>
//     </div>
//   );
// }

// function TagEditor({
//   title,
//   description,
//   items,
//   onChange,
// }: {
//   title: string;
//   description: string;
//   items: string[];
//   onChange: (items: string[]) => void;
// }) {
//   const [newValue, setNewValue] = useState("");

//   function addItem() {
//     const value = newValue.trim();
//     if (!value || items.some((item) => item.toLowerCase() === value.toLowerCase())) {
//       return;
//     }
//     onChange([...items, value]);
//     setNewValue("");
//   }

//   return (
//     <div className="border border-border rounded-xl p-4 space-y-3">
//       <div>
//         <p className="text-sm font-medium text-text-title">{title}</p>
//         <p className="text-xs text-text-secondary mt-1">{description}</p>
//       </div>

//       <div className="flex flex-wrap gap-2">
//         {items.map((item) => (
//           <span
//             key={item}
//             className="inline-flex items-center gap-2 bg-primary/10 text-primary px-3 py-1.5 rounded-lg text-xs"
//           >
//             {item}
//             <button
//               type="button"
//               onClick={() => onChange(items.filter((entry) => entry !== item))}
//               className="hover:text-red-500"
//               aria-label={`Supprimer ${item}`}
//             >
//               <X size={13} />
//             </button>
//           </span>
//         ))}
//       </div>

//       <div className="flex gap-2">
//         <input
//           value={newValue}
//           onChange={(e) => setNewValue(e.target.value)}
//           onKeyDown={(e) => {
//             if (e.key === "Enter") {
//               e.preventDefault();
//               addItem();
//             }
//           }}
//           placeholder="Ajouter une valeur..."
//           className="flex-1 min-w-0 bg-background border border-border rounded-lg px-3 py-2 text-sm outline-none focus:border-primary"
//         />
//         <button
//           type="button"
//           onClick={addItem}
//           className="bg-primary/10 text-primary px-3 rounded-lg"
//           aria-label="Ajouter"
//         >
//           <Plus size={17} />
//         </button>
//       </div>
//     </div>
//   );
// }

export default function SettingsPage() {
  // const [activeSection, setActiveSection] =
  //   useState<SectionId>("general");

  // const [settings, setSettings] =
  //   useState<SettingsState>(initialSettings);

  // const [saved, setSaved] = useState(false);
  // const [logoName, setLogoName] = useState("Aucun logo importé");
  // const [showPassword, setShowPassword] = useState(false);

  // function updateSection<K extends keyof SettingsState>(
  //   section: K,
  //   values: Partial<SettingsState[K]>
  // ) {
  //   setSettings((previous) => ({
  //     ...previous,
  //     [section]: {
  //       ...previous[section],
  //       ...values,
  //     },
  //   }));
  //   setSaved(false);
  // }

  // function saveSettings(event: FormEvent<HTMLFormElement>) {
  //   event.preventDefault();

  //   // Démonstration : remplacer par un appel API en production.
  //   setSaved(true);
  // }

  // function resetSettings() {
  //   if (!window.confirm("Restaurer les paramètres de démonstration ?")) return;
  //   setSettings(initialSettings);
  //   setSaved(false);
  // }

  // const currentSection = sections.find(
  //   (section) => section.id === activeSection
  // );

  return (
    <>
      <h1>en cours de developpement</h1>
    </>
  )

  // return (
  //   <div className="min-h-screen bg-background p-4 md:p-6 space-y-6">
  //     {/* En-tête */}
  //     <div>
  //       <p className="text-sm text-text-secondary mb-2">
  //         CRM / Configuration
  //       </p>
  //       <h1 className="text-2xl font-bold text-text-title">Paramètres</h1>
  //       <p className="text-sm text-text-secondary mt-1">
  //         Configurez le fonctionnement général de votre CRM ImoFast.
  //       </p>
  //     </div>

  //     <div className="grid grid-cols-1 lg:grid-cols-[250px_minmax(0,1fr)] gap-5 items-start">
  //       {/* Navigation */}
  //       <aside className="bg-surface border border-border rounded-2xl p-3">
  //         <p className="text-xs font-semibold uppercase tracking-wider text-text-tertiary px-3 py-3">
  //           Configuration
  //         </p>

  //         <nav className="space-y-1">
  //           {sections.map((section) => (
  //             <button
  //               key={section.id}
  //               onClick={() => {
  //                 setActiveSection(section.id);
  //                 setSaved(false);
  //               }}
  //               className={`w-full flex items-center gap-3 p-3 rounded-xl text-left transition ${
  //                 activeSection === section.id
  //                   ? "bg-primary/10 text-primary"
  //                   : "text-text-secondary hover:bg-background"
  //               }`}
  //             >
  //               <section.icon size={18} />
  //               <div className="flex-1 min-w-0">
  //                 <p className="text-sm font-medium">{section.label}</p>
  //                 <p className="text-[10px] opacity-70 mt-0.5 truncate">
  //                   {section.description}
  //                 </p>
  //               </div>
  //               <ChevronRight size={15} />
  //             </button>
  //           ))}
  //         </nav>
  //       </aside>

  //       {/* Contenu */}
  //       <main className="bg-surface border border-border rounded-2xl overflow-hidden">
  //         <form onSubmit={saveSettings}>
  //           <div className="p-5 md:p-7">
  //             <div className="flex items-center gap-3 mb-7">
  //               {currentSection && (
  //                 <div className="w-11 h-11 rounded-xl bg-primary/10 text-primary flex items-center justify-center">
  //                   <currentSection.icon size={21} />
  //                 </div>
  //               )}
  //               <div>
  //                 <h2 className="font-semibold text-text-title">
  //                   {currentSection?.label}
  //                 </h2>
  //                 <p className="text-xs text-text-secondary mt-1">
  //                   {currentSection?.description}
  //                 </p>
  //               </div>
  //             </div>

  //             {/* GÉNÉRAL */}
  //             {activeSection === "general" && (
  //               <div className="space-y-6">
  //                 <SectionHeading
  //                   title="Identité du CRM"
  //                   description="Informations générales de votre espace ImoFast."
  //                 />

  //                 <div className="flex flex-col sm:flex-row items-start gap-4">
  //                   <div className="w-20 h-20 rounded-2xl bg-primary/10 flex items-center justify-center text-primary">
  //                     <Building2 size={35} />
  //                   </div>
  //                   <div className="space-y-2">
  //                     <p className="font-medium text-sm text-text-title">
  //                       Logo de la plateforme
  //                     </p>
  //                     <p className="text-xs text-text-secondary">
  //                       {logoName}. Format PNG, JPG ou SVG.
  //                     </p>
  //                     <label className="inline-flex items-center gap-2 border border-border px-3 py-2 rounded-lg text-xs cursor-pointer hover:bg-background">
  //                       <Upload size={15} />
  //                       Importer un logo
  //                       <input
  //                         type="file"
  //                         accept="image/png,image/jpeg,image/svg+xml"
  //                         className="hidden"
  //                         onChange={(e) => {
  //                           const file = e.target.files?.[0];
  //                           if (file) {
  //                             setLogoName(file.name);
  //                             setSaved(false);
  //                           }
  //                         }}
  //                       />
  //                     </label>
  //                   </div>
  //                 </div>

  //                 <div className="grid sm:grid-cols-2 gap-4">
  //                   <Field
  //                     label="Nom de la plateforme"
  //                     value={settings.general.name}
  //                     onChange={(value) =>
  //                       updateSection("general", { name: value })
  //                     }
  //                   />
  //                   <Field
  //                     label="Adresse e-mail"
  //                     value={settings.general.email}
  //                     onChange={(value) =>
  //                       updateSection("general", { email: value })
  //                     }
  //                     type="email"
  //                   />
  //                   <Field
  //                     label="Téléphone"
  //                     value={settings.general.phone}
  //                     onChange={(value) =>
  //                       updateSection("general", { phone: value })
  //                     }
  //                   />
  //                   <Field
  //                     label="Site web"
  //                     value={settings.general.website}
  //                     onChange={(value) =>
  //                       updateSection("general", { website: value })
  //                     }
  //                   />
  //                 </div>

  //                 <label className="block">
  //                   <span className="text-sm font-medium text-text-title">
  //                     Description
  //                   </span>
  //                   <textarea
  //                     rows={3}
  //                     value={settings.general.description}
  //                     onChange={(e) =>
  //                       updateSection("general", {
  //                         description: e.target.value,
  //                       })
  //                     }
  //                     className="mt-2 w-full bg-background border border-border rounded-xl px-3 py-3 text-sm outline-none resize-none"
  //                   />
  //                 </label>

  //                 <div className="border-t border-border pt-5">
  //                   <SectionHeading
  //                     title="Paramètres régionaux"
  //                     description="Définissez les formats utilisés dans le CRM."
  //                   />
  //                   <div className="grid sm:grid-cols-2 gap-4">
  //                     <SelectField
  //                       label="Langue"
  //                       value={settings.general.language}
  //                       onChange={(value) =>
  //                         updateSection("general", { language: value })
  //                       }
  //                       options={[
  //                         { label: "Français", value: "Français" },
  //                         { label: "English", value: "English" },
  //                       ]}
  //                     />
  //                     <SelectField
  //                       label="Devise"
  //                       value={settings.general.currency}
  //                       onChange={(value) =>
  //                         updateSection("general", { currency: value })
  //                       }
  //                       options={[
  //                         { label: "FCFA - XAF", value: "XAF" },
  //                         { label: "Euro - EUR", value: "EUR" },
  //                         { label: "Dollar - USD", value: "USD" },
  //                       ]}
  //                     />
  //                     <SelectField
  //                       label="Fuseau horaire"
  //                       value={settings.general.timezone}
  //                       onChange={(value) =>
  //                         updateSection("general", { timezone: value })
  //                       }
  //                       options={[
  //                         {
  //                           label: "Afrique / Douala",
  //                           value: "Africa/Douala",
  //                         },
  //                         {
  //                           label: "Europe / Paris",
  //                           value: "Europe/Paris",
  //                         },
  //                         {
  //                           label: "UTC",
  //                           value: "UTC",
  //                         },
  //                       ]}
  //                     />
  //                   </div>
  //                 </div>
  //               </div>
  //             )}

  //             {/* PRÉFÉRENCES */}
  //             {activeSection === "preferences" && (
  //               <div className="space-y-6">
  //                 <SectionHeading
  //                   title="Préférences d'affichage"
  //                   description="Personnalisez votre expérience de travail."
  //                 />

  //                 <div className="grid sm:grid-cols-2 gap-4">
  //                   <SelectField
  //                     label="Format de date"
  //                     value={settings.preferences.dateFormat}
  //                     onChange={(value) =>
  //                       updateSection("preferences", { dateFormat: value })
  //                     }
  //                     options={[
  //                       { label: "JJ/MM/AAAA", value: "DD/MM/YYYY" },
  //                       { label: "AAAA-MM-JJ", value: "YYYY-MM-DD" },
  //                       { label: "MM/JJ/AAAA", value: "MM/DD/YYYY" },
  //                     ]}
  //                   />
  //                   <SelectField
  //                     label="Page d'accueil par défaut"
  //                     value={settings.preferences.defaultView}
  //                     onChange={(value) =>
  //                       updateSection("preferences", { defaultView: value })
  //                     }
  //                     options={[
  //                       { label: "Tableau de bord", value: "Tableau de bord" },
  //                       { label: "Biens immobiliers", value: "Biens immobiliers" },
  //                       { label: "Calendrier", value: "Calendrier" },
  //                     ]}
  //                   />
  //                 </div>

  //                 <div className="divide-y divide-border">
  //                   <Toggle
  //                     label="Mode compact"
  //                     description="Réduire les espaces dans les tableaux et les listes."
  //                     checked={settings.preferences.compactMode}
  //                     onChange={(value) =>
  //                       updateSection("preferences", { compactMode: value })
  //                     }
  //                   />
  //                   <Toggle
  //                     label="Confirmation avant suppression"
  //                     description="Demander une confirmation avant de supprimer un élément."
  //                     checked={settings.preferences.confirmDelete}
  //                     onChange={(value) =>
  //                       updateSection("preferences", { confirmDelete: value })
  //                     }
  //                   />
  //                   <Toggle
  //                     label="Mémoriser les filtres"
  //                     description="Conserver les derniers filtres utilisés."
  //                     checked={settings.preferences.rememberFilters}
  //                     onChange={(value) =>
  //                       updateSection("preferences", { rememberFilters: value })
  //                     }
  //                   />
  //                 </div>
  //               </div>
  //             )}

  //             {/* IMMOBILIER */}
  //             {activeSection === "real-estate" && (
  //               <div className="space-y-5">
  //                 <SectionHeading
  //                   title="Configuration immobilière"
  //                   description="Définissez les catégories et les statuts disponibles dans le CRM."
  //                 />

  //                 <TagEditor
  //                   title="Types de biens"
  //                   description="Catégories de biens gérées par ImoFast."
  //                   items={settings.realEstate.propertyTypes}
  //                   onChange={(items) =>
  //                     updateSection("realEstate", { propertyTypes: items })
  //                   }
  //                 />

  //                 <TagEditor
  //                   title="Statuts des biens"
  //                   description="États possibles d'un bien immobilier."
  //                   items={settings.realEstate.statuses}
  //                   onChange={(items) =>
  //                     updateSection("realEstate", { statuses: items })
  //                   }
  //                 />

  //                 <TagEditor
  //                   title="Types de transaction"
  //                   description="Opérations immobilières autorisées."
  //                   items={settings.realEstate.transactionTypes}
  //                   onChange={(items) =>
  //                     updateSection("realEstate", {
  //                       transactionTypes: items,
  //                     })
  //                   }
  //                 />

  //                 <div className="grid sm:grid-cols-2 gap-4">
  //                   <Field
  //                     label="Durée par défaut d'une annonce (jours)"
  //                     type="number"
  //                     value={settings.realEstate.defaultListingDuration}
  //                     onChange={(value) =>
  //                       updateSection("realEstate", {
  //                         defaultListingDuration: value,
  //                       })
  //                     }
  //                   />
  //                   <Field
  //                     label="Nombre minimum de photos"
  //                     type="number"
  //                     value={settings.realEstate.minimumPhotos}
  //                     onChange={(value) =>
  //                       updateSection("realEstate", {
  //                         minimumPhotos: Number(value),
  //                       })
  //                     }
  //                   />
  //                 </div>

  //                 <Toggle
  //                   label="Photos obligatoires"
  //                   description="Exiger des photos avant de publier une annonce."
  //                   checked={settings.realEstate.requirePhotos}
  //                   onChange={(value) =>
  //                     updateSection("realEstate", { requirePhotos: value })
  //                   }
  //                 />
  //               </div>
  //             )}

  //             {/* PROSPECTION */}
  //             {activeSection === "prospection" && (
  //               <div className="space-y-5">
  //                 <SectionHeading
  //                   title="Paramètres de prospection"
  //                   description="Configurez le suivi des appels et les relances commerciales."
  //                 />

  //                 <TagEditor
  //                   title="Résultats des appels"
  //                   description="Valeurs disponibles lors de l'enregistrement d'un appel."
  //                   items={settings.prospection.callResults}
  //                   onChange={(items) =>
  //                     updateSection("prospection", { callResults: items })
  //                   }
  //                 />

  //                 <div className="grid sm:grid-cols-2 gap-4">
  //                   <Field
  //                     label="Durée moyenne d'appel (minutes)"
  //                     type="number"
  //                     value={settings.prospection.defaultCallDuration}
  //                     onChange={(value) =>
  //                       updateSection("prospection", {
  //                         defaultCallDuration: value,
  //                       })
  //                     }
  //                   />
  //                   <SelectField
  //                     label="Délai de relance par défaut"
  //                     value={settings.prospection.defaultCallbackDelay}
  //                     onChange={(value) =>
  //                       updateSection("prospection", {
  //                         defaultCallbackDelay: value,
  //                       })
  //                     }
  //                     options={[
  //                       { label: "Le jour même", value: "0" },
  //                       { label: "1 jour", value: "1" },
  //                       { label: "2 jours", value: "2" },
  //                       { label: "3 jours", value: "3" },
  //                       { label: "7 jours", value: "7" },
  //                     ]}
  //                   />
  //                 </div>

  //                 <div className="divide-y divide-border">
  //                   <Toggle
  //                     label="Rappel automatique"
  //                     description="Créer un rappel lorsqu'un appel est marqué « À rappeler »."
  //                     checked={settings.prospection.callbackReminder}
  //                     onChange={(value) =>
  //                       updateSection("prospection", {
  //                         callbackReminder: value,
  //                       })
  //                     }
  //                   />
  //                   <Toggle
  //                     label="Compte rendu obligatoire"
  //                     description="Exiger une note pour chaque appel enregistré."
  //                     checked={settings.prospection.requireCallNotes}
  //                     onChange={(value) =>
  //                       updateSection("prospection", {
  //                         requireCallNotes: value,
  //                       })
  //                     }
  //                   />
  //                 </div>
  //               </div>
  //             )}

  //             {/* CALENDRIER */}
  //             {activeSection === "calendar" && (
  //               <div className="space-y-5">
  //                 <SectionHeading
  //                   title="Calendrier et rendez-vous"
  //                   description="Définissez les horaires de travail et les rappels."
  //                 />

  //                 <div className="grid sm:grid-cols-2 gap-4">
  //                   <Field
  //                     label="Heure de début"
  //                     type="time"
  //                     value={settings.calendar.startHour}
  //                     onChange={(value) =>
  //                       updateSection("calendar", { startHour: value })
  //                     }
  //                   />
  //                   <Field
  //                     label="Heure de fin"
  //                     type="time"
  //                     value={settings.calendar.endHour}
  //                     onChange={(value) =>
  //                       updateSection("calendar", { endHour: value })
  //                     }
  //                   />
  //                   <SelectField
  //                     label="Durée par défaut d'un rendez-vous"
  //                     value={settings.calendar.defaultAppointmentDuration}
  //                     onChange={(value) =>
  //                       updateSection("calendar", {
  //                         defaultAppointmentDuration: value,
  //                       })
  //                     }
  //                     options={[
  //                       { label: "15 minutes", value: "15" },
  //                       { label: "30 minutes", value: "30" },
  //                       { label: "45 minutes", value: "45" },
  //                       { label: "1 heure", value: "60" },
  //                       { label: "2 heures", value: "120" },
  //                     ]}
  //                   />
  //                   <SelectField
  //                     label="Rappel avant rendez-vous"
  //                     value={settings.calendar.reminderBefore}
  //                     onChange={(value) =>
  //                       updateSection("calendar", { reminderBefore: value })
  //                     }
  //                     options={[
  //                       { label: "5 minutes", value: "5" },
  //                       { label: "15 minutes", value: "15" },
  //                       { label: "30 minutes", value: "30" },
  //                       { label: "1 heure", value: "60" },
  //                       { label: "1 jour", value: "1440" },
  //                     ]}
  //                   />
  //                 </div>

  //                 <div>
  //                   <p className="text-sm font-medium text-text-title mb-3">
  //                     Jours de travail
  //                   </p>
  //                   <div className="flex flex-wrap gap-2">
  //                     {weekDays.map((day) => {
  //                       const active =
  //                         settings.calendar.workingDays.includes(day);
  //                       return (
  //                         <button
  //                           key={day}
  //                           type="button"
  //                           onClick={() => {
  //                             const days = active
  //                               ? settings.calendar.workingDays.filter(
  //                                   (item) => item !== day
  //                                 )
  //                               : [...settings.calendar.workingDays, day];

  //                             updateSection("calendar", {
  //                               workingDays: days,
  //                             });
  //                           }}
  //                           className={`px-3 py-2 rounded-lg text-xs ${
  //                             active
  //                               ? "bg-primary text-primary-foreground"
  //                               : "bg-background border border-border text-text-secondary"
  //                           }`}
  //                         >
  //                           {day}
  //                         </button>
  //                       );
  //                     })}
  //                   </div>
  //                 </div>

  //                 <Toggle
  //                   label="Activer les rappels"
  //                   description="Afficher les rappels avant les rendez-vous."
  //                   checked={settings.calendar.enableReminders}
  //                   onChange={(value) =>
  //                     updateSection("calendar", {
  //                       enableReminders: value,
  //                     })
  //                   }
  //                 />
  //               </div>
  //             )}

  //             {/* NOTIFICATIONS */}
  //             {activeSection === "notifications" && (
  //               <div className="space-y-5">
  //                 <SectionHeading
  //                   title="Notifications"
  //                   description="Choisissez les événements qui doivent générer une alerte."
  //                 />

  //                 <div className="divide-y divide-border">
  //                   <Toggle
  //                     label="Notifications par e-mail"
  //                     description="Recevoir les alertes par e-mail."
  //                     checked={settings.notifications.email}
  //                     onChange={(value) =>
  //                       updateSection("notifications", { email: value })
  //                     }
  //                   />
  //                   <Toggle
  //                     label="Notifications navigateur"
  //                     description="Afficher les alertes dans le navigateur."
  //                     checked={settings.notifications.browser}
  //                     onChange={(value) =>
  //                       updateSection("notifications", { browser: value })
  //                     }
  //                   />
  //                 </div>

  //                 <div className="border-t border-border pt-4">
  //                   <p className="text-sm font-semibold text-text-title mb-2">
  //                     Événements à surveiller
  //                   </p>
  //                   <div className="divide-y divide-border">
  //                     {[
  //                       ["newLeads", "Nouveaux prospects", "Nouvelle demande ou nouveau contact."],
  //                       ["newVisits", "Demandes de visite", "Nouvelle demande de visite d'un bien."],
  //                       ["callbacks", "Relances", "Rappels d'appels à effectuer."],
  //                       ["newListings", "Nouvelles annonces", "Nouvelle annonce ajoutée."],
  //                       ["payments", "Paiements", "Confirmation ou échec d'un paiement."],
  //                       ["dailySummary", "Résumé quotidien", "Recevoir un récapitulatif chaque jour."],
  //                     ].map(([key, label, description]) => (
  //                       <Toggle
  //                         key={key}
  //                         label={label}
  //                         description={description}
  //                         checked={
  //                           settings.notifications[
  //                             key as keyof SettingsState["notifications"]
  //                           ]
  //                         }
  //                         onChange={(value) =>
  //                           updateSection("notifications", {
  //                             [key]: value,
  //                           })
  //                         }
  //                       />
  //                     ))}
  //                   </div>
  //                 </div>
  //               </div>
  //             )}

  //             {/* PAIEMENTS */}
  //             {activeSection === "payments" && (
  //               <div className="space-y-5">
  //                 <SectionHeading
  //                   title="Paiements et commissions"
  //                   description="Configurez les paramètres financiers du CRM."
  //                 />

  //                 <div className="grid sm:grid-cols-2 gap-4">
  //                   <SelectField
  //                     label="Devise principale"
  //                     value={settings.payments.currency}
  //                     onChange={(value) =>
  //                       updateSection("payments", { currency: value })
  //                     }
  //                     options={[
  //                       { label: "FCFA - XAF", value: "XAF" },
  //                       { label: "Euro - EUR", value: "EUR" },
  //                       { label: "Dollar - USD", value: "USD" },
  //                     ]}
  //                   />
  //                   <SelectField
  //                     label="Mode de calcul des commissions"
  //                     value={settings.payments.commissionType}
  //                     onChange={(value) =>
  //                       updateSection("payments", {
  //                         commissionType: value,
  //                       })
  //                     }
  //                     options={[
  //                       { label: "Pourcentage", value: "percentage" },
  //                       { label: "Montant fixe", value: "fixed" },
  //                     ]}
  //                   />
  //                   <Field
  //                     label={
  //                       settings.payments.commissionType === "percentage"
  //                         ? "Taux de commission (%)"
  //                         : "Commission fixe (FCFA)"
  //                     }
  //                     type="number"
  //                     value={settings.payments.commissionValue}
  //                     onChange={(value) =>
  //                       updateSection("payments", {
  //                         commissionValue: value,
  //                       })
  //                     }
  //                   />
  //                   <Field
  //                     label="Préfixe des références"
  //                     value={settings.payments.paymentReferencePrefix}
  //                     onChange={(value) =>
  //                       updateSection("payments", {
  //                         paymentReferencePrefix: value,
  //                       })
  //                     }
  //                   />
  //                 </div>

  //                 <TagEditor
  //                   title="Méthodes de paiement"
  //                   description="Moyens de paiement acceptés ou configurés."
  //                   items={settings.payments.paymentMethods}
  //                   onChange={(items) =>
  //                     updateSection("payments", { paymentMethods: items })
  //                   }
  //                 />

  //                 <div className="bg-warning/10 text-warning rounded-xl p-4 flex gap-3">
  //                   <Info size={18} className="shrink-0 mt-0.5" />
  //                   <p className="text-xs leading-relaxed">
  //                     Ces paramètres définissent les préférences du CRM.
  //                     Ils ne configurent pas directement un opérateur Mobile
  //                     Money ou un agrégateur de paiement.
  //                   </p>
  //                 </div>
  //               </div>
  //             )}

  //             {/* SÉCURITÉ */}
  //             {activeSection === "security" && (
  //               <div className="space-y-5">
  //                 <SectionHeading
  //                   title="Sécurité et protection"
  //                   description="Configurez les règles de sécurité de votre espace."
  //                 />

  //                 <div className="divide-y divide-border">
  //                   <Toggle
  //                     label="Authentification à deux facteurs"
  //                     description="Ajouter une étape de vérification lors de la connexion."
  //                     checked={settings.security.twoFactor}
  //                     onChange={(value) =>
  //                       updateSection("security", { twoFactor: value })
  //                     }
  //                   />
  //                   <Toggle
  //                     label="Alertes de connexion"
  //                     description="Signaler les nouvelles connexions."
  //                     checked={settings.security.loginAlerts}
  //                     onChange={(value) =>
  //                       updateSection("security", { loginAlerts: value })
  //                     }
  //                   />
  //                 </div>

  //                 <SelectField
  //                   label="Durée de session"
  //                   value={settings.security.sessionDuration}
  //                   onChange={(value) =>
  //                     updateSection("security", { sessionDuration: value })
  //                   }
  //                   options={[
  //                     { label: "1 heure", value: "1" },
  //                     { label: "8 heures", value: "8" },
  //                     { label: "24 heures", value: "24" },
  //                     { label: "7 jours", value: "168" },
  //                   ]}
  //                 />

  //                 <div className="border-t border-border pt-5 space-y-4">
  //                   <h3 className="font-semibold text-sm text-text-title">
  //                     Changer le mot de passe
  //                   </h3>
  //                   <label className="block">
  //                     <span className="text-sm text-text-secondary">
  //                       Mot de passe actuel
  //                     </span>
  //                     <div className="relative mt-2">
  //                       <input
  //                         type={showPassword ? "text" : "password"}
  //                         placeholder="Mot de passe actuel"
  //                         className="w-full bg-background border border-border rounded-xl px-3 py-2.5 pr-11 text-sm outline-none"
  //                       />
  //                       <button
  //                         type="button"
  //                         onClick={() => setShowPassword(!showPassword)}
  //                         className="absolute right-3 top-1/2 -translate-y-1/2 text-text-tertiary"
  //                         aria-label="Afficher ou masquer"
  //                       >
  //                         {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
  //                       </button>
  //                     </div>
  //                   </label>
  //                   <Field
  //                     label="Nouveau mot de passe"
  //                     value=""
  //                     onChange={() => {}}
  //                     type="password"
  //                     placeholder="À connecter au système d'authentification"
  //                   />
  //                   <p className="text-xs text-text-tertiary">
  //                     Le changement de mot de passe doit être traité par le
  //                     service d'authentification, et non par les préférences
  //                     locales du CRM.
  //                   </p>
  //                 </div>
  //               </div>
  //             )}

  //             {/* INTÉGRATIONS */}
  //             {activeSection === "integrations" && (
  //               <div className="space-y-5">
  //                 <SectionHeading
  //                   title="Intégrations externes"
  //                   description="Services qui peuvent être connectés à ImoFast."
  //                 />

  //                 {[
  //                   {
  //                     name: "Firebase",
  //                     description: "Authentification, base de données et stockage.",
  //                     icon: Database,
  //                     status: "À configurer",
  //                   },
  //                   {
  //                     name: "Orange Money",
  //                     description: "Paiements Mobile Money.",
  //                     icon: Smartphone,
  //                     status: "À configurer",
  //                   },
  //                   {
  //                     name: "MTN Mobile Money",
  //                     description: "Paiements Mobile Money.",
  //                     icon: Wallet,
  //                     status: "À configurer",
  //                   },
  //                   {
  //                     name: "Service e-mail",
  //                     description: "Envoi de notifications et de confirmations.",
  //                     icon: Mail,
  //                     status: "À configurer",
  //                   },
  //                   {
  //                     name: "WhatsApp",
  //                     description: "Communication avec les prospects et clients.",
  //                     icon: MessageSquare,
  //                     status: "À configurer",
  //                   },
  //                 ].map((integration) => (
  //                   <div
  //                     key={integration.name}
  //                     className="flex flex-col sm:flex-row sm:items-center gap-3 border border-border rounded-xl p-4"
  //                   >
  //                     <div className="w-10 h-10 rounded-xl bg-primary/10 text-primary flex items-center justify-center">
  //                       <integration.icon size={19} />
  //                     </div>
  //                     <div className="flex-1">
  //                       <p className="text-sm font-medium text-text-title">
  //                         {integration.name}
  //                       </p>
  //                       <p className="text-xs text-text-secondary mt-1">
  //                         {integration.description}
  //                       </p>
  //                     </div>
  //                     <span className="text-xs text-warning bg-warning/10 px-3 py-1.5 rounded-lg">
  //                       {integration.status}
  //                     </span>
  //                   </div>
  //                 ))}

  //                 <div className="bg-primary/5 rounded-xl p-4 text-xs text-text-secondary leading-relaxed">
  //                   Les clés API, secrets et identifiants doivent être stockés
  //                   côté serveur dans des variables d'environnement sécurisées.
  //                   Ne les expose pas dans le frontend.
  //                 </div>
  //               </div>
  //             )}

  //             {/* MAINTENANCE */}
  //             {activeSection === "maintenance" && (
  //               <div className="space-y-5">
  //                 <SectionHeading
  //                   title="Maintenance et données"
  //                   description="Informations sur le système et opérations de maintenance."
  //                 />

  //                 <div className="grid sm:grid-cols-2 gap-4">
  //                   {[
  //                     ["Application", "ImoFast CRM"],
  //                     ["Version", "1.0.0"],
  //                     ["Environnement", "Démonstration"],
  //                     ["Stockage", "Backend à connecter"],
  //                   ].map(([label, value]) => (
  //                     <div key={label} className="bg-background rounded-xl p-4">
  //                       <p className="text-xs text-text-secondary">{label}</p>
  //                       <p className="font-semibold text-sm text-text-title mt-1">
  //                         {value}
  //                       </p>
  //                     </div>
  //                   ))}
  //                 </div>

  //                 <div className="border border-border rounded-xl p-4 space-y-3">
  //                   <div className="flex items-center gap-3">
  //                     <Download size={20} className="text-primary" />
  //                     <div>
  //                       <p className="text-sm font-medium text-text-title">
  //                         Exportation des données
  //                       </p>
  //                       <p className="text-xs text-text-secondary mt-1">
  //                         Préparer l'export des données du CRM.
  //                       </p>
  //                     </div>
  //                   </div>
  //                   <button
  //                     type="button"
  //                     onClick={() =>
  //                       window.alert(
  //                         "L'export sera disponible après connexion au backend."
  //                       )
  //                     }
  //                     className="w-full border border-border rounded-xl py-2.5 text-sm text-text-title hover:bg-background"
  //                   >
  //                     Exporter les données
  //                   </button>
  //                 </div>

  //                 <div className="border border-border rounded-xl p-4 space-y-3">
  //                   <div className="flex items-center gap-3">
  //                     <Database size={20} className="text-primary" />
  //                     <div>
  //                       <p className="text-sm font-medium text-text-title">
  //                         Sauvegarde
  //                       </p>
  //                       <p className="text-xs text-text-secondary mt-1">
  //                         Gestion des sauvegardes de la base de données.
  //                       </p>
  //                     </div>
  //                   </div>
  //                   <button
  //                     type="button"
  //                     onClick={() =>
  //                       window.alert(
  //                         "La sauvegarde doit être exécutée par le backend."
  //                       )
  //                     }
  //                     className="w-full border border-border rounded-xl py-2.5 text-sm text-text-title hover:bg-background"
  //                   >
  //                     Vérifier les sauvegardes
  //                   </button>
  //                 </div>

  //                 <div className="bg-warning/10 text-warning rounded-xl p-4 flex gap-3">
  //                   <Info size={18} className="shrink-0" />
  //                   <p className="text-xs leading-relaxed">
  //                     Les opérations de sauvegarde, de restauration et de
  //                     suppression des données doivent être exécutées et
  //                     sécurisées côté backend.
  //                   </p>
  //                 </div>
  //               </div>
  //             )}
  //           </div>

  //           {/* Footer */}
  //           <div className="sticky bottom-0 bg-surface border-t border-border p-4 md:px-7 flex flex-col sm:flex-row items-center justify-between gap-3">
  //             <button
  //               type="button"
  //               onClick={resetSettings}
  //               className="flex items-center gap-2 text-sm text-text-secondary hover:text-text-title"
  //             >
  //               <RotateCcw size={16} />
  //               Restaurer les valeurs initiales
  //             </button>

  //             <div className="flex items-center gap-3">
  //               {saved && (
  //                 <span className="flex items-center gap-1.5 text-xs text-success">
  //                   <Check size={15} />
  //                   Modifications enregistrées
  //                 </span>
  //               )}
  //               <button
  //                 type="submit"
  //                 className="flex items-center justify-center gap-2 bg-primary text-primary-foreground px-5 py-2.5 rounded-xl text-sm font-medium"
  //               >
  //                 <Save size={16} />
  //                 Enregistrer les modifications
  //               </button>
  //             </div>
  //           </div>
  //         </form>
  //       </main>
  //     </div>
  //   </div>
  // );
}
