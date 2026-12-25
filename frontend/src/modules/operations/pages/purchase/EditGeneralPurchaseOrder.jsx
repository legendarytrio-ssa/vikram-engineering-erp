
import React, { useEffect, useMemo, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import {
  ArrowLeft,
  Save,
  Loader2,
  Plus,
  Trash2,
  FileText,
  Upload,
  RefreshCw,
  Building2,
  Package,
  Calculator,
} from "lucide-react";

import {
  fetchGeneralPurchaseOrderDetails,
  updateGeneralPurchaseOrder,
} from "../../services/generalPurchaseOrderService.js";

import { fetchAllVendors } from "../../services/vendorService.js";
import { fetchAllLineItems } from "../../services/lineitemService.js";

const inputClass =
  "w-full rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2.5 text-sm text-zinc-100 outline-none transition focus:border-emerald-500";

const labelClass = "mb-1.5 block text-sm font-medium text-zinc-300";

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

const formatCurrency = (value) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  }).format(Number(value) || 0);

const getDateValue = (date) => {
  if (!date) return "";

  const parsedDate = new Date(date);

  if (Number.isNaN(parsedDate.getTime())) return "";

  return parsedDate.toISOString().split("T")[0];
};

const getId = (value) => {
  if (!value) return "";
  if (typeof value === "string") return value;
  return value._id || value.id || "";
};

const getErrorMessage = (error) =>
  error?.response?.data?.message ||
  error?.message ||
  "Something went wrong.";

const Section = ({ title, icon: Icon, children, description }) => (
  <section className="rounded-xl border border-zinc-800 bg-zinc-900 p-5">
    <div className="mb-5 flex items-center gap-3 border-b border-zinc-800 pb-4">
      {Icon && (
        <div className="rounded-lg bg-emerald-500/10 p-2 text-emerald-400">
          <Icon size={19} />
        </div>
      )}

      <div>
        <h2 className="font-semibold text-zinc-100">{title}</h2>
        {description && (
          <p className="mt-1 text-xs text-zinc-500">{description}</p>
        )}
      </div>
    </div>

    {children}
  </section>
);

const Field = ({ label, children, className = "" }) => (
  <div className={className}>
    <label className={labelClass}>{label}</label>
    {children}
  </div>
);

