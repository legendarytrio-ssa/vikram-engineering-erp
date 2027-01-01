import { useNavigate } from "react-router-dom";
import { ArrowUpRight, Shield } from "lucide-react";
import { openCeoWorkspace } from "../utils/ceoAccess";

/** Subtle, password-gated link to the CEO workspace from Sales pages. */
export default function CeoAccessLink({ className = "" }) {
  const navigate = useNavigate();

  return (
    <button
      type="button"
      onClick={() => openCeoWorkspace(navigate)}
      className={`inline-flex items-center gap-1.5 text-xs font-semibold text-amber-400 transition hover:text-amber-300 ${className}`}
    >
      <Shield size={13} />
      CEO Dashboard
      <ArrowUpRight size={13} />
    </button>
  );
}
