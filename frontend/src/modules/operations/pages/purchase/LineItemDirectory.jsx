
import { useState, useEffect, useCallback, useMemo } from "react";
import { useNavigate } from "react-router-dom";

import {
  Package,
  Search,
  RefreshCw,
  Loader2,
  AlertCircle,
  ArrowLeft,
  ArrowRight,
} from "lucide-react";

import { fetchAllLineItems } from "../../services/lineitemService.js";
import LineItemDetailsModal from "../../components/LineItemDetailsModal.jsx";

// ==================================================
// HELPERS
// ==================================================

const getErrorMessage = (error) => {
  return (
    error.response?.data?.message ||
    error.response?.data?.error ||
    error.message ||
    "Unable to fetch line items."
  );
};

const formatCurrency = (amount = 0) => {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  }).format(Number(amount) || 0);
};

// ==================================================
// LINE ITEM TABLE
// ==================================================

function LineItemTable({ items, startIndex, onViewDetails }) {
  return (
    <div className="overflow-hidden rounded-xl border border-zinc-800 bg-zinc-900">
      <div className="overflow-x-auto">
        <table className="w-full min-w-[420px] text-left">
          <thead>
            <tr className="border-b border-zinc-800 bg-zinc-900/80">
              <th className="w-16 px-4 py-4 text-xs font-semibold tracking-wider text-zinc-400">
                S.No.
              </th>

              <th className="px-4 py-4 text-xs font-semibold tracking-wider text-zinc-400">
                Item Name
              </th>

              <th className="px-4 py-4 text-xs font-semibold tracking-wider text-zinc-400">
                Price
              </th>

              <th className="w-28 px-4 py-4 text-center text-xs font-semibold tracking-wider text-zinc-400">
                Details
              </th>
            </tr>
          </thead>

          <tbody>
            {items.length > 0 ? (
              items.map((item, index) => (
                <tr
                  key={item._id}
                  className="border-b border-zinc-800/80 last:border-b-0 transition hover:bg-zinc-800/40"
                >
                  <td className="px-4 py-4 text-sm text-zinc-500">
                    {startIndex + index + 1}
                  </td>

                  <td className="px-4 py-4">
                    <p className="text-sm font-medium text-zinc-200">
                      {item.name}
                    </p>
                  </td>

                  <td className="px-4 py-4 text-sm font-medium text-zinc-300">
                    {formatCurrency(item.price)}
                  </td>

                  <td className="px-4 py-4 text-center">
                    <button
                      type="button"
                      onClick={() => onViewDetails(item)}
                      title="View Line Item Details"
                      className="inline-flex items-center justify-center rounded-lg border border-zinc-700 p-2 text-zinc-400 transition hover:border-emerald-500/40 hover:bg-emerald-500/5 hover:text-emerald-400"
                    >
                      <ArrowRight size={16} />
                    </button>
                  </td>
                </tr>
              ))
            ) : (
              <tr>
                <td
                  colSpan={4}
                  className="px-4 py-12 text-center text-sm text-zinc-500"
                >
                  No line items in this column.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

// ==================================================
// LINE ITEM DIRECTORY
// ==================================================

export default function LineItemDirectory() {
  const navigate = useNavigate();

  const [lineItems, setLineItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");

  // Selected item for the details modal
  const [selectedLineItemId, setSelectedLineItemId] = useState(null);

  // ==================================================
  // FETCH LINE ITEMS
  // ==================================================

  const fetchLineItems = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const data = await fetchAllLineItems();
      setLineItems(data);
    } catch (error) {
      console.error("Failed to fetch line items:", error);
      setError(getErrorMessage(error));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchLineItems();
  }, [fetchLineItems]);

  // ==================================================
  // FILTER LINE ITEMS
  // ==================================================

  const filteredLineItems = useMemo(() => {
    const query = search.trim().toLowerCase();

    if (!query) return lineItems;

    return lineItems.filter((item) =>
      item.name?.toLowerCase().includes(query)
    );
  }, [lineItems, search]);

  // ==================================================
  // SPLIT INTO TWO COLUMNS
  // ==================================================

  const midpoint = Math.ceil(filteredLineItems.length / 2);

  const leftColumn = filteredLineItems.slice(0, midpoint);
  const rightColumn = filteredLineItems.slice(midpoint);

  // ==================================================
  // VIEW DETAILS
  // ==================================================

  const handleViewDetails = (item) => {
    setSelectedLineItemId(item._id);
  };

  const handleCloseModal = () => {
    setSelectedLineItemId(null);
  };

  // ==================================================
  // RENDER
  // ==================================================

  return (
    <main className="min-h-screen bg-zinc-950 text-zinc-100">
      <div className="mx-auto min-h-screen max-w-7xl px-5 py-8 sm:px-8 lg:px-10">

        {/* HEADER */}
        <header className="mb-10 flex flex-wrap items-center justify-between gap-5 border-b border-zinc-800 pb-7">
          <div className="flex items-center gap-4">
            <div className="grid h-12 w-12 place-items-center rounded-xl bg-emerald-600">
              <Package size={24} className="text-white" />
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
        <section className="mb-9">
          <p className="mb-3 text-sm font-medium tracking-widest text-emerald-400">
            PURCHASE WORKSPACE
          </p>

          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <h2 className="text-3xl font-semibold tracking-tight sm:text-4xl">
                Line Items Directory
              </h2>

              <p className="mt-3 max-w-2xl text-sm leading-6 text-zinc-400">
                Browse the available line items, view their prices,
                and access their specifications.
              </p>
            </div>

            <button
              type="button"
              onClick={fetchLineItems}
              disabled={loading}
              className="flex items-center gap-2 rounded-lg border border-zinc-800 px-4 py-2.5 text-sm text-zinc-300 transition hover:bg-zinc-900 disabled:opacity-50"
            >
              <RefreshCw
                size={16}
                className={loading ? "animate-spin" : ""}
              />
              Refresh
            </button>
          </div>
        </section>

        {/* LINE ITEMS SECTION */}
        <section>
          <div className="mb-5 flex flex-wrap items-center justify-between gap-4">
            <div>
              <h3 className="text-xl font-semibold text-white">
                All Line Items
              </h3>

              <p className="mt-1 text-sm text-zinc-500">
                Select a line item to view its complete details and specifications.
              </p>
            </div>

            <span className="rounded-lg border border-zinc-800 bg-zinc-900 px-3 py-2 text-xs text-zinc-400">
              {loading
                ? "Loading..."
                : `${filteredLineItems.length} Items`}
            </span>
          </div>

          {/* SEARCH */}
          <div className="relative mb-6 max-w-md">
            <Search
              size={18}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-500"
            />

            <input
              type="text"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search by line item name..."
              className="w-full rounded-lg border border-zinc-800 bg-zinc-900 py-3 pl-10 pr-4 text-sm text-white outline-none transition placeholder:text-zinc-600 focus:border-emerald-500/50"
            />
          </div>

          {/* LOADING / ERROR / EMPTY / LINE ITEMS */}
          {loading ? (
            <div className="flex flex-col items-center justify-center rounded-xl border border-zinc-800 bg-zinc-900/50 py-20">
              <Loader2
                size={28}
                className="animate-spin text-emerald-400"
              />

              <p className="mt-4 text-sm text-zinc-400">
                Loading line items...
              </p>
            </div>
          ) : error ? (
            <div className="rounded-xl border border-red-500/20 bg-red-500/5 py-14 text-center">
              <AlertCircle
                size={30}
                className="mx-auto text-red-400"
              />

              <p className="mt-3 text-sm text-red-400">
                {error}
              </p>

              <button
                type="button"
                onClick={fetchLineItems}
                className="mt-4 rounded-lg bg-zinc-800 px-4 py-2 text-sm text-white transition hover:bg-zinc-700"
              >
                Try Again
              </button>
            </div>
          ) : filteredLineItems.length === 0 ? (
            <div className="rounded-xl border border-zinc-800 bg-zinc-900/50 py-16 text-center">
              <Package
                size={32}
                className="mx-auto text-zinc-600"
              />

              <h4 className="mt-4 font-medium text-zinc-300">
                {search
                  ? "No matching line items"
                  : "No line items available"}
              </h4>

              <p className="mt-2 text-sm text-zinc-500">
                {search
                  ? "Try changing your search keywords."
                  : "Line items will appear here when they are created."}
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-2">
              <LineItemTable
                items={leftColumn}
                startIndex={0}
                onViewDetails={handleViewDetails}
              />

              <LineItemTable
                items={rightColumn}
                startIndex={midpoint}
                onViewDetails={handleViewDetails}
              />
            </div>
          )}
        </section>

        {/* FOOTER */}
        <footer className="mt-16 border-t border-zinc-800 pt-6 text-xs text-zinc-500">
          © {new Date().getFullYear()} Vikram Engineering. All rights reserved.
        </footer>
      </div>

      {/* LINE ITEM DETAILS MODAL */}
      {selectedLineItemId && (
        <LineItemDetailsModal
          lineItemId={selectedLineItemId}
          onClose={handleCloseModal}
          onSaved={fetchLineItems}
        />
      )}
    </main>
  );
}
