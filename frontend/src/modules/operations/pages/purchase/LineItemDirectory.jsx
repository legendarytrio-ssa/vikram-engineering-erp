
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
  Plus,
  X,
  Trash2,
  Save,
} from "lucide-react";

import {
  fetchAllLineItems,
  createLineItem,
} from "../../services/lineitemService.js";

import LineItemDetailsModal from "../../components/LineItemDetailsModal.jsx";

// ==================================================
// HELPERS
// ==================================================

const getErrorMessage = (error) => {
  return (
    error.response?.data?.message ||
    error.response?.data?.error ||
    error.message ||
    "Something went wrong."
  );
};

const initialFormData = {
  itemCode: "",
  name: "",
  description: "",
  hsnCode: "",
  uom: "",
  quantity: "0",
  price: "",
  specifications: [],
};

// ==================================================
// CREATE LINE ITEM MODAL
// ==================================================

function CreateLineItemModal({ onClose, onCreated }) {
  const [formData, setFormData] = useState(initialFormData);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const handleChange = (event) => {
    const { name, value } = event.target;

    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  // ADD SPECIFICATION
  const handleAddSpecification = () => {
    setFormData((prev) => ({
      ...prev,
      specifications: [
        ...prev.specifications,
        { key: "", value: "" },
      ],
    }));
  };

  // UPDATE SPECIFICATION
  const handleSpecificationChange = (index, field, value) => {
    setFormData((prev) => ({
      ...prev,
      specifications: prev.specifications.map((spec, i) =>
        i === index
          ? { ...spec, [field]: value }
          : spec
      ),
    }));
  };

  // REMOVE SPECIFICATION
  const handleRemoveSpecification = (index) => {
    setFormData((prev) => ({
      ...prev,
      specifications: prev.specifications.filter(
        (_, i) => i !== index
      ),
    }));
  };

  // CREATE LINE ITEM
  const handleSubmit = async (event) => {
    event.preventDefault();
    setError("");

    const itemCode = formData.itemCode.trim();
    const name = formData.name.trim();
    const description = formData.description.trim();
    const hsnCode = formData.hsnCode.trim();
    const uom = formData.uom.trim();
    const quantity = Number(formData.quantity);
    const price = Number(formData.price);

    if (!itemCode || !name) {
      setError("Item code and item name are required.");
      return;
    }

    if (
      formData.quantity === "" ||
      !Number.isFinite(quantity) ||
      quantity < 0
    ) {
      setError("Please enter a valid quantity.");
      return;
    }

    if (
      formData.price === "" ||
      !Number.isFinite(price) ||
      price < 0
    ) {
      setError("Please enter a valid price.");
      return;
    }

    const hasIncompleteSpecification =
      formData.specifications.some(
        (spec) =>
          !spec.key.trim() || !spec.value.trim()
      );

    if (hasIncompleteSpecification) {
      setError(
        "Please complete or remove all empty specification fields."
      );
      return;
    }

    const specifications = formData.specifications.map(
      (spec) => ({
        key: spec.key.trim(),
        value: spec.value.trim(),
      })
    );

    try {
      setSaving(true);

      await createLineItem({
        itemCode,
        name,
        description,
        hsnCode,
        uom,
        quantity,
        price,
        specifications,
      });

      await onCreated();
      onClose();
    } catch (error) {
      console.error("Failed to create line item:", error);
      setError(getErrorMessage(error));
    } finally {
      setSaving(false);
    }
  };

  const inputClass =
    "w-full rounded-lg border border-zinc-800 bg-zinc-950 px-4 py-3 text-sm text-zinc-100 outline-none transition placeholder:text-zinc-600 focus:border-emerald-500/50";

  const labelClass =
    "mb-2 block text-sm font-medium text-zinc-300";

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !saving) {
          onClose();
        }
      }}
    >
      <div className="flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-zinc-800 bg-zinc-900 shadow-2xl">

        {/* MODAL HEADER */}
        <div className="flex items-center justify-between border-b border-zinc-800 px-6 py-5">
          <div>
            <h2 className="text-lg font-semibold text-white">
              Add New Line Item
            </h2>

            <p className="mt-1 text-sm text-zinc-500">
              Enter the item details and specifications.
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            disabled={saving}
            className="rounded-lg border border-zinc-800 p-2 text-zinc-400 transition hover:bg-zinc-800 hover:text-white disabled:opacity-50"
          >
            <X size={18} />
          </button>
        </div>

        {/* MODAL BODY */}
        <form
          onSubmit={handleSubmit}
          className="flex min-h-0 flex-1 flex-col"
        >
          <div className="overflow-y-auto px-6 py-6">

            {/* BASIC INFORMATION */}
            <div>
              <h3 className="mb-4 text-sm font-semibold text-emerald-400">
                Basic Information
              </h3>

              <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">

                {/* ITEM CODE */}
                <div>
                  <label className={labelClass}>
                    Item Code <span className="text-red-400">*</span>
                  </label>

                  <input
                    type="text"
                    name="itemCode"
                    value={formData.itemCode}
                    onChange={handleChange}
                    placeholder="e.g. LI00016"
                    required
                    className={inputClass}
                  />
                </div>

                {/* ITEM NAME */}
                <div>
                  <label className={labelClass}>
                    Item Name <span className="text-red-400">*</span>
                  </label>

                  <input
                    type="text"
                    name="name"
                    value={formData.name}
                    onChange={handleChange}
                    placeholder="Enter item name"
                    required
                    className={inputClass}
                  />
                </div>

                {/* HSN CODE */}
                <div>
                  <label className={labelClass}>
                    HSN Code
                  </label>

                  <input
                    type="text"
                    name="hsnCode"
                    value={formData.hsnCode}
                    onChange={handleChange}
                    placeholder="Enter HSN code"
                    className={inputClass}
                  />
                </div>

                {/* UOM */}
                <div>
                  <label className={labelClass}>
                    Unit of Measurement (UOM)
                  </label>

                  <input
                    type="text"
                    name="uom"
                    value={formData.uom}
                    onChange={handleChange}
                    placeholder="e.g. Nos, Kg, Meter"
                    className={inputClass}
                  />
                </div>

                {/* QUANTITY */}
                <div>
                  <label className={labelClass}>
                    Quantity <span className="text-red-400">*</span>
                  </label>

                  <input
                    type="number"
                    name="quantity"
                    value={formData.quantity}
                    onChange={handleChange}
                    min="0"
                    step="any"
                    required
                    className={inputClass}
                  />
                </div>

                {/* PRICE */}
                <div>
                  <label className={labelClass}>
                    Price (₹) <span className="text-red-400">*</span>
                  </label>

                  <input
                    type="number"
                    name="price"
                    value={formData.price}
                    onChange={handleChange}
                    placeholder="Enter price"
                    min="0"
                    step="any"
                    required
                    className={inputClass}
                  />
                </div>

              </div>

              {/* DESCRIPTION */}
              <div className="mt-5">
                <label className={labelClass}>
                  Description
                </label>

                <textarea
                  name="description"
                  value={formData.description}
                  onChange={handleChange}
                  rows={3}
                  placeholder="Enter item description..."
                  className={`${inputClass} resize-none`}
                />
              </div>
            </div>

            {/* SPECIFICATIONS */}
            <div className="mt-8">
              <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h3 className="text-sm font-semibold text-emerald-400">
                    Specifications
                  </h3>

                  <p className="mt-1 text-xs text-zinc-500">
                    Add optional properties for this line item.
                  </p>
                </div>

                <button
                  type="button"
                  onClick={handleAddSpecification}
                  className="inline-flex items-center gap-2 rounded-lg border border-emerald-500/30 bg-emerald-500/5 px-3 py-2 text-xs font-medium text-emerald-400 transition hover:bg-emerald-500/10"
                >
                  <Plus size={15} />
                  Add Specification
                </button>
              </div>

              {formData.specifications.length === 0 ? (
                <div className="rounded-xl border border-dashed border-zinc-800 bg-zinc-950/50 px-4 py-8 text-center">
                  <p className="text-sm text-zinc-500">
                    No specifications added yet.
                  </p>

                  <p className="mt-1 text-xs text-zinc-600">
                    Use the button above to add specifications.
                  </p>
                </div>
              ) : (
                <div className="space-y-3">
                  {formData.specifications.map((spec, index) => (
                    <div
                      key={index}
                      className="grid grid-cols-[1fr_1fr_auto] items-center gap-3 rounded-xl border border-zinc-800 bg-zinc-950/60 p-3"
                    >
                      <input
                        type="text"
                        value={spec.key}
                        onChange={(event) =>
                          handleSpecificationChange(
                            index,
                            "key",
                            event.target.value
                          )
                        }
                        placeholder="Property"
                        className={inputClass}
                      />

                      <input
                        type="text"
                        value={spec.value}
                        onChange={(event) =>
                          handleSpecificationChange(
                            index,
                            "value",
                            event.target.value
                          )
                        }
                        placeholder="Value"
                        className={inputClass}
                      />

                      <button
                        type="button"
                        onClick={() =>
                          handleRemoveSpecification(index)
                        }
                        title="Remove specification"
                        className="rounded-lg border border-zinc-800 p-3 text-zinc-500 transition hover:border-red-500/30 hover:bg-red-500/5 hover:text-red-400"
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* ERROR */}
            {error && (
              <div className="mt-6 flex items-start gap-3 rounded-lg border border-red-500/20 bg-red-500/5 p-3">
                <AlertCircle
                  size={18}
                  className="mt-0.5 shrink-0 text-red-400"
                />

                <p className="text-sm text-red-400">
                  {error}
                </p>
              </div>
            )}
          </div>

          {/* MODAL FOOTER */}
          <div className="flex flex-wrap justify-end gap-3 border-t border-zinc-800 bg-zinc-900 px-6 py-4">
            <button
              type="button"
              onClick={onClose}
              disabled={saving}
              className="rounded-lg border border-zinc-700 px-5 py-2.5 text-sm text-zinc-300 transition hover:bg-zinc-800 disabled:opacity-50"
            >
              Cancel
            </button>

            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-2 rounded-lg bg-emerald-600 px-5 py-2.5 text-sm font-medium text-white transition hover:bg-emerald-500 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {saving ? (
                <>
                  <Loader2 size={16} className="animate-spin" />
                  Creating...
                </>
              ) : (
                <>
                  <Save size={16} />
                  Create Line Item
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// ==================================================
// LINE ITEM TABLE
// ==================================================

function LineItemTable({ items, onViewDetails }) {
  return (
    <div className="overflow-hidden rounded-xl border border-zinc-800 bg-zinc-900">
      <div className="overflow-x-auto">
        <table className="w-full min-w-[420px] text-left">
          <thead>
            <tr className="border-b border-zinc-800 bg-zinc-900/80">
              <th className="px-4 py-4 text-xs font-semibold tracking-wider text-zinc-400">
                Item Name
              </th>

              <th className="px-4 py-4 text-xs font-semibold tracking-wider text-zinc-400">
                Item Code
              </th>

              <th className="px-4 py-4 text-xs font-semibold tracking-wider text-zinc-400">
                HSN Code
              </th>

              <th className="w-20 px-4 py-4 text-center text-xs font-semibold tracking-wider text-zinc-400">
                Details
              </th>
            </tr>
          </thead>

          <tbody>
            {items.length > 0 ? (
              items.map((item) => (
                <tr
                  key={item._id}
                  className="border-b border-zinc-800/80 last:border-b-0 transition hover:bg-zinc-800/40"
                >
                  <td className="px-4 py-4">
                    <p className="text-sm font-medium text-zinc-200">
                      {item.name}
                    </p>
                  </td>

                  <td className="px-4 py-4 text-sm text-zinc-400">
                    {item.itemCode || "—"}
                  </td>

                  <td className="px-4 py-4 text-sm text-zinc-400">
                    {item.hsnCode || "—"}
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

  const [selectedLineItemId, setSelectedLineItemId] = useState(null);
  const [showCreateModal, setShowCreateModal] = useState(false);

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

    return lineItems.filter(
      (item) =>
        item.name?.toLowerCase().includes(query) ||
        item.itemCode?.toLowerCase().includes(query) ||
        item.hsnCode?.toLowerCase().includes(query)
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

  const handleCloseDetailsModal = () => {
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
                Browse the available line items, view their item codes,
                HSN codes, and access their specifications.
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

            <div className="flex flex-wrap items-center gap-3">
              <span className="rounded-lg border border-zinc-800 bg-zinc-900 px-3 py-2 text-xs text-zinc-400">
                {loading
                  ? "Loading..."
                  : `${filteredLineItems.length} Items`}
              </span>

              <button
                type="button"
                onClick={() => setShowCreateModal(true)}
                className="inline-flex items-center gap-2 rounded-lg bg-emerald-600 px-4 py-2.5 text-sm font-medium text-white transition hover:bg-emerald-500"
              >
                <Plus size={17} />
                Add New Line Item
              </button>
            </div>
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
              placeholder="Search by item name, item code or HSN code..."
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
                  : "Create your first line item using the button above."}
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-2">
              <LineItemTable
                items={leftColumn}
                onViewDetails={handleViewDetails}
              />

              <LineItemTable
                items={rightColumn}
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

      {/* CREATE LINE ITEM MODAL */}
      {showCreateModal && (
        <CreateLineItemModal
          onClose={() => setShowCreateModal(false)}
          onCreated={fetchLineItems}
        />
      )}

      {/* LINE ITEM DETAILS MODAL */}
      {selectedLineItemId && (
        <LineItemDetailsModal
          lineItemId={selectedLineItemId}
          onClose={handleCloseDetailsModal}
          onSaved={fetchLineItems}
        />
      )}
    </main>
  );
}
