import { Link } from "react-router-dom";

export default function Brand() {
  return (
    <Link
      to="/"
      className="flex items-center gap-3"
      aria-label="Vikram Engineering home"
    >
      <img
        src="/Bikram_Engineering_ERP_Origin_logo.png"
        alt="Vikram Engineering Logo"
        className="h-12 w-12 shrink-0 rounded-lg object-contain"
      />

      <span>
        <span className="block text-sm font-semibold tracking-tight text-zinc-100">
          Vikram Engineering
        </span>

        <span className="mt-0.5 block text-[11px] tracking-[0.13em] text-zinc-400">
          ERP WORKSPACE
        </span>
      </span>
    </Link>
  );
}