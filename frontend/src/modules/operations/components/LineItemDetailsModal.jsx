
import { useCallback, useEffect, useState } from "react";
import {
  X,
  Pencil,
  Save,
  Plus,
  Trash2,
  Loader2,
  AlertCircle,
  Package,
  RefreshCw,
} from "lucide-react";

import {
  fetchLineItemDetails,
  updateLineItem,
} from "../services/lineitemService.js";

const getErrorMessage = (error) =>
  error.response?.data?.message ||
  error.response?.data?.error ||
  error.message ||
  "Something went wrong.";

const formatCurrency = (amount = 0) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  }).format(Number(amount) || 0);

export default function LineItemDetailsModal({
  lineItemId,
  onClose,
  onSaved,
}) {
  const [lineItem, setLineItem] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [editMode, setEditMode] = useState(false);

  const [itemCode, setItemCode] = useState("");
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [hsnCode, setHsnCode] = useState("");
  const [uom, setUom] = useState("");
  const [quantity, setQuantity] = useState("");
  const [price, setPrice] = useState("");
  const [specifications, setSpecifications] = useState([]);

  const populateForm = (data) => {
    setItemCode(data.itemCode || "");
    setName(data.name || "");
    setDescription(data.description || "");
    setHsnCode(data.hsnCode || "");
    setUom(data.uom || "");
    setQuantity(data.quantity ?? 0);
    setPrice(data.price ?? "");

    setSpecifications(
      (data.specifications || []).map((spec) => ({
        key: spec.key || "",
        value: spec.value || "",
      }))
    );
  };

  const loadDetails = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const data = await fetchLineItemDetails(lineItemId);

      setLineItem(data);
      populateForm(data);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [lineItemId]);

  useEffect(() => {
    loadDetails();
  }, [loadDetails]);

  const handleAddSpecification = () => {
    setSpecifications((prev) => [
      ...prev,
      { key: "", value: "" },
    ]);
  };

  const handleSpecificationChange = (index, field, value) => {
    setSpecifications((prev) =>
      prev.map((spec, i) =>
        i === index ? { ...spec, [field]: value } : spec
      )
    );
  };

  const handleRemoveSpecification = (index) => {
    setSpecifications((prev) =>
      prev.filter((_, i) => i !== index)
    );
  };

  const handleCancelEdit = () => {
    populateForm(lineItem);
    setEditMode(false);
    setError("");
  };

  const handleSave = async () => {
    if (!itemCode.trim()) {
      setError("Item code is required.");
      return;
    }

    if (!name.trim()) {
      setError("Line item name is required.");
      return;
    }

    if (
      quantity === "" ||
      !Number.isFinite(Number(quantity)) ||
      Number(quantity) < 0
    ) {
      setError("Please enter a valid non-negative quantity.");
      return;
    }

    if (
      price === "" ||
      !Number.isFinite(Number(price)) ||
      Number(price) < 0
    ) {
      setError("Please enter a valid non-negative price.");
      return;
    }

    const cleanedSpecifications = specifications.map((spec) => ({
      key: spec.key.trim(),
      value: spec.value.trim(),
    }));

    if (
      cleanedSpecifications.some(
        (spec) => !spec.key || !spec.value
      )
    ) {
      setError(
        "Please fill in both the key and value for every specification."
      );
      return;
    }

    try {
      setSaving(true);
      setError("");

      const updatedData = await updateLineItem(lineItemId, {
        itemCode: itemCode.trim(),
        name: name.trim(),
        description: description.trim(),
        hsnCode: hsnCode.trim(),
        uom: uom.trim(),
        quantity: Number(quantity),
        price: Number(price),
        specifications: cleanedSpecifications,
      });

      setLineItem(updatedData);
      populateForm(updatedData);

      setEditMode(false);
      onSaved?.();
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const inputClass =
    "w-full rounded-lg border border-zinc-700 bg-zinc-900 px-3 py-2.5 text-sm text-white outline-none transition focus:border-emerald-500";

  const displayClass =
    "rounded-lg border border-zinc-800 bg-zinc-900 px-3 py-2.5 text-sm text-white min-h-[42px]";

  const renderField = (label, value, setter, options = {}) => {
    const {
      type = "text",
      min,
      step,
      displayValue,
    } = options;

    return (
      <div>
        <label className="mb-2 block text-xs font-medium text-zinc-500">
          {label}
        </label>

        {editMode ? (
          <input
            type={type}
            min={min}
            step={step}
            value={value}
            onChange={(e) => setter(e.target.value)}
            className={inputClass}
          />
        ) : (
          <div className={displayClass}>
            {displayValue ?? value ?? "—"}
          </div>
        )}
      </div>
    );
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm"
      onMouseDown={(event) => {
        if (
          event.target === event.currentTarget &&
          !saving
        ) {
          onClose();
        }
      }}
    >
      <div className="flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-zinc-800 bg-zinc-950 shadow-2xl">

        {/* Header */}
        <div className="flex items-center justify-between border-b border-zinc-800 px-6 py-5">
          <div className="flex items-center gap-3">
            <div className="grid h-10 w-10 place-items-center rounded-lg bg-emerald-600/15">
              <Package size={20} className="text-emerald-400" />
            </div>

            <div>
              <h2 className="text-lg font-semibold text-white">
                Line Item Details
              </h2>
              <p className="mt-0.5 text-xs text-zinc-500">
                View and manage item information
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            disabled={saving}
            className="rounded-lg p-2 text-zinc-400 transition hover:bg-zinc-800 hover:text-white disabled:opacity-50"
          >
            <X size={20} />
          </button>
        </div>

        {/* Content */}
        <div className="overflow-y-auto px-6 py-6">

          {loading ? (
            <div className="flex flex-col items-center justify-center py-16">
              <Loader2
                size={28}
                className="animate-spin text-emerald-400"
              />
              <p className="mt-3 text-sm text-zinc-400">
                Loading line item details...
              </p>
            </div>
          ) : error && !lineItem ? (
            <div className="py-12 text-center">
              <AlertCircle
                size={30}
                className="mx-auto text-red-400"
              />

              <p className="mt-3 text-sm text-red-400">
                {error}
              </p>

              <button
                type="button"
                onClick={loadDetails}
                className="mt-4 inline-flex items-center gap-2 rounded-lg border border-zinc-700 px-4 py-2 text-sm text-zinc-300 hover:bg-zinc-800"
              >
                <RefreshCw size={15} />
                Try Again
              </button>
            </div>
          ) : lineItem ? (
            <>
              {/* Basic Information */}
              <div className="mb-7">
                <h3 className="mb-4 text-sm font-semibold text-zinc-300">
                  Basic Information
                </h3>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">

                  {renderField(
                    "Item Code",
                    itemCode,
                    setItemCode
                  )}

                  {renderField(
                    "Item Name",
                    name,
                    setName
                  )}

                  {renderField(
                    "HSN Code",
                    hsnCode,
                    setHsnCode
                  )}

                  {renderField(
                    "Unit of Measurement (UOM)",
                    uom,
                    setUom
                  )}

                  {renderField(
                    "Quantity",
                    quantity,
                    setQuantity,
                    {
                      type: "number",
                      min: "0",
                      step: "any",
                    }
                  )}

                  {renderField(
                    "Price",
                    price,
                    setPrice,
                    {
                      type: "number",
                      min: "0",
                      step: "any",
                      displayValue: formatCurrency(lineItem.price),
                    }
                  )}

                </div>

                {/* Description */}
                <div className="mt-4">
                  <label className="mb-2 block text-xs font-medium text-zinc-500">
                    Description
                  </label>

                  {editMode ? (
                    <textarea
                      value={description}
                      onChange={(e) =>
                        setDescription(e.target.value)
                      }
                      rows={3}
                      placeholder="Enter item description"
                      className={`${inputClass} resize-none`}
                    />
                  ) : (
                    <div className={`${displayClass} min-h-[76px] whitespace-pre-wrap`}>
                      {description || "—"}
                    </div>
                  )}
                </div>
              </div>

              {/* Specifications */}
              <div>
                <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h3 className="text-sm font-semibold text-zinc-300">
                      Specifications
                    </h3>

                    <p className="mt-1 text-xs text-zinc-500">
                      {specifications.length} specification
                      {specifications.length !== 1 ? "s" : ""}
                    </p>
                  </div>

                  {editMode && (
                    <button
                      type="button"
                      onClick={handleAddSpecification}
                      className="inline-flex items-center gap-2 rounded-lg border border-emerald-500/30 px-3 py-2 text-xs font-medium text-emerald-400 transition hover:bg-emerald-500/10"
                    >
                      <Plus size={15} />
                      Add Specification
                    </button>
                  )}
                </div>

                <div className="overflow-hidden rounded-xl border border-zinc-800">
                  <table className="w-full text-left">
                    <thead>
                      <tr className="border-b border-zinc-800 bg-zinc-900">
                        <th className="w-[40%] px-4 py-3 text-xs font-semibold text-zinc-400">
                          Specification
                        </th>

                        <th className="px-4 py-3 text-xs font-semibold text-zinc-400">
                          Value
                        </th>

                        {editMode && (
                          <th className="w-12 px-2 py-3" />
                        )}
                      </tr>
                    </thead>

                    <tbody>
                      {specifications.length > 0 ? (
                        specifications.map((spec, index) => (
                          <tr
                            key={index}
                            className="border-b border-zinc-800/80 last:border-0"
                          >
                            <td className="px-4 py-3">
                              {editMode ? (
                                <input
                                  value={spec.key}
                                  onChange={(e) =>
                                    handleSpecificationChange(
                                      index,
                                      "key",
                                      e.target.value
                                    )
                                  }
                                  placeholder="e.g. Material"
                                  className="w-full rounded-md border border-zinc-700 bg-zinc-900 px-2.5 py-2 text-sm text-white outline-none focus:border-emerald-500"
                                />
                              ) : (
                                <span className="text-sm font-medium text-zinc-300">
                                  {spec.key}
                                </span>
                              )}
                            </td>

                            <td className="px-4 py-3">
                              {editMode ? (
                                <input
                                  value={spec.value}
                                  onChange={(e) =>
                                    handleSpecificationChange(
                                      index,
                                      "value",
                                      e.target.value
                                    )
                                  }
                                  placeholder="Enter value"
                                  className="w-full rounded-md border border-zinc-700 bg-zinc-900 px-2.5 py-2 text-sm text-white outline-none focus:border-emerald-500"
                                />
                              ) : (
                                <span className="text-sm text-zinc-400">
                                  {spec.value}
                                </span>
                              )}
                            </td>

                            {editMode && (
                              <td className="px-2 py-3 text-center">
                                <button
                                  type="button"
                                  onClick={() =>
                                    handleRemoveSpecification(index)
                                  }
                                  title="Remove specification"
                                  className="rounded-md p-2 text-zinc-500 transition hover:bg-red-500/10 hover:text-red-400"
                                >
                                  <Trash2 size={15} />
                                </button>
                              </td>
                            )}
                          </tr>
                        ))
                      ) : (
                        <tr>
                          <td
                            colSpan={editMode ? 3 : 2}
                            className="px-4 py-10 text-center text-sm text-zinc-500"
                          >
                            No specifications added for this item.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Error */}
              {error && (
                <div className="mt-5 flex items-start gap-2 rounded-lg border border-red-500/20 bg-red-500/5 px-4 py-3 text-sm text-red-400">
                  <AlertCircle
                    size={17}
                    className="mt-0.5 shrink-0"
                  />
                  {error}
                </div>
              )}
            </>
          ) : null}
        </div>

        {/* Footer */}
        {!loading && lineItem && (
          <div className="flex flex-wrap justify-end gap-3 border-t border-zinc-800 px-6 py-4">
            {editMode ? (
              <>
                <button
                  type="button"
                  onClick={handleCancelEdit}
                  disabled={saving}
                  className="rounded-lg border border-zinc-700 px-4 py-2.5 text-sm text-zinc-300 transition hover:bg-zinc-800 disabled:opacity-50"
                >
                  Cancel
                </button>

                <button
                  type="button"
                  onClick={handleSave}
                  disabled={saving}
                  className="inline-flex items-center gap-2 rounded-lg bg-emerald-600 px-4 py-2.5 text-sm font-medium text-white transition hover:bg-emerald-500 disabled:opacity-50"
                >
                  {saving ? (
                    <Loader2
                      size={16}
                      className="animate-spin"
                    />
                  ) : (
                    <Save size={16} />
                  )}

                  {saving ? "Saving..." : "Save Changes"}
                </button>
              </>
            ) : (
              <>
                <button
                  type="button"
                  onClick={onClose}
                  className="rounded-lg border border-zinc-700 px-4 py-2.5 text-sm text-zinc-300 transition hover:bg-zinc-800"
                >
                  Close
                </button>

                <button
                  type="button"
                  onClick={() => setEditMode(true)}
                  className="inline-flex items-center gap-2 rounded-lg bg-emerald-600 px-4 py-2.5 text-sm font-medium text-white transition hover:bg-emerald-500"
                >
                  <Pencil size={15} />
                  Edit Details
                </button>
              </>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
