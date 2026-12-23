
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  Plus,
  Trash2,
  Package,
  FileText,
  Loader2,
  AlertCircle,
  CheckCircle2,
  X,
  Upload,
  File,
} from "lucide-react";

import { fetchAllVendors } from "../../services/vendorService.js";
import {
  fetchAllLineItems,
  createLineItem,
} from "../../services/lineitemService.js";
import {
  createGeneralPurchaseBill,
} from "../../services/generalPurchaseBillService.js";

const inputClass =
  "w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2.5 text-sm text-zinc-200 outline-none transition placeholder:text-zinc-600 focus:border-emerald-500/50";

const labelClass =
  "mb-2 block text-sm font-medium text-zinc-400";

const initialNewItem = {
  itemCode: "",
  name: "",
  price: "",
};

export default function CreateGeneralPurchaseBill() {
  const navigate = useNavigate();

  const [vendors, setVendors] = useState([]);
  const [availableItems, setAvailableItems] = useState([]);

  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [billData, setBillData] = useState({
    billNo: "",
    vendor: "",
    billDate: new Date().toISOString().split("T")[0],
    remarks: "",
  });

  const [billItems, setBillItems] = useState([
    {
      lineItem: "",
      quantity: "",
    },
  ]);

  // DOCUMENTS
  const [documents, setDocuments] = useState([]);

  // NEW LINE ITEM MODAL
  const [showItemModal, setShowItemModal] = useState(false);
  const [creatingItem, setCreatingItem] = useState(false);
  const [itemError, setItemError] = useState("");
  const [newItem, setNewItem] = useState(initialNewItem);

  // ==================================================
  // FETCH INITIAL DATA
  // ==================================================

  useEffect(() => {
    const loadInitialData = async () => {
      try {
        setLoading(true);
        setError("");

        const [vendorData, itemData] = await Promise.all([
          fetchAllVendors(),
          fetchAllLineItems(),
        ]);

        setVendors(vendorData);
        setAvailableItems(itemData);
      } catch (err) {
        setError(
          err.message || "Unable to load the required data."
        );
      } finally {
        setLoading(false);
      }
    };

    loadInitialData();
  }, []);

  // ==================================================
  // BILL FORM HANDLERS
  // ==================================================

  const handleBillChange = (e) => {
    const { name, value } = e.target;

    setBillData((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  // ==================================================
  // DOCUMENT HANDLERS
  // ==================================================

  const handleDocumentChange = (e) => {
    const selectedFiles = Array.from(e.target.files || []);
    const maxSize = 20 * 1024 * 1024;

    const oversizedFiles = selectedFiles.filter(
      (file) => file.size > maxSize
    );

    if (oversizedFiles.length > 0) {
      setError(
        `These files exceed the 20 MB limit: ${oversizedFiles
          .map((file) => file.name)
          .join(", ")}`
      );

      e.target.value = "";
      return;
    }

    setError("");

    setDocuments((prev) => {
      const existing = new Set(
        prev.map(
          (file) =>
            `${file.name}-${file.size}-${file.lastModified}`
        )
      );

      const newFiles = selectedFiles.filter(
        (file) =>
          !existing.has(
            `${file.name}-${file.size}-${file.lastModified}`
          )
      );

      return [...prev, ...newFiles];
    });

    e.target.value = "";
  };

  const removeDocument = (index) => {
    setDocuments((prev) =>
      prev.filter((_, i) => i !== index)
    );
  };

  // ==================================================
  // LINE ITEM HANDLERS
  // ==================================================

  const handleBillItemChange = (index, field, value) => {
    setBillItems((prev) =>
      prev.map((item, i) =>
        i === index
          ? { ...item, [field]: value }
          : item
      )
    );
  };

  const addBillItem = () => {
    setBillItems((prev) => [
      ...prev,
      {
        lineItem: "",
        quantity: "",
      },
    ]);
  };

  const removeBillItem = (index) => {
    setBillItems((prev) =>
      prev.filter((_, i) => i !== index)
    );
  };

  const getSelectedItem = (lineItemId) => {
    return availableItems.find(
      (item) => item._id === lineItemId
    );
  };

  // ==================================================
  // CREATE NEW LINE ITEM
  // ==================================================

  const openItemModal = () => {
    setNewItem(initialNewItem);
    setItemError("");
    setShowItemModal(true);
  };

  const closeItemModal = () => {
    if (creatingItem) return;

    setShowItemModal(false);
    setItemError("");
  };

  const handleNewItemChange = (e) => {
    const { name, value } = e.target;

    setNewItem((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const handleCreateLineItem = async (e) => {
    e.preventDefault();

    try {
      setCreatingItem(true);
      setItemError("");

      const itemData = {
        itemCode: newItem.itemCode.trim(),
        name: newItem.name.trim(),
        quantity: 0,
        price: Number(newItem.price),
        specifications: [],
      };

      if (!itemData.itemCode || !itemData.name) {
        setItemError("Item code and name are required.");
        return;
      }

      if (
        newItem.price === "" ||
        Number(newItem.price) < 0 ||
        !Number.isFinite(Number(newItem.price))
      ) {
        setItemError("Enter a valid item price.");
        return;
      }

      const createdItem = await createLineItem(itemData);

      setAvailableItems((prev) => [
        createdItem,
        ...prev,
      ]);

      setBillItems((prev) => {
        const emptyIndex = prev.findIndex(
          (item) => !item.lineItem
        );

        if (emptyIndex === -1) {
          return [
            ...prev,
            {
              lineItem: createdItem._id,
              quantity: "",
            },
          ];
        }

        return prev.map((item, index) =>
          index === emptyIndex
            ? {
                ...item,
                lineItem: createdItem._id,
              }
            : item
        );
      });

      setShowItemModal(false);
      setNewItem(initialNewItem);
    } catch (err) {
      setItemError(
        err.message || "Unable to create Line Item."
      );
    } finally {
      setCreatingItem(false);
    }
  };

  // ==================================================
  // SUBMIT PURCHASE BILL
  // ==================================================

  const handleSubmit = async (e) => {
    e.preventDefault();

    try {
      setSubmitting(true);
      setError("");
      setSuccess("");

      if (!billData.billNo.trim()) {
        setError("Bill number is required.");
        return;
      }

      if (!billData.vendor) {
        setError("Please select a vendor.");
        return;
      }

      if (billItems.length === 0) {
        setError("Add at least one Line Item.");
        return;
      }

      const invalidItem = billItems.some(
        (item) =>
          !item.lineItem ||
          !item.quantity ||
          Number(item.quantity) <= 0 ||
          !Number.isFinite(Number(item.quantity))
      );

      if (invalidItem) {
        setError(
          "Select a Line Item and enter a valid quantity for every row."
        );
        return;
      }

      const selectedIds = billItems.map(
        (item) => item.lineItem
      );

      if (new Set(selectedIds).size !== selectedIds.length) {
        setError(
          "The same Line Item cannot be added more than once. Update its quantity in the existing row."
        );
        return;
      }

      const payload = {
        billNo: billData.billNo.trim(),
        vendor: billData.vendor,
        billDate: billData.billDate,
        remarks: billData.remarks.trim(),
        lineItems: billItems.map((item) => {
          const selectedItem = getSelectedItem(
            item.lineItem
          );

          if (!selectedItem) {
            throw new Error(
              "One of the selected Line Items could not be found."
            );
          }

          return {
            lineItem: selectedItem._id,
            itemCode: selectedItem.itemCode,
            name: selectedItem.name,
            quantity: Number(item.quantity),
          };
        }),
      };

      // Convert payload into FormData
      const formData = new FormData();

      formData.append("billNo", payload.billNo);
      formData.append("vendor", payload.vendor);
      formData.append("billDate", payload.billDate);
      formData.append("remarks", payload.remarks);

      formData.append(
        "lineItems",
        JSON.stringify(payload.lineItems)
      );

      // Attach multiple documents
      documents.forEach((file) => {
        formData.append("documents", file);
      });

      await createGeneralPurchaseBill(formData);

      setSuccess(
        "General Purchase Bill created successfully."
      );

      setTimeout(() => {
        navigate("/operations/purchase/general-bills");
      }, 800);
    } catch (err) {
      setError(
        err.message || "Unable to create purchase bill."
      );
    } finally {
      setSubmitting(false);
    }
  };

  // ==================================================
  // LOADING STATE
  // ==================================================

  if (loading) {
    return (
      <div className="min-h-screen bg-zinc-950 text-zinc-100 flex items-center justify-center">
        <div className="flex items-center gap-3 text-zinc-400">
          <Loader2 className="h-5 w-5 animate-spin text-emerald-400" />
          <span className="text-sm">
            Loading purchase data...
          </span>
        </div>
      </div>
    );
  }

  // ==================================================
  // MAIN UI
  // ==================================================

  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-100">
      <div className="mx-auto max-w-7xl px-5 py-8 sm:px-8 lg:px-10">

        {/* HEADER */}
        <div className="mb-8">
          <button
            type="button"
            onClick={() =>
              navigate("/operations/purchase/create-bill")
            }
            className="mb-5 inline-flex items-center gap-2 text-sm text-zinc-500 transition hover:text-emerald-400"
          >
            <ArrowLeft size={16} />
            Back to Purchase Bills
          </button>

          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <div className="mb-2 flex items-center gap-2 text-emerald-400">
                <FileText size={17} />
                <span className="text-xs font-semibold uppercase tracking-wider">
                  General Purchase
                </span>
              </div>

              <h1 className="text-2xl font-semibold tracking-tight text-zinc-100">
                Create Purchase Bill
              </h1>

              <p className="mt-1 text-sm text-zinc-500">
                Record a new general purchase bill.
              </p>
            </div>
          </div>
        </div>

        {/* ALERTS */}
        {error && (
          <div className="mb-5 flex items-start gap-3 rounded-xl border border-red-500/20 bg-red-500/5 p-4 text-sm text-red-400">
            <AlertCircle size={18} className="mt-0.5 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {success && (
          <div className="mb-5 flex items-center gap-3 rounded-xl border border-emerald-500/20 bg-emerald-500/5 p-4 text-sm text-emerald-400">
            <CheckCircle2 size={18} />
            {success}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-6">

          {/* BILL DETAILS */}
          <section className="rounded-2xl border border-zinc-800 bg-zinc-900/60 p-5 sm:p-7">
            <div className="mb-6 flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-500/10 text-emerald-400">
                <FileText size={19} />
              </div>

              <div>
                <h2 className="font-semibold text-zinc-100">
                  Bill Information
                </h2>
                <p className="text-xs text-zinc-500">
                  Basic details of the purchase bill
                </p>
              </div>
            </div>

            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">

              <div>
                <label className={labelClass}>
                  Bill Number <span className="text-red-400">*</span>
                </label>
                <input
                  type="text"
                  name="billNo"
                  value={billData.billNo}
                  onChange={handleBillChange}
                  placeholder="Enter bill number"
                  className={inputClass}
                  required
                />
              </div>

              <div>
                <label className={labelClass}>
                  Vendor <span className="text-red-400">*</span>
                </label>
                <select
                  name="vendor"
                  value={billData.vendor}
                  onChange={handleBillChange}
                  className={inputClass}
                  required
                >
                  <option value="">Select vendor</option>
                  {vendors.map((vendor) => (
                    <option
                      key={vendor._id}
                      value={vendor._id}
                    >
                      {vendor.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className={labelClass}>
                  Bill Date <span className="text-red-400">*</span>
                </label>
                <input
                  type="date"
                  name="billDate"
                  value={billData.billDate}
                  onChange={handleBillChange}
                  className={inputClass}
                  required
                />
              </div>

              <div className="sm:col-span-2 lg:col-span-3">
                <label className={labelClass}>
                  Remarks
                </label>
                <input
                  type="text"
                  name="remarks"
                  value={billData.remarks}
                  onChange={handleBillChange}
                  placeholder="Optional remarks..."
                  className={inputClass}
                />
              </div>
            </div>
          </section>

          {/* LINE ITEMS */}
          <section className="rounded-2xl border border-zinc-800 bg-zinc-900/60 p-5 sm:p-7">

            <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-500/10 text-emerald-400">
                  <Package size={19} />
                </div>

                <div>
                  <h2 className="font-semibold text-zinc-100">
                    Purchase Items
                  </h2>
                  <p className="text-xs text-zinc-500">
                    Select items and specify the required quantity
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={openItemModal}
                  className="inline-flex items-center justify-center gap-2 rounded-lg border border-zinc-700 px-3.5 py-2.5 text-sm font-medium text-zinc-300 transition hover:border-emerald-500/40 hover:text-emerald-400"
                >
                  <Plus size={16} />
                  Create Line Item
                </button>

                <button
                  type="button"
                  onClick={addBillItem}
                  className="inline-flex items-center justify-center gap-2 rounded-lg bg-emerald-500 px-3.5 py-2.5 text-sm font-semibold text-zinc-950 transition hover:bg-emerald-400"
                >
                  <Plus size={16} />
                  Add Item
                </button>
              </div>
            </div>

            {billItems.length === 0 ? (
              <div className="rounded-xl border border-dashed border-zinc-800 py-12 text-center">
                <Package className="mx-auto mb-3 text-zinc-600" size={28} />
                <p className="text-sm text-zinc-400">
                  No items added yet.
                </p>
                <button
                  type="button"
                  onClick={addBillItem}
                  className="mt-3 text-sm font-medium text-emerald-400 hover:text-emerald-300"
                >
                  Add your first item
                </button>
              </div>
            ) : (
              <div className="space-y-4">
                {billItems.map((billItem, index) => {
                  const selectedItem = getSelectedItem(
                    billItem.lineItem
                  );

                  return (
                    <div
                      key={index}
                      className="rounded-xl border border-zinc-800 bg-zinc-950/60 p-4"
                    >
                      <div className="mb-4 flex items-center justify-between">
                        <span className="text-xs font-semibold uppercase tracking-wider text-zinc-500">
                          Item {index + 1}
                        </span>

                        <button
                          type="button"
                          onClick={() => removeBillItem(index)}
                          className="rounded-lg p-2 text-zinc-500 transition hover:bg-red-500/10 hover:text-red-400"
                          title="Remove item"
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>

                      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">

                        <div className="sm:col-span-2 lg:col-span-2">
                          <label className={labelClass}>
                            Select Line Item <span className="text-red-400">*</span>
                          </label>

                          <select
                            value={billItem.lineItem}
                            onChange={(e) =>
                              handleBillItemChange(
                                index,
                                "lineItem",
                                e.target.value
                              )
                            }
                            className={inputClass}
                            required
                          >
                            <option value="">
                              Select an existing item
                            </option>

                            {availableItems.map((item) => (
                              <option
                                key={item._id}
                                value={item._id}
                              >
                                {item.name} ({item.itemCode})
                              </option>
                            ))}
                          </select>
                        </div>

                        <div>
                          <label className={labelClass}>
                            Item Code
                          </label>
                          <input
                            type="text"
                            value={selectedItem?.itemCode || ""}
                            placeholder="Auto-filled"
                            readOnly
                            className={`${inputClass} cursor-not-allowed text-zinc-500`}
                          />
                        </div>

                        <div>
                          <label className={labelClass}>
                            Item Name
                          </label>
                          <input
                            type="text"
                            value={selectedItem?.name || ""}
                            placeholder="Auto-filled"
                            readOnly
                            className={`${inputClass} cursor-not-allowed text-zinc-500`}
                          />
                        </div>

                        <div>
                          <label className={labelClass}>
                            Required Quantity <span className="text-red-400">*</span>
                          </label>
                          <input
                            type="number"
                            min="0.01"
                            step="any"
                            value={billItem.quantity}
                            onChange={(e) =>
                              handleBillItemChange(
                                index,
                                "quantity",
                                e.target.value
                              )
                            }
                            placeholder="Enter quantity"
                            className={inputClass}
                            required
                          />
                        </div>

                        {selectedItem && (
                          <div className="flex items-end pb-2 text-xs text-zinc-500">
                            Available stock:{" "}
                            <span className="ml-1 font-medium text-zinc-300">
                              {selectedItem.quantity}
                            </span>
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            <p className="mt-4 text-xs text-zinc-500">
              The required quantity is the quantity being purchased in this bill. It does not represent or modify the existing available stock.
            </p>
          </section>

          {/* DOCUMENTS */}
          <section className="rounded-2xl border border-zinc-800 bg-zinc-900/60 p-5 sm:p-7">
            <div className="mb-5 flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-500/10 text-emerald-400">
                <FileText size={19} />
              </div>

              <div>
                <h2 className="font-semibold text-zinc-100">
                  Supporting Documents
                </h2>
                <p className="text-xs text-zinc-500">
                  Attach invoices, quotations, receipts or other documents
                </p>
              </div>
            </div>

            <label className="flex cursor-pointer flex-col items-center justify-center rounded-xl border border-dashed border-zinc-700 bg-zinc-950/50 px-5 py-8 text-center transition hover:border-emerald-500/50 hover:bg-emerald-500/5">
              <Upload size={25} className="mb-3 text-emerald-400" />

              <span className="text-sm font-medium text-zinc-200">
                Click to upload documents
              </span>

              <span className="mt-1 text-xs text-zinc-500">
                Select multiple files · Maximum 20 MB per file
              </span>

              <input
                type="file"
                multiple
                onChange={handleDocumentChange}
                className="hidden"
              />
            </label>

            {documents.length > 0 && (
              <div className="mt-5 space-y-2">
                <div className="mb-3 flex items-center justify-between">
                  <span className="text-sm font-medium text-zinc-300">
                    Selected Documents
                  </span>

                  <span className="text-xs text-zinc-500">
                    {documents.length} file(s)
                  </span>
                </div>

                {documents.map((file, index) => (
                  <div
                    key={`${file.name}-${file.size}-${file.lastModified}`}
                    className="flex items-center justify-between gap-3 rounded-xl border border-zinc-800 bg-zinc-950/60 p-3"
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-zinc-800 text-emerald-400">
                        <File size={17} />
                      </div>

                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium text-zinc-200">
                          {file.name}
                        </p>

                        <p className="text-xs text-zinc-500">
                          {(file.size / (1024 * 1024)).toFixed(2)} MB
                        </p>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => removeDocument(index)}
                      className="shrink-0 rounded-lg p-2 text-zinc-500 transition hover:bg-red-500/10 hover:text-red-400"
                      title="Remove document"
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* FORM ACTIONS */}
          <div className="flex flex-col-reverse gap-3 border-t border-zinc-800 pt-5 sm:flex-row sm:justify-end">
            <button
              type="button"
              onClick={() =>
                navigate("/operations/purchase/general-bills")
              }
              className="rounded-lg border border-zinc-800 px-5 py-2.5 text-sm font-medium text-zinc-400 transition hover:bg-zinc-900 hover:text-zinc-200"
            >
              Cancel
            </button>

            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center justify-center gap-2 rounded-lg bg-emerald-500 px-6 py-2.5 text-sm font-semibold text-zinc-950 transition hover:bg-emerald-400 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {submitting ? (
                <>
                  <Loader2 size={16} className="animate-spin" />
                  Creating Bill...
                </>
              ) : (
                <>
                  <CheckCircle2 size={16} />
                  Create Purchase Bill
                </>
              )}
            </button>
          </div>
        </form>
      </div>

      {/* ==================================================
          CREATE LINE ITEM MODAL
      ================================================== */}

      {showItemModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm">
          <div className="w-full max-w-lg rounded-2xl border border-zinc-800 bg-zinc-900 shadow-2xl">

            <div className="flex items-center justify-between border-b border-zinc-800 px-6 py-5">
              <div>
                <h3 className="font-semibold text-zinc-100">
                  Create Line Item
                </h3>
                <p className="mt-1 text-xs text-zinc-500">
                  Add a new item to the existing master list
                </p>
              </div>

              <button
                type="button"
                onClick={closeItemModal}
                disabled={creatingItem}
                className="rounded-lg p-2 text-zinc-500 transition hover:bg-zinc-800 hover:text-zinc-200 disabled:opacity-50"
              >
                <X size={18} />
              </button>
            </div>

            <form
              onSubmit={handleCreateLineItem}
              className="space-y-5 p-6"
            >
              {itemError && (
                <div className="flex items-start gap-2 rounded-lg border border-red-500/20 bg-red-500/5 p-3 text-sm text-red-400">
                  <AlertCircle size={17} className="mt-0.5 shrink-0" />
                  {itemError}
                </div>
              )}

              <div>
                <label className={labelClass}>
                  Item Code <span className="text-red-400">*</span>
                </label>
                <input
                  type="text"
                  name="itemCode"
                  value={newItem.itemCode}
                  onChange={handleNewItemChange}
                  placeholder="Enter unique item code"
                  className={inputClass}
                  required
                />
              </div>

              <div>
                <label className={labelClass}>
                  Item Name <span className="text-red-400">*</span>
                </label>
                <input
                  type="text"
                  name="name"
                  value={newItem.name}
                  onChange={handleNewItemChange}
                  placeholder="Enter item name"
                  className={inputClass}
                  required
                />
              </div>

              <div>
                <label className={labelClass}>
                  Price
                </label>
                <input
                  type="number"
                  name="price"
                  min="0"
                  step="any"
                  value={newItem.price}
                  onChange={handleNewItemChange}
                  placeholder="Enter item price"
                  className={inputClass}
                  required
                />
              </div>

              <div className="rounded-lg border border-zinc-800 bg-zinc-950/60 p-3 text-xs text-zinc-500">
                The new Line Item will be created with available stock set to 0. Its required purchase quantity will be entered separately in this bill.
              </div>

              <div className="flex justify-end gap-3 border-t border-zinc-800 pt-5">
                <button
                  type="button"
                  onClick={closeItemModal}
                  disabled={creatingItem}
                  className="rounded-lg border border-zinc-800 px-4 py-2.5 text-sm text-zinc-400 transition hover:bg-zinc-800"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={creatingItem}
                  className="inline-flex items-center gap-2 rounded-lg bg-emerald-500 px-5 py-2.5 text-sm font-semibold text-zinc-950 transition hover:bg-emerald-400 disabled:opacity-60"
                >
                  {creatingItem ? (
                    <>
                      <Loader2 size={15} className="animate-spin" />
                      Creating...
                    </>
                  ) : (
                    <>
                      <Plus size={15} />
                      Create & Select
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
