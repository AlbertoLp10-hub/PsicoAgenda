"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { CalendarDays, Home, MoreHorizontal, NotebookPen, Users } from "lucide-react";
import clsx from "clsx";

const ITEMS = [
  { href: "/", label: "Inicio", icon: Home },
  { href: "/agenda", label: "Agenda", icon: CalendarDays },
  { href: "/pacientes", label: "Pacientes", icon: Users },
  { href: "/sesiones", label: "Sesiones", icon: NotebookPen },
  { href: "/mas", label: "Más", icon: MoreHorizontal },
];

export function BottomNav() {
  const pathname = usePathname();

  return (
    <nav
      aria-label="Navegación principal"
      className="fixed inset-x-0 bottom-0 z-30 border-t border-[var(--border)] bg-white/95 backdrop-blur md:top-0 md:h-full md:w-60 md:border-r md:border-t-0"
    >
      <div className="mx-auto flex max-w-3xl md:h-full md:max-w-none md:flex-col md:gap-1 md:p-3">
        <span className="hidden px-3 py-4 text-lg font-semibold text-[var(--primary)] md:block">
          PsicoAgenda
        </span>
        {ITEMS.map((item) => {
          const active = item.href === "/" ? pathname === "/" : pathname.startsWith(item.href);
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              className={clsx(
                "flex flex-1 flex-col items-center gap-1 py-2 text-xs md:flex-none md:flex-row md:gap-3 md:rounded-xl md:px-3 md:py-3 md:text-base",
                active
                  ? "text-[var(--primary)] md:bg-[var(--primary-soft)]"
                  : "text-[var(--muted)] hover:text-[var(--primary)]",
              )}
            >
              <Icon size={22} aria-hidden />
              {item.label}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
