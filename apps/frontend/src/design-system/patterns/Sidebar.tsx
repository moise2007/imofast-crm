
import { NavLink } from "react-router-dom";

import {
  LayoutDashboard,
  Users,
  Building2,
  Phone,
  CalendarDays,
  Settings,
  Wallet,
  Target,
  ChevronRight,
  UserCog,
} from "lucide-react";

import type { LucideIcon } from "lucide-react";



// -----------------------------------------
// Types
// -----------------------------------------

interface NavigationItem {
  label: string;
  path: string;
  icon: LucideIcon;
}

interface NavigationGroup {
  title: string;
  items: NavigationItem[];
}

interface SidebarProps {
  showUsers: boolean;
}

// -----------------------------------------
// Navigation
// -----------------------------------------

const NAVIGATION: NavigationGroup[] = [
  {
    title: "Espace principal",
    items: [
      {
        label: "Tableau de bord",
        path: "/dashboard",
        icon: LayoutDashboard,
      },
    ],
  },

  {
    title: "Gestion commerciale",
    items: [
      {
        label: "Prospects",
        path: "/prospects",
        icon: Users,
      },
      {
        label: "Biens immobiliers",
        path: "/properties",
        icon: Building2,
      },
      {
        label: "Suivi des appels",
        path: "/calls",
        icon: Phone,
      },
    ],
  },

  {
    title: "Organisation",
    items: [
      {
        label: "Calendrier",
        path: "/calendar",
        icon: CalendarDays,
      },
      {
        label: "Rendez-vous",
        path: "/appointments",
        icon: CalendarDays,
      },
      {
        label: "Objectifs",
        path: "/objectives",
        icon: Target,
      },
      {
        label: "Commissions",
        path: "/commissions",
        icon: Wallet,
      },
    ],
  },
];

// -----------------------------------------
// Sidebar
// -----------------------------------------

export default function Sidebar({
  showUsers,
}: SidebarProps) {

  // Ajouter la rubrique utilisateurs uniquement
  // lorsque showUsers vaut true.

  const navigation = [...NAVIGATION];

  if (showUsers) {
    navigation.push({
      title: "Administration",
      items: [
        {
          label: "Utilisateurs",
          path: "/users",
          icon: UserCog,
        },
      ],
    });
  }

  return (
    <aside
      className="
        flex h-full  w-64 shrink-0 flex-col
         bg-surface
      "
      aria-label="Navigation principale"
    >

      {/* Navigation */}
      <nav
        className="flex-1 space-y-7 mt-15 overflow-y-auto px-4 py-7 "
        aria-label="Menu de navigation"
      >
        {navigation.map((group) => (
          <div key={group.title}>

            <h2
              className="
                mb-3 px-3 text-xs font-semibold
                tracking-wide text-text-tertiary
              "
            >
              {group.title}
            </h2>

            <div className="space-y-1">

              {group.items.map((item) => {
                const Icon = item.icon;

                return (
                  <NavLink
                    key={item.path}
                    to={item.path}
                    className={({ isActive }) =>
                      `
                        group flex items-center justify-between
                        rounded-xl px-3 py-3
                        text-[13px] font-medium
                        transition-all duration-200
                        ${
                          isActive
                            ? "bg-primary text-primary-foreground shadow-sm"
                            : "text-text-secondary hover:bg-background hover:text-text-title"
                        }
                      `
                    }
                  >
                    {({ isActive }) => (
                      <>
                        <span className="flex items-center gap-3">
                          <Icon
                            size={18}
                            strokeWidth={isActive ? 2.3 : 1.8}
                          />

                          {item.label}
                        </span>

                        {isActive && (
                          <ChevronRight size={15} />
                        )}
                      </>
                    )}
                  </NavLink>
                );
              })}

            </div>
          </div>
        ))}
      </nav>

      {/* Paramètres */}
      <div className="shrink-0 border-t border-border p-4">

        <NavLink
          to="/settings"
          className={({ isActive }) =>
            `
              flex items-center gap-3 rounded-xl
              px-3 py-3 text-[13px] font-medium
              transition-colors
              ${
                isActive
                  ? "bg-primary text-primary-foreground"
                  : "text-text-secondary hover:bg-background hover:text-text-title"
              }
            `
          }
        >
          <Settings size={18} />
          Paramètres
        </NavLink>

        <p className="mt-4 px-3 text-xs text-text-tertiary">
          ImoFast CRM · Gestion immobilière
        </p>

      </div>
    </aside>
  );
}
