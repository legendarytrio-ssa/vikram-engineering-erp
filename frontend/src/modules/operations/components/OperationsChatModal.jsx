
import { useEffect } from "react";
import {
  Hash,
  MessageSquare,
  X,
  Radio,
  ShoppingCart,
  Package,
  ShieldCheck,
  CircleDot,
} from "lucide-react";

import { Chat } from "../../chat/index.js";

const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL || "http://localhost:3000";

export default function OperationsChatModal({ project, onClose }) {
  useEffect(() => {
    if (!project) return;

    const handleKeyDown = (event) => {
      if (event.key === "Escape") {
        onClose();
      }
    };

    document.addEventListener("keydown", handleKeyDown);
    document.body.style.overflow = "hidden";

    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      document.body.style.overflow = "";
    };
  }, [project, onClose]);

  if (!project) return null;

  return (
    <div
      className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/80 p-3 backdrop-blur-md sm:p-6"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) {
          onClose();
        }
      }}
    >
      <div className="relative flex h-[90vh] max-h-[900px] w-full max-w-6xl flex-col overflow-hidden rounded-2xl border border-zinc-700/80 bg-zinc-950 shadow-[0_30px_120px_rgba(0,0,0,0.75)]">

        {/* Top accent */}
        <div className="absolute left-0 right-0 top-0 h-[2px] bg-gradient-to-r from-transparent via-emerald-400 to-transparent" />

        {/* Header */}
        <div className="flex shrink-0 items-center justify-between gap-4 border-b border-zinc-800 bg-zinc-900/95 px-5 py-4 sm:px-7">
          <div className="flex min-w-0 items-center gap-4">

            <div className="relative grid h-12 w-12 shrink-0 place-items-center rounded-xl border border-emerald-500/20 bg-emerald-500/10">
              <ShoppingCart
                size={22}
                className="text-emerald-400"
              />
              <span className="absolute -right-1 -top-1 h-3 w-3 rounded-full border-2 border-zinc-900 bg-emerald-400" />
            </div>

            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-lg font-semibold tracking-tight text-white">
                  Project Procurement Room
                </h2>

                <span className="rounded-md border border-emerald-500/20 bg-emerald-500/10 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-emerald-400">
                  Purchase Department
                </span>
              </div>

              <div className="mt-1.5 flex flex-wrap items-center gap-2 text-xs text-zinc-400">
                <span className="flex items-center gap-1 font-medium text-zinc-300">
                  <Hash size={12} />
                  {project.projectCode}
                </span>

                <span className="text-zinc-700">/</span>

                <span className="truncate">
                  {project.projectName}
                </span>
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close procurement room"
            className="ml-2 grid h-10 w-10 shrink-0 place-items-center rounded-xl border border-zinc-700 bg-zinc-800/70 text-zinc-400 transition hover:border-red-500/30 hover:bg-red-500/10 hover:text-red-400"
          >
            <X size={19} />
          </button>
        </div>

        {/* Procurement context bar */}
        <div className="flex shrink-0 flex-wrap items-center justify-between gap-3 border-b border-zinc-800/80 bg-zinc-950 px-5 py-3 sm:px-7">

          <div className="flex flex-wrap items-center gap-4">
            <div className="flex items-center gap-2 text-xs text-zinc-400">
              <div className="grid h-7 w-7 place-items-center rounded-lg bg-zinc-900 border border-zinc-800">
                <Package size={14} className="text-emerald-400" />
              </div>
              <span>Project Purchase Communication</span>
            </div>

            <div className="hidden h-4 w-px bg-zinc-800 sm:block" />

            <div className="flex items-center gap-2 text-xs text-zinc-500">
              <Radio size={14} className="text-emerald-400" />
              <span>Shared project channel</span>
            </div>
          </div>

          <div className="flex items-center gap-2 rounded-lg border border-emerald-500/15 bg-emerald-500/5 px-3 py-1.5">
            <CircleDot size={12} className="text-emerald-400" />
            <span className="text-[10px] font-semibold uppercase tracking-wider text-emerald-400">
              Procurement Workspace
            </span>
          </div>
        </div>

        {/* Chat body */}
        <div className="relative min-h-0 flex-1 overflow-hidden bg-zinc-950">
          <Chat
            id={project.projectCode}
            name={project.projectCode}
            description={project.projectName}
            apiBaseUrl={`${API_BASE_URL}/api/chat`}
            height="100%"
            joinLabel="Join project chat"
            className="chat-modal"
          />
        </div>

        {/* Footer */}
        <div className="flex shrink-0 flex-wrap items-center justify-between gap-3 border-t border-zinc-800 bg-zinc-900/80 px-5 py-3 sm:px-7">

          <div className="flex items-center gap-2 text-[11px] text-zinc-500">
            <ShieldCheck size={14} className="text-emerald-500" />
            <span>
              Project-related purchase discussions are shared with room members.
            </span>
          </div>

          <div className="flex items-center gap-2 text-[10px] font-semibold uppercase tracking-widest text-zinc-600">
            <ShoppingCart size={12} />
            Procurement
          </div>
        </div>
      </div>
    </div>
  );
}
