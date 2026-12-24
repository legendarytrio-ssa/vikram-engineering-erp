
import React, { useEffect, useState, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import {
  Plus,
  Search,
  RefreshCw,
  Eye,
  Pencil,
  XCircle,
  Send,
  FileText,
  Loader2,
  X,
  Trash2,
  Upload,
  Package,
  Building2,
} from "lucide-react";

import {
  fetchAllGeneralPurchaseOrders,
  createGeneralPurchaseOrder,
  updateGeneralPurchaseOrder,
} from "../../services/generalPurchaseOrderService.js";

import { fetchAllVendors } from "../../services/vendorService.js";
import { fetchAllLineItems } from "../../services/lineitemService.js";

// ==================================================
// HELPERS
// ==================================================

const formatDate = (date) => {
  if (!date) return "—";

  return new Date(date).toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
};

const getTodayDate = () => {
  const today = new Date();
  const offset = today.getTimezoneOffset();

  return new Date(today.getTime() - offset * 60000)
    .toISOString()
    .split("T")[0];
};

const initialWorkDetails = {
  address: "",
  contactNumber: "",
  gstin: "",
  email: "",
  msmeNumber: "",
};

const initialShippingDetails = {
  name: "",
  address: "",
  state: "",
  stateCode: "",
  gstin: "",
  email: "",
  phoneNumber: "",
};

// ==================================================
// CREATE PURCHASE ORDER MODAL
// ==================================================

function CreatePurchaseOrderModal({ onClose, onCreated }) {
  const [vendors, setVendors] = useState([]);
  const [availableLineItems, setAvailableLineItems] = useState([]);

  const [loadingData, setLoadingData] = useState(true);
  const [creating, setCreating] = useState(false);
  const [formError, setFormError] = useState("");

  const [purchaseOrderNumber, setPurchaseOrderNumber] = useState("");
  const [date, setDate] = useState(getTodayDate());
  const [referenceNumber, setReferenceNumber] = useState("");

  const [vendorId, setVendorId] = useState("");
  const [selectedVendor, setSelectedVendor] = useState(null);

  const [workDetails, setWorkDetails] = useState(initialWorkDetails);
  const [shippingDetails, setShippingDetails] = useState(
    initialShippingDetails
  );

  const [lineItems, setLineItems] = useState([]);

  const [cgstPercentage, setCgstPercentage] = useState(9);
  const [sgstPercentage, setSgstPercentage] = useState(9);

  const [termsAndConditions, setTermsAndConditions] = useState("");
  const [documents, setDocuments] = useState([]);

  // ==================================================
  // LOAD VENDORS AND LINE ITEMS
  // ==================================================

  useEffect(() => {
    const loadInitialData = async () => {
      try {
        setLoadingData(true);
        setFormError("");

        const [vendorData, lineItemData] = await Promise.all([
          fetchAllVendors(),
          fetchAllLineItems(),
        ]);

        setVendors(vendorData || []);
        setAvailableLineItems(lineItemData || []);
      } catch (error) {
        console.error("Load PO Form Data Error:", error);
        setFormError(
          error.message || "Unable to load vendors and line items."
        );
      } finally {
        setLoadingData(false);
      }
    };

    loadInitialData();
  }, []);

  // ==================================================
  // INPUT HANDLERS
  // ==================================================

  const handleWorkDetailsChange = (field, value) => {
    setWorkDetails((prev) => ({
      ...prev,
      [field]: value,
    }));
  };

  const handleShippingDetailsChange = (field, value) => {
    setShippingDetails((prev) => ({
      ...prev,
      [field]: value,
    }));
  };

  // ==================================================
  // VENDOR SELECTION
  // ==================================================

  const handleVendorChange = (id) => {
    setVendorId(id);

    const vendor = vendors.find((item) => item._id === id);

    setSelectedVendor(vendor || null);
  };

  // ==================================================
  // ADD LINE ITEM
  // ==================================================

  const handleAddLineItem = () => {
    setLineItems((prev) => [
      ...prev,
      {
        lineItem: "",
        itemCode: "",
        name: "",
        hsnCode: "",
        uom: "",
        quantity: 1,
        rate: 0,
      },
    ]);
  };

  // ==================================================
  // SELECT MASTER LINE ITEM
  // ==================================================

  const handleSelectLineItem = (index, lineItemId) => {
    const masterItem = availableLineItems.find(
      (item) => item._id === lineItemId
    );

    setLineItems((prev) =>
      prev.map((item, i) => {
        if (i !== index) return item;

        return {
          lineItem: lineItemId,
          itemCode: masterItem?.itemCode || "",
          name: masterItem?.name || "",
          hsnCode: masterItem?.hsnCode || "",
          uom: masterItem?.uom || "",
          quantity: 1,
          rate: Number(masterItem?.price || 0),
        };
      })
    );
  };

  // ==================================================
  // UPDATE LINE ITEM FIELD
  // ==================================================

  const handleLineItemChange = (index, field, value) => {
    setLineItems((prev) =>
      prev.map((item, i) =>
        i === index
          ? {
              ...item,
              [field]: value,
            }
          : item
      )
    );
  };

  // ==================================================
  // REMOVE LINE ITEM
  // ==================================================

  const handleRemoveLineItem = (index) => {
    setLineItems((prev) => prev.filter((_, i) => i !== index));
  };

  // ==================================================
  // DOCUMENT HANDLING
  // ==================================================

  const handleDocumentChange = (event) => {
    const selectedFiles = Array.from(event.target.files || []);
    const combinedFiles = [...documents, ...selectedFiles];

    if (combinedFiles.length > 10) {
      setFormError("You can upload a maximum of 10 documents.");
      event.target.value = "";
      return;
    }

    const oversizedFile = selectedFiles.find(
      (file) => file.size > 20 * 1024 * 1024
    );

    if (oversizedFile) {
      setFormError(
        `${oversizedFile.name} exceeds the 20 MB file limit.`
      );
      event.target.value = "";
      return;
    }

    setFormError("");
    setDocuments(combinedFiles);
    event.target.value = "";
  };

  const removeDocument = (index) => {
    setDocuments((prev) => prev.filter((_, i) => i !== index));
  };

  // ==================================================
  // AMOUNT CALCULATIONS
  // ==================================================

  const subTotal = lineItems.reduce((total, item) => {
    const quantity = Number(item.quantity) || 0;
    const rate = Number(item.rate) || 0;

    return total + quantity * rate;
  }, 0);

  const cgstAmount = (subTotal * Number(cgstPercentage || 0)) / 100;
  const sgstAmount = (subTotal * Number(sgstPercentage || 0)) / 100;
  const totalAmount = subTotal + cgstAmount + sgstAmount;

  const formatCurrency = (amount) =>
    Number(amount || 0).toLocaleString("en-IN", {
      style: "currency",
      currency: "INR",
      maximumFractionDigits: 2,
    });

  // ==================================================
  // FORM SUBMISSION
  // ==================================================

  const handleSubmit = async (event) => {
    event.preventDefault();

    try {
      setFormError("");

      if (!purchaseOrderNumber.trim()) {
        setFormError("Purchase Order Number is required.");
        return;
      }

      if (!date) {
        setFormError("Purchase Order date is required.");
        return;
      }

      if (!vendorId) {
        setFormError("Please select a vendor.");
        return;
      }

      if (lineItems.length === 0) {
        setFormError("Please add at least one line item.");
        return;
      }

      const invalidItem = lineItems.find(
        (item) =>
          !item.lineItem ||
          !Number.isFinite(Number(item.quantity)) ||
          Number(item.quantity) <= 0 ||
          !Number.isFinite(Number(item.rate)) ||
          Number(item.rate) < 0
      );

      if (invalidItem) {
        setFormError(
          "Please select valid line items and enter valid quantities and rates."
        );
        return;
      }

      if (
        !Number.isFinite(Number(cgstPercentage)) ||
        Number(cgstPercentage) < 0 ||
        !Number.isFinite(Number(sgstPercentage)) ||
        Number(sgstPercentage) < 0
      ) {
        setFormError("Please enter valid GST percentages.");
        return;
      }

      const formData = new FormData();

      formData.append("purchaseOrderNumber", purchaseOrderNumber.trim());
      formData.append("date", date);
      formData.append("referenceNumber", referenceNumber.trim());
      formData.append("vendor", vendorId);

      formData.append("workDetails", JSON.stringify(workDetails));
      formData.append("shippingDetails", JSON.stringify(shippingDetails));

      formData.append(
        "lineItems",
        JSON.stringify(
          lineItems.map((item) => ({
            lineItem: item.lineItem,
            quantity: Number(item.quantity),
            rate: Number(item.rate),
          }))
        )
      );

      formData.append("cgstPercentage", String(Number(cgstPercentage)));
      formData.append("sgstPercentage", String(Number(sgstPercentage)));
      formData.append("termsAndConditions", termsAndConditions);

      documents.forEach((file) => {
        formData.append("documents", file);
      });

      setCreating(true);

      await createGeneralPurchaseOrder(formData);
      await onCreated();
      onClose();
    } catch (error) {
      console.error("Create Purchase Order Error:", error);

      setFormError(
        error.message || "Unable to create Purchase Order."
      );
    } finally {
      setCreating(false);
    }
  };

  // ==================================================
  // REUSABLE INPUT
  // ==================================================

  const inputClass =
    "w-full rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2.5 text-sm text-zinc-100 outline-none placeholder:text-zinc-600 focus:border-emerald-500";

  const labelClass = "mb-1.5 block text-xs font-medium text-zinc-400";
  const sectionClass =
    "rounded-xl border border-zinc-800 bg-zinc-900/60 p-4 md:p-5";

  const renderInput = (
    label,
    value,
    onChange,
    placeholder = "",
    type = "text"
  ) => (
    <div>
      <label className={labelClass}>{label}</label>
      <input
        type={type}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className={inputClass}
      />
    </div>
  );

  // ==================================================
  // MODAL UI
  // ==================================================

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-3 backdrop-blur-sm md:p-6">
      <div className="flex max-h-[94vh] w-full max-w-6xl flex-col overflow-hidden rounded-2xl border border-zinc-800 bg-zinc-950 shadow-2xl">

        {/* HEADER */}
        <div className="flex items-center justify-between border-b border-zinc-800 px-5 py-4 md:px-7">
          <div className="flex items-center gap-3">
            <div className="rounded-xl border border-emerald-500/20 bg-emerald-500/10 p-2.5">
              <FileText className="text-emerald-400" size={21} />
            </div>

            <div>
              <h2 className="text-lg font-semibold text-zinc-100">
                Create General Purchase Order
              </h2>
              <p className="mt-1 text-xs text-zinc-500">
                Enter purchase order and procurement details.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            disabled={creating}
            className="rounded-lg p-2 text-zinc-400 transition hover:bg-zinc-800 hover:text-white disabled:opacity-50"
          >
            <X size={21} />
          </button>
        </div>

        {/* BODY */}
        <form onSubmit={handleSubmit} className="flex min-h-0 flex-1 flex-col">
          <div className="flex-1 space-y-6 overflow-y-auto p-5 md:p-7">

            {formError && (
              <div className="rounded-lg border border-red-500/30 bg-red-500/10 p-3 text-sm text-red-400">
                {formError}
              </div>
            )}

            {loadingData ? (
              <div className="flex items-center justify-center gap-3 py-20 text-sm text-zinc-400">
                <Loader2 size={20} className="animate-spin" />
                Loading vendors and line items...
              </div>
            ) : (
              <>
                {/* BASIC DETAILS */}
                <section className={sectionClass}>
                  <div className="mb-5 flex items-center gap-2">
                    <FileText size={18} className="text-emerald-400" />
                    <h3 className="font-semibold text-zinc-100">
                      Purchase Order Details
                    </h3>
                  </div>

                  <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                    {renderInput(
                      "Purchase Order Number *",
                      purchaseOrderNumber,
                      setPurchaseOrderNumber,
                      "Enter PO number"
                    )}

                    {renderInput("Date *", date, setDate, "", "date")}

                    {renderInput(
                      "Reference Number",
                      referenceNumber,
                      setReferenceNumber,
                      "Enter reference number"
                    )}
                  </div>

                  <div className="mt-4">
                    <span className="inline-flex rounded-md border border-emerald-500/20 bg-emerald-500/10 px-3 py-1.5 text-xs text-emerald-400">
                      Initial Status: Placed
                    </span>
                  </div>
                </section>

                {/* WORK DETAILS */}
                <section className={sectionClass}>
                  <div className="mb-5 flex items-center gap-2">
                    <Building2 size={18} className="text-emerald-400" />
                    <h3 className="font-semibold text-zinc-100">
                      Work Details
                    </h3>
                  </div>

                  <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                    {renderInput(
                      "Address",
                      workDetails.address,
                      (v) => handleWorkDetailsChange("address", v),
                      "Enter work address"
                    )}

                    {renderInput(
                      "Contact Number",
                      workDetails.contactNumber,
                      (v) => handleWorkDetailsChange("contactNumber", v),
                      "Enter contact number"
                    )}

                    {renderInput(
                      "GSTIN Number",
                      workDetails.gstin,
                      (v) => handleWorkDetailsChange("gstin", v.toUpperCase()),
                      "Enter GSTIN"
                    )}

                    {renderInput(
                      "Email",
                      workDetails.email,
                      (v) => handleWorkDetailsChange("email", v),
                      "Enter email",
                      "email"
                    )}

                    {renderInput(
                      "MSME Number",
                      workDetails.msmeNumber,
                      (v) => handleWorkDetailsChange("msmeNumber", v),
                      "Enter MSME number"
                    )}
                  </div>
                </section>

                {/* VENDOR DETAILS */}
                <section className={sectionClass}>
                  <div className="mb-5 flex items-center gap-2">
                    <Building2 size={18} className="text-emerald-400" />
                    <h3 className="font-semibold text-zinc-100">
                      Vendor Details
                    </h3>
                  </div>

                  <div>
                    <label className={labelClass}>Select Vendor *</label>

                    <select
                      value={vendorId}
                      onChange={(e) => handleVendorChange(e.target.value)}
                      className={inputClass}
                    >
                      <option value="">Select a vendor</option>

                      {vendors.map((vendor) => (
                        <option key={vendor._id} value={vendor._id}>
                          {vendor.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  {selectedVendor && (
                    <div className="mt-4 grid grid-cols-1 gap-3 rounded-lg border border-zinc-800 bg-zinc-950 p-4 md:grid-cols-2">
                      <div>
                        <p className="text-xs text-zinc-500">Vendor Name</p>
                        <p className="mt-1 text-sm text-zinc-200">
                          {selectedVendor.name || "—"}
                        </p>
                      </div>

                      <div>
                        <p className="text-xs text-zinc-500">GSTIN</p>
                        <p className="mt-1 text-sm text-zinc-200">
                          {selectedVendor.gstin || "—"}
                        </p>
                      </div>

                      <div>
                        <p className="text-xs text-zinc-500">Address</p>
                        <p className="mt-1 text-sm text-zinc-200">
                          {selectedVendor.address || "—"}
                        </p>
                      </div>

                      <div>
                        <p className="text-xs text-zinc-500">Email</p>
                        <p className="mt-1 text-sm text-zinc-200">
                          {selectedVendor.email || "—"}
                        </p>
                      </div>

                      <div>
                        <p className="text-xs text-zinc-500">Phone Number</p>
                        <p className="mt-1 text-sm text-zinc-200">
                          {selectedVendor.phoneNumber || "—"}
                        </p>
                      </div>

                      <p className="col-span-full border-t border-zinc-800 pt-3 text-xs text-emerald-400">
                        Vendor information will be saved automatically with this Purchase Order.
                      </p>
                    </div>
                  )}
                </section>

                {/* SHIPPING DETAILS */}
                <section className={sectionClass}>
                  <div className="mb-5 flex items-center gap-2">
                    <Building2 size={18} className="text-emerald-400" />
                    <h3 className="font-semibold text-zinc-100">
                      Shipping Details
                    </h3>
                  </div>

                  <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                    {renderInput(
                      "Shipping Name",
                      shippingDetails.name,
                      (v) => handleShippingDetailsChange("name", v),
                      "Enter shipping name"
                    )}

                    {renderInput(
                      "Address",
                      shippingDetails.address,
                      (v) => handleShippingDetailsChange("address", v),
                      "Enter shipping address"
                    )}

                    {renderInput(
                      "State",
                      shippingDetails.state,
                      (v) => handleShippingDetailsChange("state", v),
                      "Enter state"
                    )}

                    {renderInput(
                      "State Code",
                      shippingDetails.stateCode,
                      (v) => handleShippingDetailsChange("stateCode", v),
                      "Enter state code"
                    )}

                    {renderInput(
                      "GSTIN Number",
                      shippingDetails.gstin,
                      (v) => handleShippingDetailsChange("gstin", v.toUpperCase()),
                      "Enter GSTIN"
                    )}

                    {renderInput(
                      "Email",
                      shippingDetails.email,
                      (v) => handleShippingDetailsChange("email", v),
                      "Enter email",
                      "email"
                    )}

                    {renderInput(
                      "Phone Number",
                      shippingDetails.phoneNumber,
                      (v) => handleShippingDetailsChange("phoneNumber", v),
                      "Enter phone number"
                    )}
                  </div>
                </section>

                {/* LINE ITEMS */}
                <section className={sectionClass}>
                  <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-2">
                      <Package size={18} className="text-emerald-400" />
                      <h3 className="font-semibold text-zinc-100">
                        Line Item Details
                      </h3>
                    </div>

                    <button
                      type="button"
                      onClick={handleAddLineItem}
                      className="flex items-center gap-2 rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 text-xs font-medium text-emerald-400 transition hover:bg-emerald-500/20"
                    >
                      <Plus size={15} />
                      Add Line Item
                    </button>
                  </div>

                  {lineItems.length === 0 ? (
                    <div className="rounded-lg border border-dashed border-zinc-700 py-10 text-center">
                      <Package size={28} className="mx-auto mb-2 text-zinc-600" />
                      <p className="text-sm text-zinc-400">
                        No line items added yet.
                      </p>
                      <p className="mt-1 text-xs text-zinc-600">
                        Click Add Line Item to select items from your directory.
                      </p>
                    </div>
                  ) : (
                    <div className="space-y-4">
                      {lineItems.map((item, index) => (
                        <div
                          key={index}
                          className="rounded-xl border border-zinc-800 bg-zinc-950 p-4"
                        >
                          <div className="mb-4 flex items-center justify-between">
                            <p className="text-sm font-medium text-zinc-300">
                              Item {index + 1}
                            </p>

                            <button
                              type="button"
                              onClick={() => handleRemoveLineItem(index)}
                              className="rounded-lg p-2 text-red-400 transition hover:bg-red-500/10"
                              title="Remove item"
                            >
                              <Trash2 size={16} />
                            </button>
                          </div>

                          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                            <div className="md:col-span-2">
                              <label className={labelClass}>
                                Select Line Item *
                              </label>

                              <select
                                value={item.lineItem}
                                onChange={(e) =>
                                  handleSelectLineItem(index, e.target.value)
                                }
                                className={inputClass}
                              >
                                <option value="">
                                  Select an item from directory
                                </option>

                                {availableLineItems.map((masterItem) => (
                                  <option
                                    key={masterItem._id}
                                    value={masterItem._id}
                                  >
                                    {masterItem.itemCode} - {masterItem.name}
                                  </option>
                                ))}
                              </select>
                            </div>

                            {renderInput(
                              "Item Code",
                              item.itemCode,
                              (v) => handleLineItemChange(index, "itemCode", v),
                              "Item code"
                            )}

                            {renderInput(
                              "Item Name",
                              item.name,
                              (v) => handleLineItemChange(index, "name", v),
                              "Item name"
                            )}

                            {renderInput(
                              "HSN Code",
                              item.hsnCode,
                              (v) => handleLineItemChange(index, "hsnCode", v),
                              "HSN code"
                            )}

                            {renderInput(
                              "UOM",
                              item.uom,
                              (v) => handleLineItemChange(index, "uom", v),
                              "Unit of measurement"
                            )}

                            {renderInput(
                              "Quantity *",
                              item.quantity,
                              (v) => handleLineItemChange(index, "quantity", v),
                              "Enter quantity",
                              "number"
                            )}

                            {renderInput(
                              "Rate *",
                              item.rate,
                              (v) => handleLineItemChange(index, "rate", v),
                              "Enter rate",
                              "number"
                            )}
                          </div>

                          <div className="mt-4 flex items-center justify-between border-t border-zinc-800 pt-3">
                            <span className="text-xs text-zinc-500">
                              Amount (Quantity × Rate)
                            </span>

                            <span className="text-sm font-semibold text-emerald-400">
                              {formatCurrency(
                                (Number(item.quantity) || 0) *
                                  (Number(item.rate) || 0)
                              )}
                            </span>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </section>

                {/* GST AND TOTAL */}
                <section className={sectionClass}>
                  <h3 className="mb-5 font-semibold text-zinc-100">
                    Amount Summary
                  </h3>

                  <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                    {renderInput(
                      "CGST (%)",
                      cgstPercentage,
                      setCgstPercentage,
                      "9",
                      "number"
                    )}

                    {renderInput(
                      "SGST (%)",
                      sgstPercentage,
                      setSgstPercentage,
                      "9",
                      "number"
                    )}
                  </div>

                  <div className="mt-5 space-y-3 rounded-lg border border-zinc-800 bg-zinc-950 p-4">
                    <div className="flex justify-between text-sm">
                      <span className="text-zinc-400">Subtotal</span>
                      <span className="text-zinc-200">
                        {formatCurrency(subTotal)}
                      </span>
                    </div>

                    <div className="flex justify-between text-sm">
                      <span className="text-zinc-400">
                        CGST ({Number(cgstPercentage) || 0}%)
                      </span>
                      <span className="text-zinc-200">
                        {formatCurrency(cgstAmount)}
                      </span>
                    </div>

                    <div className="flex justify-between text-sm">
                      <span className="text-zinc-400">
                        SGST ({Number(sgstPercentage) || 0}%)
                      </span>
                      <span className="text-zinc-200">
                        {formatCurrency(sgstAmount)}
                      </span>
                    </div>

                    <div className="flex justify-between border-t border-zinc-800 pt-3">
                      <span className="font-semibold text-zinc-100">
                        Total Amount
                      </span>
                      <span className="text-lg font-bold text-emerald-400">
                        {formatCurrency(totalAmount)}
                      </span>
                    </div>
                  </div>
                </section>

                {/* TERMS AND CONDITIONS */}
                <section className={sectionClass}>
                  <h3 className="mb-4 font-semibold text-zinc-100">
                    Terms and Conditions
                  </h3>

                  <textarea
                    value={termsAndConditions}
                    onChange={(e) => setTermsAndConditions(e.target.value)}
                    rows={4}
                    placeholder="Enter terms and conditions (optional)..."
                    className={`${inputClass} resize-y`}
                  />
                </section>

                {/* DOCUMENT UPLOAD */}
                <section className={sectionClass}>
                  <div className="mb-4 flex items-center gap-2">
                    <Upload size={18} className="text-emerald-400" />
                    <h3 className="font-semibold text-zinc-100">
                      Purchase Order Documents
                    </h3>
                  </div>

                  <label className="flex cursor-pointer flex-col items-center justify-center rounded-xl border border-dashed border-zinc-700 bg-zinc-950 px-5 py-8 text-center transition hover:border-emerald-500/50 hover:bg-emerald-500/[0.03]">
                    <Upload size={25} className="mb-3 text-zinc-500" />

                    <span className="text-sm font-medium text-zinc-300">
                      Click to upload documents
                    </span>

                    <span className="mt-1 text-xs text-zinc-500">
                      Maximum 10 files, 20 MB per file
                    </span>

                    <input
                      type="file"
                      multiple
                      className="hidden"
                      onChange={handleDocumentChange}
                    />
                  </label>

                  {documents.length > 0 && (
                    <div className="mt-4 space-y-2">
                      {documents.map((file, index) => (
                        <div
                          key={`${file.name}-${index}`}
                          className="flex items-center justify-between gap-3 rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2.5"
                        >
                          <div className="min-w-0">
                            <p className="truncate text-sm text-zinc-300">
                              {file.name}
                            </p>
                            <p className="text-xs text-zinc-600">
                              {(file.size / (1024 * 1024)).toFixed(2)} MB
                            </p>
                          </div>

                          <button
                            type="button"
                            onClick={() => removeDocument(index)}
                            className="shrink-0 rounded-lg p-2 text-red-400 hover:bg-red-500/10"
                          >
                            <Trash2 size={16} />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </section>
              </>
            )}
          </div>

          {/* FOOTER */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-zinc-800 bg-zinc-950 px-5 py-4 md:px-7">
            <p className="text-xs text-zinc-500">
              Status will automatically be set to Placed.
            </p>

            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={onClose}
                disabled={creating}
                className="rounded-lg border border-zinc-700 px-5 py-2.5 text-sm text-zinc-300 transition hover:bg-zinc-800 disabled:opacity-50"
              >
                Cancel
              </button>

              <button
                type="submit"
                disabled={creating || loadingData}
                className="flex items-center gap-2 rounded-lg bg-emerald-500 px-5 py-2.5 text-sm font-semibold text-zinc-950 transition hover:bg-emerald-400 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {creating ? (
                  <>
                    <Loader2 size={16} className="animate-spin" />
                    Creating...
                  </>
                ) : (
                  <>
                    <Plus size={17} />
                    Create Purchase Order
                  </>
                )}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}

// ==================================================
// GENERAL PURCHASE ORDER DIRECTORY
// ==================================================

const GeneralPurchaseOrderDirectory = () => {
  const navigate = useNavigate();

  const [purchaseOrders, setPurchaseOrders] = useState([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [activeList, setActiveList] = useState("placed");

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [cancellingId, setCancellingId] = useState(null);

  const [error, setError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");

  const [showCreateModal, setShowCreateModal] = useState(false);

  // ==================================================
  // FETCH PURCHASE ORDERS
  // ==================================================

  const loadPurchaseOrders = useCallback(async (showRefresh = false) => {
    try {
      if (showRefresh) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }

      setError("");

      const data = await fetchAllGeneralPurchaseOrders();

      setPurchaseOrders(data || []);
    } catch (err) {
      console.error("Fetch Purchase Orders Error:", err);

      setError(
        err.message || "Unable to fetch General Purchase Orders."
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadPurchaseOrders();
  }, [loadPurchaseOrders]);

  // ==================================================
  // SEPARATE PLACED AND CANCELLED ORDERS
  // ==================================================

  const placedPurchaseOrders = purchaseOrders.filter(
    (po) => (po.status || "Placed") === "Placed"
  );

  const cancelledPurchaseOrders = purchaseOrders.filter(
    (po) => po.status === "Cancel"
  );

  const activePurchaseOrders =
    activeList === "placed"
      ? placedPurchaseOrders
      : cancelledPurchaseOrders;

  // ==================================================
  // SEARCH FILTER
  // ==================================================

  const filteredPurchaseOrders = activePurchaseOrders.filter((po) => {
    const search = searchTerm.trim().toLowerCase();

    return (
      po.purchaseOrderNumber?.toLowerCase().includes(search) ||
      po.referenceNumber?.toLowerCase().includes(search)
    );
  });

  // ==================================================
  // VIEW PURCHASE ORDER
  // ==================================================

  const handleView = (po) => {
    const id = po?._id;

    if (typeof id !== "string" || !/^[a-fA-F0-9]{24}$/.test(id)) {
      console.error("Invalid PO ID:", id);
      return;
    }

    navigate(`/operations/purchase/general-purchase-orders/${id}`);
  };

  // ==================================================
  // EDIT PURCHASE ORDER
  // ==================================================

  const handleEdit = (poId) => {
    navigate(
      `/operations/purchase/general-purchase-orders/${poId}/edit`
    );
  };

  // ==================================================
  // CANCEL PURCHASE ORDER
  // ==================================================

  const handleCancel = async (po) => {
    if (po.status === "Cancel") return;

    const confirmed = window.confirm(
      `Are you sure you want to cancel Purchase Order ${po.purchaseOrderNumber}?`
    );

    if (!confirmed) return;

    try {
      setCancellingId(po._id);
      setError("");
      setSuccessMessage("");

      const formData = new FormData();
      formData.append("status", "Cancel");

      await updateGeneralPurchaseOrder(po._id, formData);

      setSuccessMessage(
        `Purchase Order ${po.purchaseOrderNumber} cancelled successfully.`
      );

      await loadPurchaseOrders();
    } catch (err) {
      console.error("Cancel Purchase Order Error:", err);

      setError(
        err.message || "Unable to cancel Purchase Order."
      );
    } finally {
      setCancellingId(null);
    }
  };

  // ==================================================
  // SEND TO FINANCE
  // ==================================================

  const handleSendToFinance = (po) => {
    // Logic will be implemented later.
  };

  // ==================================================
  // RENDER
  // ==================================================

  return (
    <div className="min-h-screen bg-zinc-950 p-5 text-zinc-100 md:p-8">

      {/* HEADER */}
      <div className="mb-7 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <div className="rounded-xl border border-emerald-500/20 bg-emerald-500/10 p-2.5">
            <FileText className="h-6 w-6 text-emerald-400" />
          </div>

          <div>
            <h1 className="text-xl font-semibold md:text-2xl">
              General Purchase Orders
            </h1>

            <p className="mt-1 text-sm text-zinc-500">
              Manage and track all general purchase orders.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={() => loadPurchaseOrders(true)}
            disabled={refreshing || loading}
            className="flex items-center gap-2 rounded-lg border border-zinc-700 bg-zinc-900 px-4 py-2.5 text-sm transition hover:bg-zinc-800 disabled:opacity-50"
          >
            <RefreshCw
              size={16}
              className={refreshing ? "animate-spin" : ""}
            />
            Refresh
          </button>

          <button
            onClick={() => setShowCreateModal(true)}
            className="flex items-center gap-2 rounded-lg bg-emerald-500 px-4 py-2.5 text-sm font-medium text-zinc-950 transition hover:bg-emerald-400"
          >
            <Plus size={18} />
            Create New
          </button>
        </div>
      </div>

      {/* MESSAGES */}
      {error && (
        <div className="mb-5 rounded-lg border border-red-500/30 bg-red-500/10 p-3 text-sm text-red-400">
          {error}
        </div>
      )}

      {successMessage && (
        <div className="mb-5 rounded-lg border border-emerald-500/30 bg-emerald-500/10 p-3 text-sm text-emerald-400">
          {successMessage}
        </div>
      )}

      {/* LIST SELECTOR */}
      <div className="mb-5 flex flex-wrap items-center gap-2 border-b border-zinc-800">
        <button
          onClick={() => {
            setActiveList("placed");
            setSearchTerm("");
          }}
          className={`relative flex items-center gap-2 px-4 py-3 text-sm font-medium transition ${
            activeList === "placed"
              ? "text-emerald-400"
              : "text-zinc-500 hover:text-zinc-200"
          }`}
        >
          Placed POs
          <span
            className={`rounded-md px-2 py-0.5 text-xs ${
              activeList === "placed"
                ? "bg-emerald-500/10 text-emerald-400"
                : "bg-zinc-800 text-zinc-400"
            }`}
          >
            {placedPurchaseOrders.length}
          </span>

          {activeList === "placed" && (
            <span className="absolute bottom-0 left-0 h-0.5 w-full rounded-full bg-emerald-400" />
          )}
        </button>

        <button
          onClick={() => {
            setActiveList("cancelled");
            setSearchTerm("");
          }}
          className={`relative flex items-center gap-2 px-4 py-3 text-sm font-medium transition ${
            activeList === "cancelled"
              ? "text-red-400"
              : "text-zinc-500 hover:text-zinc-200"
          }`}
        >
          Cancelled POs
          <span
            className={`rounded-md px-2 py-0.5 text-xs ${
              activeList === "cancelled"
                ? "bg-red-500/10 text-red-400"
                : "bg-zinc-800 text-zinc-400"
            }`}
          >
            {cancelledPurchaseOrders.length}
          </span>

          {activeList === "cancelled" && (
            <span className="absolute bottom-0 left-0 h-0.5 w-full rounded-full bg-red-400" />
          )}
        </button>
      </div>

      {/* SEARCH AND COUNT */}
      <div className="mb-5 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="text-sm text-zinc-400">
          {activeList === "placed" ? "Placed" : "Cancelled"} Purchase Orders:
          <span className="ml-2 font-semibold text-zinc-100">
            {activePurchaseOrders.length}
          </span>
        </div>

        <div className="relative w-full sm:w-80">
          <Search
            size={17}
            className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-500"
          />

          <input
            type="text"
            placeholder="Search PO number or reference..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full rounded-lg border border-zinc-800 bg-zinc-900 py-2.5 pl-10 pr-4 text-sm text-zinc-100 outline-none placeholder:text-zinc-500 focus:border-emerald-500"
          />
        </div>
      </div>

      {/* TABLE */}
      <div className="overflow-hidden rounded-xl border border-zinc-800 bg-zinc-900/60">
        {loading ? (
          <div className="flex items-center justify-center gap-3 py-20 text-zinc-400">
            <Loader2 className="animate-spin" size={20} />
            Loading Purchase Orders...
          </div>
        ) : filteredPurchaseOrders.length === 0 ? (
          <div className="py-20 text-center">
            <FileText
              size={38}
              className="mx-auto mb-3 text-zinc-600"
            />

            <p className="font-medium text-zinc-300">
              No {activeList === "placed" ? "Placed" : "Cancelled"} Purchase Orders Found
            </p>

            <p className="mt-1 text-sm text-zinc-500">
              {searchTerm
                ? "Try a different search term."
                : activeList === "placed"
                  ? "There are no placed purchase orders yet."
                  : "There are no cancelled purchase orders yet."}
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[1050px] text-sm">
              <thead>
                <tr className="border-b border-zinc-800 bg-zinc-800/70 text-zinc-400">
                  <th className="w-20 px-5 py-4 text-left font-medium">
                    Sl. No.
                  </th>

                  <th className="px-5 py-4 text-left font-medium">
                    Purchase Order Number
                  </th>

                  <th className="px-5 py-4 text-left font-medium">
                    Reference Number
                  </th>

                  <th className="px-5 py-4 text-left font-medium">
                    Take Action
                  </th>

                  <th className="px-5 py-4 text-left font-medium">
                    Date
                  </th>

                  <th className="px-5 py-4 text-center font-medium">
                    Send to Finance
                  </th>
                </tr>
              </thead>

              <tbody>
                {filteredPurchaseOrders.map((po, index) => {
                  const isCancelling = cancellingId === po._id;

                  return (
                    <tr
                      key={po._id}
                      className="border-b border-zinc-800/80 transition hover:bg-zinc-800/40"
                    >
                      <td className="px-5 py-4 text-zinc-400">
                        {index + 1}
                      </td>

                      <td className="px-5 py-4">
                        <div className="font-medium text-zinc-100">
                          {po.purchaseOrderNumber || "—"}
                        </div>

                        <div className="mt-1">
                          <span
                            className={`rounded-md border px-2 py-1 text-xs ${
                              activeList === "cancelled"
                                ? "border-red-500/20 bg-red-500/10 text-red-400"
                                : "border-emerald-500/20 bg-emerald-500/10 text-emerald-400"
                            }`}
                          >
                            {po.status || "Placed"}
                          </span>
                        </div>
                      </td>

                      <td className="px-5 py-4 text-zinc-400">
                        {po.referenceNumber || "—"}
                      </td>

                      <td className="px-5 py-4">
                        <div className="flex items-center gap-2">
                          {/* VIEW - AVAILABLE IN BOTH LISTS */}
                          <button
                            onClick={() => handleView(po)}
                            title="View Purchase Order"
                            className="rounded-lg border border-zinc-700 bg-zinc-800 p-2 text-zinc-300 transition hover:bg-zinc-700 hover:text-white"
                          >
                            <Eye size={16} />
                          </button>

                          {/* EDIT AND CANCEL - PLACED LIST ONLY */}
                          {activeList === "placed" && (
                            <>
                              <button
                                onClick={() => handleEdit(po._id)}
                                title="Edit Purchase Order"
                                className="rounded-lg border border-zinc-700 bg-zinc-800 p-2 text-zinc-300 transition hover:bg-zinc-700 hover:text-emerald-400"
                              >
                                <Pencil size={16} />
                              </button>

                              <button
                                onClick={() => handleCancel(po)}
                                disabled={isCancelling}
                                title="Cancel Purchase Order"
                                className="rounded-lg border border-red-500/20 bg-red-500/10 p-2 text-red-400 transition hover:bg-red-500/20 disabled:cursor-not-allowed disabled:opacity-50"
                              >
                                {isCancelling ? (
                                  <Loader2 size={16} className="animate-spin" />
                                ) : (
                                  <XCircle size={16} />
                                )}
                              </button>
                            </>
                          )}
                        </div>
                      </td>

                      <td className="px-5 py-4 text-zinc-400">
                        {formatDate(po.date)}
                      </td>

                      {/* FINANCE - PLACED LIST ONLY */}
                      <td className="px-5 py-4 text-center">
                        {activeList === "placed" ? (
                          <button
                            onClick={() => handleSendToFinance(po)}
                            title="Send to Finance"
                            className="inline-flex items-center justify-center gap-2 rounded-lg border border-emerald-500/20 bg-emerald-500/10 px-3 py-2 text-xs font-medium text-emerald-400 transition hover:bg-emerald-500/20"
                          >
                            <Send size={14} />
                            Send
                          </button>
                        ) : (
                          <span className="text-xs text-zinc-600">—</span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {!loading && filteredPurchaseOrders.length > 0 && (
        <div className="mt-4 text-right text-xs text-zinc-500">
          Showing {filteredPurchaseOrders.length} of{" "}
          {activePurchaseOrders.length}{" "}
          {activeList === "placed" ? "Placed" : "Cancelled"} Purchase Orders
        </div>
      )}

      {/* CREATE MODAL */}
      {showCreateModal && (
        <CreatePurchaseOrderModal
          onClose={() => setShowCreateModal(false)}
          onCreated={async () => {
            await loadPurchaseOrders();
            setSuccessMessage("Purchase Order created successfully.");
            setError("");
          }}
        />
      )}
    </div>
  );
};

export default GeneralPurchaseOrderDirectory;
