

import { useNavigate } from "react-router-dom";

import {
  Building2,
  ArrowLeft,
  ArrowRight,
  Store,
  Package,
  FolderKanban,
  ShoppingCart,
  FilePlus2,
  RefreshCw,
} from "lucide-react";

// ==================================================
// PURCHASE OPTIONS
// ==================================================

const purchaseOptions = [
  {
    id: 1,
    title: "Project Purchase",
    description:
      "Manage project-wise purchase orders, materials and procurement activities associated with ongoing projects.",
    action: "Explore",
    icon: FolderKanban,
    path: "/operations/purchase/project-purchase",
    category: "Project procurement",
  },
  {
    id: 2,
    title: "General Purchase",
    description:
      "Manage regular purchase orders and procurement activities that are not associated with any specific project.",
    action: "Explore",
    icon: ShoppingCart,
    path: "/operations/purchase/general-purchase-orders",
    category: "General procurement",
  },
  {
    id: 3,
    title: "Create Purchase Bill",
    description:
      "Create and manage purchase bills by recording vendor information, purchased items and transaction details.",
    action: "Create Bill",
    icon: FilePlus2,
    path: "/operations/purchase/create-bill",
    category: "Purchase transactions",
  },
];

// ==================================================
// PURCHASE HUB
// ==================================================

