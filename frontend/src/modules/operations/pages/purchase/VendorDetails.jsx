
import { useCallback, useEffect, useState } from "react";
import {
  ArrowLeft,
  BriefcaseBusiness,
  IndianRupee,
  Loader2,
  RefreshCw,
  Store,
} from "lucide-react";
import { useNavigate, useParams } from "react-router-dom";

import { fetchVendorDetails } from "../../services/vendorService.js";
import MasterLedger from "../../components/MasterLedger.jsx";

// ==================================================
// HELPERS
// ==================================================

const formatCurrency = (amount = 0) => {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  }).format(Number(amount) || 0);
};

// ==================================================
// VENDOR DETAILS PAGE
// ==================================================

export default function VendorDetails() {
  const { vendorId } = useParams();
  const navigate = useNavigate();

  const [vendor, setVendor] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");

  // ==================================================
  // FETCH VENDOR DETAILS
  // ==================================================

  const loadVendorDetails = useCallback(
    async (isRefresh = false) => {
      try {
        if (isRefresh) {
          setRefreshing(true);
        } else {
          setLoading(true);
        }

        setError("");

        const data = await fetchVendorDetails(vendorId);
        setVendor(data);
      } catch (err) {
        setError(
          err.message || "Unable to fetch vendor details."
        );
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [vendorId]
  );

  useEffect(() => {
    loadVendorDetails();
  }, [loadVendorDetails]);

  // ==================================================
  // LOADING STATE
  // ==================================================

  if (loading) {
    return (
      <div className="min-h-screen bg-zinc-950 p-8 text-zinc-100">
        <div className="flex min-h-[50vh] items-center justify-center gap-3 text-zinc-400">
          <Loader2 size={22} className="animate-spin text-emerald-400" />
          <span className="text-sm">
            Loading vendor details...
          </span>
        </div>
      </div>
    );
  }

  // ==================================================
  // ERROR STATE
  // ==================================================

  if (error || !vendor) {
    return (
      <div className="min-h-screen bg-zinc-950 p-6 text-zinc-100">
        <button
          onClick={() =>
            navigate("/operations/purchase/vendors")
          }
          className="mb-6 flex items-center gap-2 text-sm text-zinc-400 transition hover:text-white"
        >
          <ArrowLeft size={17} />
          Back to Vendors
        </button>

        <div className="rounded-xl border border-red-500/20 bg-zinc-900 p-6">
          <p className="text-sm font-medium text-red-400">
            {error || "Vendor not found."}
          </p>

          <button
            onClick={() => loadVendorDetails()}
            className="mt-4 rounded-lg border border-zinc-700 bg-zinc-800 px-4 py-2 text-sm text-zinc-200 transition hover:bg-zinc-700"
          >
            Try Again
          </button>
        </div>
      </div>
    );
  }

  // ==================================================
  // SUMMARY CARDS
  // ==================================================

  const summaryCards = [
    {
      title: "Total Orders Booked",
      value: formatCurrency(vendor.totalOrderBooked),
      icon: BriefcaseBusiness,
    },
    {
      title: "Ongoing Projects",
      value: vendor.ongoingProjects?.length || 0,
      icon: Store,
    },
    {
      title: "Total Payment Paid",
      value: formatCurrency(vendor.totalPaymentPaid),
      icon: IndianRupee,
    },
    {
      title: "Total Payment Due",
      value: formatCurrency(vendor.totalPaymentDue),
      icon: IndianRupee,
    },
  ];

  // ==================================================
  // MAIN UI
  // ==================================================

  return (
    <div className="min-h-screen space-y-6 bg-zinc-950 p-4 text-zinc-100 sm:p-6">

      {/* HEADER */}
      <div className="flex flex-wrap items-center justify-between gap-4">

        <div className="flex items-center gap-3">
          <button
            onClick={() =>
              navigate("/operations/purchase/vendors")
            }
            title="Back to Vendors"
            className="rounded-lg border border-zinc-800 bg-zinc-900 p-2 text-zinc-400 transition hover:border-zinc-700 hover:bg-zinc-800 hover:text-white"
          >
            <ArrowLeft size={19} />
          </button>

          <div>
            <p className="text-xs font-medium uppercase tracking-wider text-zinc-500">
              Purchase / Vendors
            </p>

            <h1 className="mt-1 text-xl font-semibold text-white">
              {vendor.name}
            </h1>

            {vendor.description && (
              <p className="mt-1 text-sm text-zinc-400">
                {vendor.description}
              </p>
            )}
          </div>
        </div>

        <button
          onClick={() => loadVendorDetails(true)}
          disabled={refreshing}
          className="flex items-center gap-2 rounded-lg border border-zinc-800 bg-zinc-900 px-3 py-2 text-sm text-zinc-300 transition hover:border-zinc-700 hover:bg-zinc-800 hover:text-white disabled:cursor-not-allowed disabled:opacity-50"
        >
          <RefreshCw
            size={15}
            className={refreshing ? "animate-spin" : ""}
          />
          Refresh
        </button>
      </div>

      {/* SUMMARY CARDS */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {summaryCards.map((card) => {
          const Icon = card.icon;

          return (
            <div
              key={card.title}
              className="rounded-xl border border-zinc-800 bg-zinc-900 p-4 transition hover:border-zinc-700"
            >
              <div className="flex items-center justify-between gap-3">
                <p className="text-sm text-zinc-400">
                  {card.title}
                </p>

                <div className="rounded-lg bg-emerald-500/10 p-2">
                  <Icon
                    size={17}
                    className="text-emerald-400"
                  />
                </div>
              </div>

              <p className="mt-4 text-xl font-semibold text-zinc-100">
                {card.value}
              </p>
            </div>
          );
        })}
      </div>

      {/* MASTER LEDGER SECTION */}
      <div className="space-y-4">

        <div className="border-b border-zinc-800 pb-4">
          <h2 className="text-lg font-semibold text-white">
            Master Ledger
          </h2>

          <p className="mt-1 text-sm text-zinc-400">
            Transaction history and running account balance
            for this vendor.
          </p>
        </div>

        <MasterLedger vendorId={vendor._id} />

      </div>
    </div>
  );
}