const EditGeneralPurchaseOrder = () => {
  const { poId } = useParams();
  const navigate = useNavigate();

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");

  const [vendors, setVendors] = useState([]);
  const [masterLineItems, setMasterLineItems] = useState([]);

  const [existingDocuments, setExistingDocuments] = useState([]);
  const [newDocuments, setNewDocuments] = useState([]);

  const [form, setForm] = useState({
    purchaseOrderNumber: "",
    date: "",
    referenceNumber: "",
    vendor: "",
    workDetails: { ...initialWorkDetails },
    shippingDetails: { ...initialShippingDetails },
    lineItems: [],
    cgstPercentage: 9,
    sgstPercentage: 9,
    termsAndConditions: "",
  });

  // ==================================================
  // LOAD PURCHASE ORDER, VENDORS AND MASTER LINE ITEMS
  // ==================================================

  useEffect(() => {
    const loadPageData = async () => {
      try {
        setLoading(true);
        setError("");

        const [poResponse, vendorResponse, lineItemResponse] =
          await Promise.all([
            fetchGeneralPurchaseOrderDetails(poId),
            fetchAllVendors(),
            fetchAllLineItems(),
          ]);

        const po =
          poResponse?.data?.data ||
          poResponse?.data ||
          poResponse;

        const vendorList =
          vendorResponse?.data?.data ||
          vendorResponse?.data ||
          vendorResponse ||
          [];

        const lineItemList =
          lineItemResponse?.data?.data ||
          lineItemResponse?.data ||
          lineItemResponse ||
          [];

        if (!po || !po._id) {
          throw new Error("Purchase Order not found.");
        }

        setVendors(Array.isArray(vendorList) ? vendorList : []);
        setMasterLineItems(
          Array.isArray(lineItemList) ? lineItemList : []
        );

        const lineItems = (po.lineItems || []).map((item) => ({
          lineItem: getId(item.lineItem),
          itemCode: item.itemCode || "",
          name: item.name || "",
          description: item.description || "",
          hsnCode: item.hsnCode || "",
          uom: item.uom || "",
          quantity: item.quantity ?? 1,
          rate: item.rate ?? 0,
        }));

        setForm({
          purchaseOrderNumber: po.purchaseOrderNumber || "",
          date: getDateValue(po.date),
          referenceNumber: po.referenceNumber || "",
          vendor: getId(po.vendor),
          workDetails: {
            ...initialWorkDetails,
            ...(po.workDetails || {}),
          },
          shippingDetails: {
            ...initialShippingDetails,
            ...(po.shippingDetails || {}),
          },
          lineItems,
          cgstPercentage: po.cgstPercentage ?? 9,
          sgstPercentage: po.sgstPercentage ?? 9,
          termsAndConditions: po.termsAndConditions || "",
        });

        setExistingDocuments(po.docs || []);
      } catch (err) {
        console.error("Load General Purchase Order Error:", err);
        setError(getErrorMessage(err));
      } finally {
        setLoading(false);
      }
    };

    if (poId) loadPageData();
  }, [poId]);

  // ==================================================
  // GENERAL FORM HANDLERS
  // ==================================================

  const handleChange = (e) => {
    const { name, value } = e.target;

    setForm((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const handleNestedChange = (section, field, value) => {
    setForm((prev) => ({
      ...prev,
      [section]: {
        ...prev[section],
        [field]: value,
      },
    }));
  };

  // ==================================================
  // VENDOR HANDLING
  // ==================================================

  const handleVendorChange = (e) => {
    const vendorId = e.target.value;

    const selectedVendor = vendors.find(
      (vendor) => getId(vendor) === vendorId
    );

    setForm((prev) => ({
      ...prev,
      vendor: vendorId,
    }));

    if (!selectedVendor) return;

    // Vendor details are stored as a snapshot by the backend.
    // The selected vendor ID is sent during update.
  };

  // ==================================================
  // LINE ITEM HANDLING
  // ==================================================

  const handleAddLineItem = () => {
    setForm((prev) => ({
      ...prev,
      lineItems: [
        ...prev.lineItems,
        {
          lineItem: "",
          itemCode: "",
          name: "",
          description: "",
          hsnCode: "",
          uom: "",
          quantity: 1,
          rate: 0,
        },
      ],
    }));
  };

  const handleMasterLineItemChange = (index, itemId) => {
    const selectedItem = masterLineItems.find(
      (item) => getId(item) === itemId
    );

    setForm((prev) => {
      const updatedItems = [...prev.lineItems];

      if (!selectedItem) {
        updatedItems[index] = {
          ...updatedItems[index],
          lineItem: "",
          itemCode: "",
          name: "",
          description: "",
          hsnCode: "",
          uom: "",
        };
      } else {
        updatedItems[index] = {
          ...updatedItems[index],
          lineItem: getId(selectedItem),
          itemCode: selectedItem.itemCode || "",
          name: selectedItem.name || "",
          description: selectedItem.description || "",
          hsnCode: selectedItem.hsnCode || "",
          uom: selectedItem.uom || "",
          rate: selectedItem.price ?? updatedItems[index].rate ?? 0,
        };
      }

      return {
        ...prev,
        lineItems: updatedItems,
      };
    });
  };

  const handleLineItemChange = (index, field, value) => {
    setForm((prev) => {
      const updatedItems = [...prev.lineItems];

      updatedItems[index] = {
        ...updatedItems[index],
        [field]: value,
      };

      return {
        ...prev,
        lineItems: updatedItems,
      };
    });
  };

  const handleRemoveLineItem = (index) => {
    setForm((prev) => ({
      ...prev,
      lineItems: prev.lineItems.filter((_, i) => i !== index),
    }));
  };

  // ==================================================
  // DOCUMENT HANDLING
  // ==================================================

  const handleDocumentChange = (e) => {
    const selectedFiles = Array.from(e.target.files || []);

    const combined = [...newDocuments, ...selectedFiles];

    if (combined.length > 10) {
      setError("You can upload a maximum of 10 new documents.");
      e.target.value = "";
      return;
    }

    const oversizedFile = selectedFiles.find(
      (file) => file.size > 20 * 1024 * 1024
    );

    if (oversizedFile) {
      setError(`${oversizedFile.name} exceeds the 20 MB file limit.`);
      e.target.value = "";
      return;
    }

    setError("");
    setNewDocuments(combined);
    e.target.value = "";
  };

  const removeNewDocument = (index) => {
    setNewDocuments((prev) =>
      prev.filter((_, i) => i !== index)
    );
  };

  // ==================================================
  // CALCULATIONS
  // ==================================================

  const calculations = useMemo(() => {
    const subTotal = form.lineItems.reduce((sum, item) => {
      return (
        sum +
        (Number(item.quantity) || 0) *
          (Number(item.rate) || 0)
      );
    }, 0);

    const cgstAmount =
      (subTotal * (Number(form.cgstPercentage) || 0)) / 100;

    const sgstAmount =
      (subTotal * (Number(form.sgstPercentage) || 0)) / 100;

    return {
      subTotal,
      cgstAmount,
      sgstAmount,
      totalAmount: subTotal + cgstAmount + sgstAmount,
    };
  }, [
    form.lineItems,
    form.cgstPercentage,
    form.sgstPercentage,
  ]);

  // ==================================================
  // SUBMIT UPDATE
  // ==================================================

  const handleSubmit = async (e) => {
    e.preventDefault();

    setError("");
    setSuccessMessage("");

    if (!form.purchaseOrderNumber.trim()) {
      setError("Purchase Order Number is required.");
      return;
    }

    if (!form.date) {
      setError("Purchase Order Date is required.");
      return;
    }

    if (!form.vendor) {
      setError("Please select a vendor.");
      return;
    }

    if (!form.lineItems.length) {
      setError("Please add at least one line item.");
      return;
    }

    const invalidItem = form.lineItems.find(
      (item) =>
        !item.lineItem ||
        !Number(item.quantity) ||
        Number(item.quantity) <= 0 ||
        Number(item.rate) < 0 ||
        item.rate === ""
    );

    if (invalidItem) {
      setError(
        "Please select a valid master item and enter valid quantity and rate for every line item."
      );
      return;
    }

    try {
      setSaving(true);

      const formData = new FormData();

      formData.append(
        "purchaseOrderNumber",
        form.purchaseOrderNumber.trim()
      );

      formData.append("date", form.date);
      formData.append("referenceNumber", form.referenceNumber);
      formData.append("vendor", form.vendor);

      formData.append(
        "workDetails",
        JSON.stringify(form.workDetails)
      );

      formData.append(
        "shippingDetails",
        JSON.stringify(form.shippingDetails)
      );

      formData.append(
        "lineItems",
        JSON.stringify(
          form.lineItems.map((item) => ({
            lineItem: item.lineItem,
            quantity: Number(item.quantity),
            rate: Number(item.rate),
          }))
        )
      );

      formData.append(
        "cgstPercentage",
        Number(form.cgstPercentage)
      );

      formData.append(
        "sgstPercentage",
        Number(form.sgstPercentage)
      );

      formData.append(
        "termsAndConditions",
        form.termsAndConditions
      );

      newDocuments.forEach((file) => {
        formData.append("documents", file);
      });

      await updateGeneralPurchaseOrder(poId, formData);

      setSuccessMessage("Purchase Order updated successfully.");

      setTimeout(() => {
        navigate("/operations/purchase/general-purchase-orders");
      }, 700);
    } catch (err) {
      console.error("Update General Purchase Order Error:", err);
      setError(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  // ==================================================
  // LOADING STATE
  // ==================================================

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-zinc-950 text-zinc-400">
        <div className="flex items-center gap-3">
          <Loader2 className="animate-spin text-emerald-400" size={22} />
          Loading Purchase Order...
        </div>
      </div>
    );
  }

  // ==================================================
  // ERROR STATE
  // ==================================================

  if (error && !form.purchaseOrderNumber) {
    return (
      <div className="min-h-screen bg-zinc-950 p-6 text-zinc-100">
        <button
          onClick={() => navigate(-1)}
          className="mb-6 flex items-center gap-2 text-sm text-zinc-400 hover:text-white"
        >
          <ArrowLeft size={17} />
          Back
        </button>

        <div className="rounded-xl border border-red-500/20 bg-red-500/10 p-5 text-red-300">
          {error}
        </div>

        <button
          onClick={() => window.location.reload()}
          className="mt-4 flex items-center gap-2 rounded-lg bg-zinc-800 px-4 py-2 text-sm hover:bg-zinc-700"
        >
          <RefreshCw size={15} />
          Retry
        </button>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-zinc-950 px-4 py-6 text-zinc-100 md:px-8">
      <div className="mx-auto max-w-7xl">
        {/* HEADER */}
        <div className="mb-7 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <button
              onClick={() =>
                navigate("/operations/purchase/general-purchase-orders")
              }
              className="mb-3 flex items-center gap-2 text-sm text-zinc-400 transition hover:text-emerald-400"
            >
              <ArrowLeft size={16} />
              Back to Purchase Orders
            </button>

            <h1 className="text-2xl font-semibold">
              Edit General Purchase Order
            </h1>

            <p className="mt-1 text-sm text-zinc-500">
              Update Purchase Order details and line items.
            </p>
          </div>

          <div className="flex items-center gap-2 rounded-lg border border-zinc-800 bg-zinc-900 px-4 py-2 text-sm">
            <span className="text-zinc-500">PO Status</span>
            <span className="rounded-md bg-emerald-500/10 px-2 py-1 font-medium text-emerald-400">
              Placed
            </span>
          </div>
        </div>

        {/* ALERTS */}
        {error && (
          <div className="mb-5 rounded-lg border border-red-500/20 bg-red-500/10 px-4 py-3 text-sm text-red-300">
            {error}
          </div>
        )}

        {successMessage && (
          <div className="mb-5 rounded-lg border border-emerald-500/20 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-300">
            {successMessage}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* PURCHASE ORDER DETAILS */}
          <Section title="Purchase Order Details" icon={FileText}>
            <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
              <Field label="Purchase Order Number *">
                <input
                  name="purchaseOrderNumber"
                  value={form.purchaseOrderNumber}
                  onChange={handleChange}
                  className={inputClass}
                  required
                />
              </Field>

              <Field label="Date *">
                <input
                  type="date"
                  name="date"
                  value={form.date}
                  onChange={handleChange}
                  className={inputClass}
                  required
                />
              </Field>

              <Field label="Reference Number">
                <input
                  name="referenceNumber"
                  value={form.referenceNumber}
                  onChange={handleChange}
                  className={inputClass}
                />
              </Field>
            </div>
          </Section>

          {/* WORK DETAILS */}
          <Section title="Work Details" icon={Building2}>
            <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
              <Field label="Address">
                <textarea
                  rows={3}
                  value={form.workDetails.address}
                  onChange={(e) =>
                    handleNestedChange(
                      "workDetails",
                      "address",
                      e.target.value
                    )
                  }
                  className={inputClass}
                />
              </Field>

              <Field label="Contact Number">
                <input
                  value={form.workDetails.contactNumber}
                  onChange={(e) =>
                    handleNestedChange(
                      "workDetails",
                      "contactNumber",
                      e.target.value
                    )
                  }
                  className={inputClass}
                />
              </Field>

              <Field label="GSTIN">
                <input
                  value={form.workDetails.gstin}
                  onChange={(e) =>
                    handleNestedChange(
                      "workDetails",
                      "gstin",
                      e.target.value
                    )
                  }
                  className={inputClass}
                />
              </Field>

              <Field label="Email">
                <input
                  type="email"
                  value={form.workDetails.email}
                  onChange={(e) =>
                    handleNestedChange(
                      "workDetails",
                      "email",
                      e.target.value
                    )
                  }
                  className={inputClass}
                />
              </Field>

              <Field label="MSME Number">
                <input
                  value={form.workDetails.msmeNumber}
                  onChange={(e) =>
                    handleNestedChange(
                      "workDetails",
                      "msmeNumber",
                      e.target.value
                    )
                  }
                  className={inputClass}
                />
              </Field>
            </div>
          </Section>

          {/* VENDOR DETAILS */}
          <Section title="Vendor Details" icon={Building2}>
            <Field label="Select Vendor *">
              <select
                value={form.vendor}
                onChange={handleVendorChange}
                className={inputClass}
                required
              >
                <option value="">Select Vendor</option>

                {vendors.map((vendor) => (
                  <option key={getId(vendor)} value={getId(vendor)}>
                    {vendor.name}
                  </option>
                ))}
              </select>
            </Field>

            {form.vendor && (
              <p className="mt-3 text-xs text-zinc-500">
                Vendor details will be refreshed from the selected vendor
                when the Purchase Order is updated.
              </p>
            )}
          </Section>

          {/* SHIPPING DETAILS */}
          <Section title="Shipping Details" icon={Building2}>
            <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
              <Field label="Name">
                <input
                  value={form.shippingDetails.name}
                  onChange={(e) =>
                    handleNestedChange(
                      "shippingDetails",
                      "name",
                      e.target.value
                    )
                  }
                  className={inputClass}
                />
              </Field>

              <Field label="Phone Number">
                <input
                  value={form.shippingDetails.phoneNumber}
                  onChange={(e) =>
                    handleNestedChange(
                      "shippingDetails",
                      "phoneNumber",
                      e.target.value
                    )
                  }
                  className={inputClass}
                />
              </Field>

              <Field label="Address" className="md:col-span-2">
                <textarea
                  rows={3}
                  value={form.shippingDetails.address}
                  onChange={(e) =>
                    handleNestedChange(
                      "shippingDetails",
                      "address",
                      e.target.value
                    )
                  }
                  className={inputClass}
                />
              </Field>

              <Field label="State">
                <input
                  value={form.shippingDetails.state}
                  onChange={(e) =>
                    handleNestedChange(
                      "shippingDetails",
                      "state",
                      e.target.value
                    )
                  }
                  className={inputClass}
                />
              </Field>

              <Field label="State Code">
                <input
                  value={form.shippingDetails.stateCode}
                  onChange={(e) =>
                    handleNestedChange(
                      "shippingDetails",
                      "stateCode",
                      e.target.value
                    )
                  }
                  className={inputClass}
                />
              </Field>

              <Field label="GSTIN">
                <input
                  value={form.shippingDetails.gstin}
                  onChange={(e) =>
                    handleNestedChange(
                      "shippingDetails",
                      "gstin",
                      e.target.value
                    )
                  }
                  className={inputClass}
                />
              </Field>

              <Field label="Email">
                <input
                  type="email"
                  value={form.shippingDetails.email}
                  onChange={(e) =>
                    handleNestedChange(
                      "shippingDetails",
                      "email",
                      e.target.value
                    )
                  }
                  className={inputClass}
                />
              </Field>
            </div>
          </Section>

          {/* LINE ITEMS */}
          <Section
            title="Purchase Order Items"
            icon={Package}
            description="Select master items and update their quantity and rate."
          >
            <div className="mb-5 flex justify-end">
              <button
                type="button"
                onClick={handleAddLineItem}
                className="flex items-center gap-2 rounded-lg bg-emerald-500 px-4 py-2 text-sm font-medium text-zinc-950 transition hover:bg-emerald-400"
              >
                <Plus size={16} />
                Add Item
              </button>
            </div>

            {form.lineItems.length === 0 ? (
              <div className="rounded-lg border border-dashed border-zinc-700 py-10 text-center text-sm text-zinc-500">
                No line items added.
              </div>
            ) : (
              <div className="space-y-4">
                {form.lineItems.map((item, index) => (
                  <div
                    key={index}
                    className="rounded-lg border border-zinc-800 bg-zinc-950 p-4"
                  >
                    <div className="mb-4 flex items-center justify-between">
                      <span className="text-sm font-medium text-zinc-300">
                        Item {index + 1}
                      </span>

                      <button
                        type="button"
                        onClick={() => handleRemoveLineItem(index)}
                        className="rounded-lg p-2 text-red-400 transition hover:bg-red-500/10"
                        title="Remove item"
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>

                    <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                      <Field label="Master Item *" className="md:col-span-3">
                        <select
                          value={item.lineItem}
                          onChange={(e) =>
                            handleMasterLineItemChange(
                              index,
                              e.target.value
                            )
                          }
                          className={inputClass}
                          required
                        >
                          <option value="">Select Line Item</option>

                          {masterLineItems.map((masterItem) => (
                            <option
                              key={getId(masterItem)}
                              value={getId(masterItem)}
                            >
                              {masterItem.itemCode
                                ? `${masterItem.itemCode} - `
                                : ""}
                              {masterItem.name}
                            </option>
                          ))}
                        </select>
                      </Field>

                      <Field label="Item Code">
                        <input
                          value={item.itemCode}
                          readOnly
                          className={`${inputClass} cursor-not-allowed text-zinc-500`}
                        />
                      </Field>

                      <Field label="Item Name">
                        <input
                          value={item.name}
                          readOnly
                          className={`${inputClass} cursor-not-allowed text-zinc-500`}
                        />
                      </Field>

                      <Field label="HSN Code">
                        <input
                          value={item.hsnCode}
                          readOnly
                          className={`${inputClass} cursor-not-allowed text-zinc-500`}
                        />
                      </Field>

                      <Field label="UOM">
                        <input
                          value={item.uom}
                          readOnly
                          className={`${inputClass} cursor-not-allowed text-zinc-500`}
                        />
                      </Field>

                      <Field label="Quantity *">
                        <input
                          type="number"
                          min="0.01"
                          step="any"
                          value={item.quantity}
                          onChange={(e) =>
                            handleLineItemChange(
                              index,
                              "quantity",
                              e.target.value
                            )
                          }
                          className={inputClass}
                          required
                        />
                      </Field>

                      <Field label="Rate (₹) *">
                        <input
                          type="number"
                          min="0"
                          step="any"
                          value={item.rate}
                          onChange={(e) =>
                            handleLineItemChange(
                              index,
                              "rate",
                              e.target.value
                            )
                          }
                          className={inputClass}
                          required
                        />
                      </Field>

                      <Field label="Amount">
                        <input
                          readOnly
                          value={formatCurrency(
                            Number(item.quantity || 0) *
                              Number(item.rate || 0)
                          )}
                          className={`${inputClass} cursor-not-allowed text-emerald-400`}
                        />
                      </Field>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </Section>

          {/* TAX AND TOTAL */}
          <Section title="Tax & Amount Summary" icon={Calculator}>
            <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
              <Field label="CGST (%)">
                <input
                  type="number"
                  min="0"
                  step="any"
                  name="cgstPercentage"
                  value={form.cgstPercentage}
                  onChange={handleChange}
                  className={inputClass}
                />
              </Field>

              <Field label="SGST (%)">
                <input
                  type="number"
                  min="0"
                  step="any"
                  name="sgstPercentage"
                  value={form.sgstPercentage}
                  onChange={handleChange}
                  className={inputClass}
                />
              </Field>
            </div>

            <div className="mt-6 rounded-lg border border-zinc-800 bg-zinc-950 p-4">
              <div className="space-y-3 text-sm">
                <div className="flex justify-between text-zinc-400">
                  <span>Sub Total</span>
                  <span>{formatCurrency(calculations.subTotal)}</span>
                </div>

                <div className="flex justify-between text-zinc-400">
                  <span>CGST ({form.cgstPercentage}%)</span>
                  <span>{formatCurrency(calculations.cgstAmount)}</span>
                </div>

                <div className="flex justify-between text-zinc-400">
                  <span>SGST ({form.sgstPercentage}%)</span>
                  <span>{formatCurrency(calculations.sgstAmount)}</span>
                </div>

                <div className="border-t border-zinc-800 pt-3">
                  <div className="flex justify-between text-base font-semibold">
                    <span className="text-zinc-100">Total Amount</span>
                    <span className="text-emerald-400">
                      {formatCurrency(calculations.totalAmount)}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </Section>

          {/* TERMS */}
          <Section title="Terms & Conditions" icon={FileText}>
            <textarea
              rows={5}
              name="termsAndConditions"
              value={form.termsAndConditions}
              onChange={handleChange}
              placeholder="Enter terms and conditions..."
              className={inputClass}
            />
          </Section>

          {/* EXISTING DOCUMENTS */}
          <Section
            title="Existing Documents"
            icon={FileText}
            description="These documents are already attached to this Purchase Order and will be retained."
          >
            {existingDocuments.length === 0 ? (
              <p className="text-sm text-zinc-500">
                No existing documents.
              </p>
            ) : (
              <div className="space-y-2">
                {existingDocuments.map((doc, index) => (
                  <div
                    key={doc._id || index}
                    className="flex items-center gap-3 rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-3"
                  >
                    <FileText
                      size={18}
                      className="shrink-0 text-emerald-400"
                    />

                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm text-zinc-200">
                        {doc.originalName || "Document"}
                      </p>

                      <p className="text-xs text-zinc-500">
                        {doc.size
                          ? `${(doc.size / (1024 * 1024)).toFixed(2)} MB`
                          : "Existing attachment"}
                      </p>
                    </div>

                    <span className="text-xs text-emerald-400">
                      Retained
                    </span>
                  </div>
                ))}
              </div>
            )}
          </Section>

          {/* ADD DOCUMENTS */}
          <Section
            title="Add New Documents"
            icon={Upload}
            description="Maximum 10 new files, 20 MB per file."
          >
            <label className="flex cursor-pointer flex-col items-center justify-center rounded-lg border border-dashed border-zinc-700 bg-zinc-950 px-4 py-8 text-center transition hover:border-emerald-500">
              <Upload size={24} className="mb-3 text-emerald-400" />

              <span className="text-sm font-medium text-zinc-200">
                Click to upload documents
              </span>

              <span className="mt-1 text-xs text-zinc-500">
                Select PDF, images or other supporting files
              </span>

              <input
                type="file"
                multiple
                className="hidden"
                onChange={handleDocumentChange}
              />
            </label>

            {newDocuments.length > 0 && (
              <div className="mt-4 space-y-2">
                {newDocuments.map((file, index) => (
                  <div
                    key={`${file.name}-${index}`}
                    className="flex items-center gap-3 rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-3"
                  >
                    <FileText
                      size={18}
                      className="shrink-0 text-emerald-400"
                    />

                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm text-zinc-200">
                        {file.name}
                      </p>
                      <p className="text-xs text-zinc-500">
                        {(file.size / (1024 * 1024)).toFixed(2)} MB
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => removeNewDocument(index)}
                      className="rounded-lg p-2 text-red-400 hover:bg-red-500/10"
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </Section>

          {/* FOOTER ACTIONS */}
          <div className="flex flex-col-reverse justify-end gap-3 border-t border-zinc-800 pt-5 sm:flex-row">
            <button
              type="button"
              onClick={() =>
                navigate("/operations/purchase/general-purchase-orders")
              }
              disabled={saving}
              className="rounded-lg border border-zinc-700 px-5 py-2.5 text-sm font-medium text-zinc-300 transition hover:bg-zinc-800 disabled:opacity-50"
            >
              Cancel
            </button>

            <button
              type="submit"
              disabled={saving}
              className="flex items-center justify-center gap-2 rounded-lg bg-emerald-500 px-6 py-2.5 text-sm font-semibold text-zinc-950 transition hover:bg-emerald-400 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {saving ? (
                <>
                  <Loader2 size={17} className="animate-spin" />
                  Updating...
                </>
              ) : (
                <>
                  <Save size={17} />
                  Update Purchase Order
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default EditGeneralPurchaseOrder;