export default function PurchaseHub() {
  const navigate = useNavigate();

  // ==================================================
  // NAVIGATION HANDLERS
  // ==================================================

  const handleNavigation = (path) => {
    navigate(path);
  };

  const handleRefresh = () => {
    window.location.reload();
  };

  // ==================================================
  // RENDER
  // ==================================================

  return (
    <main className="min-h-screen bg-zinc-950 text-zinc-100">
      <div className="mx-auto max-w-7xl px-5 py-8 sm:px-8 lg:px-10">

        {/* ==================================================
            HEADER
        ================================================== */}
        <header className="mb-10 flex flex-wrap items-center justify-between gap-5 border-b border-zinc-800 pb-7">

          {/* BRAND */}
          <div className="flex items-center gap-4">
            <div className="grid h-12 w-12 place-items-center rounded-xl bg-emerald-600">
              <Building2 size={24} className="text-white" />
            </div>

            <div>
              <h1 className="text-xl font-semibold tracking-tight">
                Vikram Engineering
              </h1>

              <p className="mt-1 text-xs tracking-[0.2em] text-zinc-500">
                OPERATIONS / PURCHASE
              </p>
            </div>
          </div>

          {/* BACK TO OPERATIONS */}
          <button
            type="button"
            onClick={() => handleNavigation("/operations")}
            className="flex items-center gap-2 rounded-lg border border-zinc-800 px-4 py-2.5 text-sm text-zinc-400 transition hover:border-zinc-600 hover:text-white"
          >
            <ArrowLeft size={16} />
            Operations
          </button>
        </header>

        {/* ==================================================
            DASHBOARD INTRODUCTION
        ================================================== */}
        <section className="mb-10">

          <p className="mb-3 text-sm font-medium tracking-widest text-emerald-400">
            PURCHASE WORKSPACE
          </p>

          <div className="flex flex-wrap items-end justify-between gap-6">

            {/* TITLE AND DESCRIPTION */}
            <div>
              <h2 className="text-3xl font-semibold tracking-tight sm:text-4xl">
                Purchase Dashboard
              </h2>

              <p className="mt-3 max-w-2xl text-sm leading-6 text-zinc-400">
                Manage project procurement, general purchases, vendors,
                line items and purchase bills from one centralized workspace.
              </p>
            </div>

            {/* DASHBOARD SHORTCUTS */}
            <div className="flex flex-wrap items-center gap-3">

              {/* VENDOR DIRECTORY */}
              <button
                type="button"
                onClick={() =>
                  handleNavigation("/operations/purchase/vendors")
                }
                className="flex items-center gap-2 rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-4 py-2.5 text-sm font-medium text-emerald-400 transition hover:bg-emerald-500/20"
              >
                <Store size={17} />
                Vendor Directory
                <ArrowRight size={15} />
              </button>

              {/* LINE ITEM DIRECTORY */}
              <button
                type="button"
                onClick={() =>
                  handleNavigation("/operations/purchase/line-items")
                }
                className="flex items-center gap-2 rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-4 py-2.5 text-sm font-medium text-emerald-400 transition hover:bg-emerald-500/20"
              >
                <Package size={17} />
                Line Item Directory
                <ArrowRight size={15} />
              </button>

              {/* REFRESH */}
              <button
                type="button"
                onClick={handleRefresh}
                className="flex items-center gap-2 rounded-lg border border-zinc-800 px-4 py-2.5 text-sm text-zinc-300 transition hover:border-zinc-700 hover:bg-zinc-900"
              >
                <RefreshCw size={16} />
                Refresh
              </button>
            </div>
          </div>
        </section>

        {/* ==================================================
            PURCHASE OPERATIONS
        ================================================== */}
        <section>

          {/* SECTION HEADER */}
          <div className="mb-6">
            <h3 className="text-xl font-semibold text-white">
              Purchase Operations
            </h3>

            <p className="mt-2 text-sm text-zinc-500">
              Select a purchase category to continue.
            </p>
          </div>

          {/* PURCHASE OPTIONS TABLE */}
          <div className="overflow-hidden rounded-2xl border border-zinc-800 bg-zinc-900 shadow-xl shadow-black/20">

            <div className="overflow-x-auto">
              <table className="w-full text-left">

                {/* TABLE HEADER */}
                <thead className="border-b border-zinc-800 bg-zinc-950/70">
                  <tr>
                    <th className="px-7 py-5 text-xs font-semibold uppercase tracking-widest text-zinc-500">
                      Purchase Option
                    </th>

                    <th className="px-7 py-5 text-xs font-semibold uppercase tracking-widest text-zinc-500">
                      Description
                    </th>

                    <th className="px-7 py-5 text-right text-xs font-semibold uppercase tracking-widest text-zinc-500">
                      Action
                    </th>
                  </tr>
                </thead>

                {/* TABLE BODY */}
                <tbody className="divide-y divide-zinc-800/80">

                  {purchaseOptions.map((option) => {
                    const Icon = option.icon;

                    return (
                      <tr
                        key={option.id}
                        onClick={() => handleNavigation(option.path)}
                        className="group cursor-pointer transition-colors duration-200 hover:bg-emerald-500/[0.045]"
                      >

                        {/* PURCHASE CATEGORY */}
                        <td className="min-w-[260px] px-7 py-8">
                          <div className="flex items-center gap-5">

                            <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl border border-emerald-500/20 bg-emerald-500/10 transition-all duration-200 group-hover:scale-105 group-hover:border-emerald-500/40 group-hover:bg-emerald-500/15">
                              <Icon
                                size={29}
                                strokeWidth={1.8}
                                className="text-emerald-400"
                              />
                            </div>

                            <div>
                              <p className="text-base font-semibold text-zinc-100 transition group-hover:text-emerald-400 sm:text-lg">
                                {option.title}
                              </p>

                              <p className="mt-2 text-xs font-medium uppercase tracking-wider text-zinc-500">
                                {option.category}
                              </p>
                            </div>
                          </div>
                        </td>

                        {/* DESCRIPTION */}
                        <td className="min-w-[300px] px-7 py-8">
                          <p className="max-w-xl text-sm leading-7 text-zinc-400 sm:text-[15px]">
                            {option.description}
                          </p>
                        </td>

                        {/* ACTION BUTTON */}
                        <td className="whitespace-nowrap px-7 py-8 text-right">
                          <button
                            type="button"
                            onClick={(event) => {
                              event.stopPropagation();
                              handleNavigation(option.path);
                            }}
                            className="inline-flex items-center gap-3 rounded-xl border border-zinc-700 bg-zinc-800/80 px-6 py-3.5 text-sm font-semibold text-zinc-200 transition-all duration-200 group-hover:border-emerald-500/30 group-hover:bg-emerald-500/10 group-hover:text-emerald-400"
                          >
                            {option.action}

                            <ArrowRight
                              size={18}
                              className="transition-transform duration-200 group-hover:translate-x-1"
                            />
                          </button>
                        </td>
                      </tr>
                    );
                  })}

                </tbody>
              </table>
            </div>
          </div>
        </section>

        {/* ==================================================
            FOOTER
        ================================================== */}
        <footer className="mt-16 border-t border-zinc-800 pt-6 text-xs text-zinc-500">
          © {new Date().getFullYear()} Vikram Engineering. All rights reserved.
        </footer>

      </div>
    </main>
  );
}

