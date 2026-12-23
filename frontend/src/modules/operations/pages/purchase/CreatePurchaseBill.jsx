
import { useNavigate } from "react-router-dom";

import {
  FileText,
  ArrowLeft,
  ArrowRight,
  FolderKanban,
  Package,
  Plus,
  ClipboardList,
} from "lucide-react";

// ==================================================
// PURCHASE BILL OPTION CARD
// ==================================================

function PurchaseBillCard({
  icon: Icon,
  title,
  description,
  viewPath,
  createPath,
  type,
}) {
  const navigate = useNavigate();

  return (
    <div className="overflow-hidden rounded-2xl border border-zinc-800 bg-zinc-900">

      {/* CARD HEADER */}
      <div className="border-b border-zinc-800 p-6">
        <div className="flex items-start gap-4">
          <div className="grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-emerald-500/10 text-emerald-400">
            <Icon size={24} />
          </div>

          <div>
            <h3 className="text-lg font-semibold text-white">
              {title}
            </h3>

            <p className="mt-2 text-sm leading-6 text-zinc-400">
              {description}
            </p>
          </div>
        </div>
      </div>

      {/* CARD ACTIONS */}
      <div className="grid grid-cols-1 gap-3 p-5 sm:grid-cols-2">

        {/* VIEW BILLS */}
        <button
          type="button"
          onClick={() => navigate(viewPath)}
          className="group flex items-center justify-between gap-3 rounded-xl border border-zinc-800 bg-zinc-950/50 p-4 text-left transition hover:border-emerald-500/40 hover:bg-emerald-500/5"
        >
          <div className="flex items-center gap-3">
            <ClipboardList
              size={19}
              className="shrink-0 text-zinc-400 transition group-hover:text-emerald-400"
            />

            <div>
              <p className="text-sm font-medium text-zinc-200">
                View All Bills
              </p>

              <p className="mt-1 text-xs text-zinc-500">
                Browse existing {type} bills
              </p>
            </div>
          </div>

          <ArrowRight
            size={17}
            className="shrink-0 text-zinc-600 transition group-hover:translate-x-1 group-hover:text-emerald-400"
          />
        </button>

        {/* CREATE BILL */}
        <button
          type="button"
          onClick={() => navigate(createPath)}
          className="group flex items-center justify-between gap-3 rounded-xl border border-emerald-500/20 bg-emerald-500/5 p-4 text-left transition hover:border-emerald-500/50 hover:bg-emerald-500/10"
        >
          <div className="flex items-center gap-3">
            <Plus
              size={19}
              className="shrink-0 text-emerald-400"
            />

            <div>
              <p className="text-sm font-medium text-emerald-400">
                Create New Bill
              </p>

              <p className="mt-1 text-xs text-zinc-500">
                Generate a new {type} bill
              </p>
            </div>
          </div>

          <ArrowRight
            size={17}
            className="shrink-0 text-emerald-500/60 transition group-hover:translate-x-1 group-hover:text-emerald-400"
          />
        </button>

      </div>
    </div>
  );
}

// ==================================================
// CREATE PURCHASE BILL PAGE
// ==================================================

export default function CreatePurchaseBill() {
  const navigate = useNavigate();

  return (
    <main className="min-h-screen bg-zinc-950 text-zinc-100">
      <div className="mx-auto min-h-screen max-w-7xl px-5 py-8 sm:px-8 lg:px-10">

        {/* HEADER */}
        <header className="mb-10 flex flex-wrap items-center justify-between gap-5 border-b border-zinc-800 pb-7">
          <div className="flex items-center gap-4">
            <div className="grid h-12 w-12 place-items-center rounded-xl bg-emerald-600">
              <FileText size={24} className="text-white" />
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

          <button
            type="button"
            onClick={() => navigate("/operations/purchase")}
            className="flex items-center gap-2 rounded-lg border border-zinc-800 px-4 py-2.5 text-sm text-zinc-400 transition hover:border-zinc-600 hover:text-white"
          >
            <ArrowLeft size={16} />
            Purchase
          </button>
        </header>

        {/* INTRODUCTION */}
        <section className="mb-10">
          <p className="mb-3 text-sm font-medium tracking-widest text-emerald-400">
            PURCHASE WORKSPACE
          </p>

          <h2 className="text-3xl font-semibold tracking-tight sm:text-4xl">
            Purchase Bills
          </h2>

          <p className="mt-3 max-w-2xl text-sm leading-6 text-zinc-400">
            Manage purchase bills for project-related and general
            purchases. View existing bills or create new ones.
          </p>
        </section>

        {/* BILL CATEGORIES */}
        <section className="grid grid-cols-1 gap-6 lg:grid-cols-2">

          <PurchaseBillCard
            icon={FolderKanban}
            title="Project Purchase Bills"
            description="Manage bills associated with specific projects and their respective purchases."
            type="project"
            viewPath="/operations/purchase/project-bills"
            createPath="/operations/purchase/project-bills/create"
          />

          <PurchaseBillCard
            icon={Package}
            title="General Purchase Bills"
            description="Manage purchases that are not associated with any particular project."
            type="general"
            viewPath="/operations/purchase/general-bills"
            createPath="/operations/purchase/general-bills/create"
          />

        </section>

        {/* FOOTER */}
        <footer className="mt-16 border-t border-zinc-800 pt-6 text-xs text-zinc-500">
          © {new Date().getFullYear()} Vikram Engineering. All rights reserved.
        </footer>

      </div>
    </main>
  );
}
