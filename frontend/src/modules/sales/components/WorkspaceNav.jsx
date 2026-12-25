import { useState } from "react";
import { Link, useLocation } from "react-router-dom";
import {
  Building2,
  ChevronRight,
  ClipboardList,
  FolderKanban,
  LayoutDashboard,
  Menu,
  Users,
  X,
} from "lucide-react";

const SALES_SECTIONS = [
  {
    to: "/sales",
    label: "Tender Desk",
    icon: LayoutDashboard,
    isActive: (path) => path === "/sales",
  },
  {
    to: "/sales/tenders",
    label: "Tenders",
    icon: ClipboardList,
    isActive: (path) => path.startsWith("/sales/tenders"),
  },
  {
    to: "/sales/projects",
    label: "Projects",
    icon: FolderKanban,
    isActive: (path) => path.startsWith("/sales/projects"),
  },
  {
    to: "/sales/clients",
    label: "Clients",
    icon: Users,
    isActive: (path) => path.startsWith("/sales/clients"),
  },
];

/**
 * Slim sticky header shared by Sales and CEO pages: brand on the left,
 * section shortcuts in the middle, and the page label on the right.
 */
export default function WorkspaceNav({ eyebrow }) {
  const { pathname } = useLocation();
  const [menuOpen, setMenuOpen] = useState(false);

  const inSales = pathname.startsWith("/sales");
  const inCeo = pathname.startsWith("/ceo");
  const closeMenu = () => setMenuOpen(false);

  return (
    <div className="sticky top-0 z-50 h-14 border-b border-zinc-800/90 bg-zinc-950/90 backdrop-blur-xl">
      <div className="mx-auto flex h-full max-w-[1600px] items-center justify-between gap-4 px-5 sm:px-8 lg:px-10">
        <Link
          to="/"
          onClick={closeMenu}
          className="flex shrink-0 items-center gap-2.5 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500/50"
          aria-label="Vikram Engineering home"
        >
          <span
            className={`grid h-8 w-8 place-items-center rounded-lg text-white ${
              inCeo ? "bg-amber-500" : "bg-emerald-600"
            }`}
          >
            <Building2 size={16} strokeWidth={1.9} />
          </span>
          <span className="leading-tight">
            <span className="block text-xs font-semibold tracking-tight text-zinc-100 sm:text-sm">
              Vikram Engineering
            </span>
            <span className="hidden text-[9px] tracking-[0.16em] text-zinc-500 sm:block">
              ERP WORKSPACE
            </span>
          </span>
        </Link>

        {inSales && (
          <nav
            aria-label="Sales section navigation"
            className="hidden items-center gap-0.5 lg:flex"
          >
            {SALES_SECTIONS.map((section, index) => {
              const Icon = section.icon;
              const isActive = section.isActive(pathname);
              return (
                <div key={section.to} className="flex items-center">
                  {index > 0 && (
                    <ChevronRight
                      size={12}
                      className="mx-1 text-zinc-700"
                      aria-hidden="true"
                    />
                  )}
                  <Link
                    to={section.to}
                    aria-current={isActive ? "page" : undefined}
                    className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium transition ${
                      isActive
                        ? "bg-emerald-500/10 text-emerald-300"
                        : "text-zinc-400 hover:bg-zinc-800/70 hover:text-zinc-100"
                    }`}
                  >
                    <Icon size={13} />
                    {section.label}
                  </Link>
                </div>
              );
            })}
          </nav>
        )}

        <div className="flex items-center gap-2">
          {eyebrow && (
            <span className="hidden items-center gap-2 rounded-full border border-zinc-800 bg-zinc-900 px-3 py-1.5 text-[10px] font-semibold tracking-[0.12em] text-zinc-300 sm:inline-flex">
              <span
                className={`h-1.5 w-1.5 rounded-full ${
                  inCeo
                    ? "bg-amber-400 shadow-[0_0_8px_rgba(251,191,36,0.7)]"
                    : "bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.7)]"
                }`}
              />
              {eyebrow}
            </span>
          )}

          {inSales && (
            <button
              type="button"
              onClick={() => setMenuOpen((open) => !open)}
              aria-label={menuOpen ? "Close sections menu" : "Open sections menu"}
              aria-expanded={menuOpen}
              className="grid h-9 w-9 shrink-0 place-items-center rounded-lg border border-zinc-800 bg-zinc-900 text-zinc-300 transition hover:border-zinc-700 hover:text-white lg:hidden"
            >
              {menuOpen ? <X size={17} /> : <Menu size={17} />}
            </button>
          )}
        </div>
      </div>

      {menuOpen && inSales && (
        <div className="absolute inset-x-0 top-14 border-b border-zinc-800 bg-zinc-950/98 p-4 shadow-2xl lg:hidden">
          <div className="mx-auto flex max-w-[1600px] flex-col gap-1">
            <p className="px-2 pb-1 text-[10px] font-semibold uppercase tracking-[0.16em] text-zinc-500">
              Sales sections
            </p>
            {SALES_SECTIONS.map((section) => {
              const Icon = section.icon;
              const isActive = section.isActive(pathname);
              return (
                <Link
                  key={section.to}
                  to={section.to}
                  onClick={closeMenu}
                  className={`flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium ${
                    isActive
                      ? "bg-emerald-500/10 text-emerald-300"
                      : "text-zinc-400 hover:bg-zinc-800 hover:text-zinc-100"
                  }`}
                >
                  <Icon size={14} /> {section.label}
                </Link>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
