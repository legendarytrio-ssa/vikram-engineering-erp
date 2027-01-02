import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";

import {
  ArrowLeft,
  ArrowUpRight,
  Building2,
  Check,
  CirclePlus,
  ClipboardList,
  FileUp,
  Pencil,
  Search,
  Settings2,
  Trash2,
  Users,
  X,
} from "lucide-react";

import Header from "../components/landing/Header";
import NamedMultiUpload from "../components/NamedMultiUpload";
import FieldLabel from "../components/forms/FieldLabel";
import TextInput from "../components/forms/TextInput";
import salesApi from "../services/salesApi";

const EMPTY_LINE_ITEM = {
  itemCode: "",
  name: "",
  hsnCode: "",
  uom: "",
  quantity: "",
  price: "",
  description: "",
};

function LineItemModal({ open, initialItem, onClose, onSave }) {
  const [form, setForm] = useState(EMPTY_LINE_ITEM);
  const [modalError, setModalError] = useState("");

  useEffect(() => {
    if (open) {
      setForm(initialItem ? { ...initialItem } : { ...EMPTY_LINE_ITEM });
      setModalError("");
    }
  }, [open, initialItem]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e) => {
      if (e.key === "Escape") onClose();
    };
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [open, onClose]);

  if (!open) return null;

  const updateField = (field, value) => {
    setForm((prev) => ({ ...prev, [field]: value }));
    if (modalError) setModalError("");
  };

  const handleSave = () => {
    const itemCode = form.itemCode.trim();
    const name = form.name.trim();
    const quantity = Number(form.quantity);
    const price = Number(form.price);

    if (!itemCode) {
      setModalError("Item code is required.");
      return;
    }
    if (!name) {
      setModalError("Line item name is required.");
      return;
    }
    if (form.quantity === "" || !Number.isFinite(quantity) || quantity < 0) {
      setModalError("A valid non-negative quantity is required.");
      return;
    }
    if (form.price === "" || !Number.isFinite(price) || price < 0) {
      setModalError("A valid non-negative price is required.");
      return;
    }

    onSave({
      id: initialItem?.id || crypto.randomUUID(),
      itemCode,
      name,
      hsnCode: form.hsnCode.trim(),
      uom: form.uom.trim(),
      quantity: String(quantity),
      price: String(price),
      description: form.description.trim(),
    });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div
        className="absolute inset-0 bg-black/75 backdrop-blur-sm"
        onClick={onClose}
        aria-hidden
      />

      <div
        role="dialog"
        aria-modal="true"
        aria-label={initialItem ? "Edit Line Item" : "Add Line Item"}
        className="relative z-10 w-full max-w-2xl overflow-hidden rounded-2xl border border-zinc-800 bg-zinc-900 shadow-2xl"
      >
        {/* Modal Header */}
        <div className="flex items-start justify-between gap-3 border-b border-zinc-800 px-6 py-4">
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-emerald-500">
              {initialItem ? "UPDATE LINE ITEM" : "NEW LINE ITEM"}
            </p>
            <h3 className="mt-1 text-lg font-semibold text-zinc-100">
              {initialItem ? "Edit Line Item" : "Add Line Item"}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="rounded-lg border border-zinc-800 bg-zinc-950/60 p-2 text-zinc-400 transition hover:border-zinc-700 hover:text-zinc-100"
          >
            <X size={16} />
          </button>
        </div>

        {/* Modal Body */}
        <div className="max-h-[75vh] overflow-y-auto px-6 py-5">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <FieldLabel htmlFor="modal-item-name" required>
                Item Name
              </FieldLabel>
              <TextInput
                id="modal-item-name"
                value={form.name}
                onChange={(e) => updateField("name", e.target.value)}
                placeholder="e.g. Titanium Alloy Rod"
              />
            </div>

            <div>
              <FieldLabel htmlFor="modal-item-code" required>
                Item Code
              </FieldLabel>
              <TextInput
                id="modal-item-code"
                value={form.itemCode}
                onChange={(e) => updateField("itemCode", e.target.value)}
                placeholder="e.g. ITM-TI-001"
              />
            </div>

            <div>
              <FieldLabel htmlFor="modal-item-hsn">HSN Code</FieldLabel>
              <TextInput
                id="modal-item-hsn"
                value={form.hsnCode}
                onChange={(e) => updateField("hsnCode", e.target.value)}
                placeholder="e.g. 8108"
              />
            </div>

            <div>
              <FieldLabel htmlFor="modal-item-uom">
                Unit of Measurement (UOM)
              </FieldLabel>
              <TextInput
                id="modal-item-uom"
                value={form.uom}
                onChange={(e) => updateField("uom", e.target.value)}
                placeholder="e.g. KG, NOS, MTR"
              />
            </div>

            <div>
              <FieldLabel htmlFor="modal-item-qty" required>
                Quantity
              </FieldLabel>
              <input
                id="modal-item-qty"
                type="number"
                min="0"
                step="any"
                value={form.quantity}
                onChange={(e) => updateField("quantity", e.target.value)}
                placeholder="0"
                className="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3.5 py-3 text-sm text-zinc-100 outline-none transition placeholder:text-zinc-600 focus:border-emerald-500 focus:ring-4 focus:ring-emerald-500/20"
              />
            </div>

            <div>
              <FieldLabel htmlFor="modal-item-price" required>
                Price / Unit (₹)
              </FieldLabel>
              <input
                id="modal-item-price"
                type="number"
                min="0"
                step="any"
                value={form.price}
                onChange={(e) => updateField("price", e.target.value)}
                placeholder="0.00"
                className="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3.5 py-3 text-sm text-zinc-100 outline-none transition placeholder:text-zinc-600 focus:border-emerald-500 focus:ring-4 focus:ring-emerald-500/20"
              />
            </div>

            <div className="sm:col-span-2">
              <FieldLabel htmlFor="modal-item-desc">Description</FieldLabel>
              <textarea
                id="modal-item-desc"
                rows={3}
                value={form.description}
                onChange={(e) => updateField("description", e.target.value)}
                placeholder="Optional technical specifications or item details…"
                className="w-full resize-y rounded-xl border border-zinc-800 bg-zinc-950 px-3.5 py-3 text-sm text-zinc-100 outline-none transition placeholder:text-zinc-600 focus:border-emerald-500 focus:ring-4 focus:ring-emerald-500/20"
              />
            </div>
          </div>

          {modalError && (
            <div className="mt-4 rounded-xl border border-rose-900/50 bg-rose-500/10 px-4 py-2.5 text-sm text-rose-400">
              {modalError}
            </div>
          )}
        </div>

        {/* Modal Footer */}
        <div className="flex items-center justify-end gap-2 border-t border-zinc-800 bg-zinc-950/50 px-6 py-4">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl px-4 py-2.5 text-sm font-semibold text-zinc-400 transition hover:bg-zinc-800 hover:text-zinc-200"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleSave}
            className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-emerald-500"
          >
            <Check size={15} />
            {initialItem ? "Update Item" : "Add Item"}
          </button>
        </div>
      </div>
    </div>
  );
}

export default function AddTenderPage() {
  const navigate = useNavigate();

  const [clients, setClients] = useState([]);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Form State aligned with Tender Mongoose Schema
  const [title, setTitle] = useState("");
  const [clientEnquiryNo, setClientEnquiryNo] = useState("");
  const [description, setDescription] = useState("");

  // Line items added via modal
  const [lineItems, setLineItems] = useState([]);
  const [isLineItemModalOpen, setIsLineItemModalOpen] = useState(false);
  const [editingLineItem, setEditingLineItem] = useState(null);

  // File Upload State
  const [tenderDocs, setTenderDocs] = useState([]);

  // Client Search & Selection
  const [clientQuery, setClientQuery] = useState("");
  const [selectedClientId, setSelectedClientId] = useState("");
  const [showClientOptions, setShowClientOptions] = useState(false);

  // Dynamic attributes matching othersField (Map/Object)
  const [extraAttributes, setExtraAttributes] = useState([]);
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(false);

  const fetchClients = async () => {
    try {
      const res = await salesApi.get("/clients/getAllClients");
      const clientData = Array.isArray(res.data) ? res.data : res.data?.data || [];
      setClients(clientData);
    } catch (err) {
      console.error("Failed to load clients", err);
    }
  };

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    fetchClients();
  }, []);

  const selectedClient = useMemo(() => {
    return clients.find((c) => c._id === selectedClientId) || null;
  }, [clients, selectedClientId]);

  const matches = useMemo(() => {
    const q = clientQuery.trim().toLowerCase();
    if (!q) return [];
    return clients.filter((c) =>
      (c.name || c.companyName || "").toLowerCase().includes(q)
    );
  }, [clients, clientQuery]);

  const noClientMatch =
    clientQuery.trim().length > 0 && matches.length === 0 && !selectedClient;

  function pickClient(client) {
    const clientName = client.name || client.companyName;
    setSelectedClientId(client._id);
    setClientQuery(clientName);
    setShowClientOptions(false);
    setError("");
  }

  function addAttribute() {
    setExtraAttributes((curr) => [
      ...curr,
      { id: crypto.randomUUID(), name: "", value: "" },
    ]);
  }

  function updateAttribute(id, field, value) {
    setExtraAttributes((curr) =>
      curr.map((attr) => (attr.id === id ? { ...attr, [field]: value } : attr))
    );
  }

  function removeAttribute(id) {
    setExtraAttributes((curr) => curr.filter((attr) => attr.id !== id));
  }

  // Line Item Modal Handlers
  function openAddLineItemModal() {
    setEditingLineItem(null);
    setIsLineItemModalOpen(true);
  }

  function openEditLineItemModal(item) {
    setEditingLineItem(item);
    setIsLineItemModalOpen(true);
  }

  function handleSaveLineItem(item) {
    setLineItems((curr) => {
      const exists = curr.some((i) => i.id === item.id);
      if (exists) {
        return curr.map((i) => (i.id === item.id ? item : i));
      }
      return [...curr, item];
    });
    setIsLineItemModalOpen(false);
    setEditingLineItem(null);
    setError("");
  }

  function removeLineItem(id) {
    setLineItems((curr) => curr.filter((item) => item.id !== id));
  }

  // Handle file selection (Append instead of replace)
  const handleFileChange = (e) => {
    const selectedFiles = Array.from(e.target.files || []);
    if (selectedFiles.length > 0) {
      setTenderDocs((prev) => [...prev, ...selectedFiles]);
    }
    e.target.value = "";
  };

  // Handle individual file removal
  const removeFile = (indexToRemove) => {
    setTenderDocs((prev) => prev.filter((_, index) => index !== indexToRemove));
  };

  async function submitTender(event) {
    event.preventDefault();
    setError("");

    if (!title.trim()) {
      setError("Tender Title is required.");
      return;
    }
    if (!clientEnquiryNo.trim()) {
      setError("Client Enquiry No is required.");
      return;
    }
    if (!selectedClientId) {
      setError("Please search and select a client from the database.");
      return;
    }

    if (lineItems.length === 0) {
      setError("At least one line item is required.");
      return;
    }

    const parsedLineItems = lineItems.map((item) => ({
      itemCode: item.itemCode.trim(),
      name: item.name.trim(),
      hsnCode: item.hsnCode.trim(),
      uom: item.uom.trim(),
      quantity: Number(item.quantity),
      price: Number(item.price),
      description: item.description.trim(),
    }));

    // Convert key-value array into an object for othersField (Map)
    const othersObject = extraAttributes.reduce((acc, curr) => {
      const k = curr.name.trim();
      if (k) acc[k] = curr.value.trim();
      return acc;
    }, {});

    // Use FormData for multipart/form-data file uploads
    const formData = new FormData();
    formData.append("title", title.trim());
    formData.append("clientEnquiryNo", clientEnquiryNo.trim());
    formData.append("description", description.trim());
    formData.append("client", selectedClientId);
    formData.append("status", "PENDING");
    formData.append("lineItems", JSON.stringify(parsedLineItems));

    if (Object.keys(othersObject).length > 0) {
      formData.append("others", JSON.stringify(othersObject));
    }

    tenderDocs.forEach((file) => {
      formData.append("tenderDocs", file);
    });

    setIsSubmitting(true);

    try {
      await salesApi.post("/tenders/createTenders", formData);
      setSaved(true);
      setTimeout(() => navigate("/sales"), 800);
    } catch (err) {
      setError(
        err.response?.data?.error ||
          err.response?.data?.message ||
          "Failed to save tender to server."
      );
      setIsSubmitting(false);
    }
  }

  return (
    <main className="min-h-screen bg-zinc-950 text-zinc-100">
      <Header eyebrow="NEW TENDER" />

      <div className="mx-auto max-w-5xl px-5 py-7 sm:px-8 lg:px-10">
        <button
          onClick={() => navigate("/sales")}
          className="mt-7 inline-flex items-center gap-2 text-sm font-medium text-zinc-400 transition hover:text-zinc-200"
        >
          <ArrowLeft size={16} />
          Back to overview
        </button>

        <section className="mb-8 mt-7 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <p className="text-xs font-semibold tracking-[0.15em] text-emerald-500">
              NEW TENDER RECORD
            </p>
            <h1 className="mt-2 text-3xl font-semibold tracking-[-0.04em] sm:text-4xl">
              Add Tender
            </h1>
            <p className="mt-3 max-w-xl text-sm leading-6 text-zinc-400">
              Register a new tender bid linked to an existing client entity in the database.
            </p>
          </div>

          <span className="w-fit rounded-full border border-zinc-800 bg-zinc-900 px-3 py-2 text-xs text-zinc-400">
            Fields marked <span className="text-rose-500">*</span> are mandatory
          </span>
        </section>

        <form onSubmit={submitTender} className="relative space-y-5">
          {/* 1. TENDER IDENTIFICATION */}
          <section className="rounded-2xl border border-zinc-800 bg-zinc-900 p-5 shadow-lg shadow-black/20 sm:p-7">
            <div className="mb-6 flex items-start gap-3 border-b border-zinc-800 pb-5">
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-zinc-800 text-zinc-300">
                <ClipboardList size={18} />
              </span>
              <div>
                <h2 className="font-semibold text-zinc-100">Tender Details</h2>
                <p className="mt-1 text-sm text-zinc-400">
                  Tender code is generated automatically, and category is taken from the linked client.
                </p>
              </div>
            </div>

            <div className="grid gap-5 md:grid-cols-2">
              <div>
                <FieldLabel htmlFor="title" required>
                  Tender Title
                </FieldLabel>
                <TextInput
                  id="title"
                  value={title}
                  required
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. High-Grade Titanium Alloy Rod Supply"
                />
              </div>

              <div>
                <FieldLabel htmlFor="clientEnquiryNo" required>
                  Client Enquiry No
                </FieldLabel>
                <TextInput
                  id="clientEnquiryNo"
                  value={clientEnquiryNo}
                  required
                  onChange={(e) => setClientEnquiryNo(e.target.value)}
                  placeholder="e.g. ENQ-2026-0142"
                />
                <p className="mt-1.5 text-[11px] text-zinc-500">
                  Unique to this tender and carried into its project.
                </p>
              </div>

              <div className="md:col-span-2">
                <FieldLabel htmlFor="description">Description & Scope</FieldLabel>
                <textarea
                  id="description"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  rows={3}
                  placeholder="Scope of supply, metallurgical specs, or delivery terms…"
                  className="w-full resize-y rounded-xl border border-zinc-800 bg-zinc-950 px-3.5 py-3 text-sm text-zinc-100 outline-none transition placeholder:text-zinc-600 focus:border-emerald-500 focus:ring-4 focus:ring-emerald-500/20"
                />
              </div>
            </div>
          </section>

          {/* 2. CLIENT LINKAGE */}
          <section className="rounded-2xl border border-zinc-800 bg-zinc-900 p-5 shadow-lg shadow-black/20 sm:p-7">
            <div className="mb-6 flex items-start gap-3 border-b border-zinc-800 pb-5">
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-emerald-500/10 text-emerald-400">
                <Building2 size={18} />
              </span>
              <div>
                <h2 className="font-semibold text-zinc-100">Client Reference</h2>
                <p className="mt-1 text-sm text-zinc-400">
                  Link this tender to an established client record.
                </p>
              </div>
            </div>

            <div className="relative">
              <FieldLabel htmlFor="client" required>
                Client Name
              </FieldLabel>

              <div className="relative">
                <Search
                  size={16}
                  className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-zinc-500"
                />
                <TextInput
                  id="client"
                  value={clientQuery}
                  required
                  placeholder="Search existing client by name..."
                  autoComplete="off"
                  className="pl-10"
                  onChange={(event) => {
                    setClientQuery(event.target.value);
                    setSelectedClientId("");
                    setShowClientOptions(true);
                    setError("");
                  }}
                  onFocus={() => setShowClientOptions(true)}
                />
              </div>

              {showClientOptions && clientQuery.trim() && matches.length > 0 && (
                <div className="absolute z-20 mt-2 max-h-56 w-full overflow-auto rounded-xl border border-zinc-700 bg-zinc-800 p-1.5 shadow-2xl">
                  {matches.map((client) => {
                    const cName = client.name || client.companyName;
                    return (
                      <button
                        type="button"
                        key={client._id}
                        onClick={() => pickClient(client)}
                        className="flex w-full items-center justify-between rounded-lg px-3 py-2.5 text-left transition hover:bg-zinc-700"
                      >
                        <div>
                          <span className="block text-sm font-medium text-zinc-200">
                            {cName}
                          </span>
                          <span className="mt-0.5 block text-xs text-zinc-400">
                            Type: {client.type || "N/A"} · CEO:{" "}
                            {client.organisationCEO || "Not listed"}
                          </span>
                        </div>
                        <ArrowUpRight size={15} className="text-zinc-500" />
                      </button>
                    );
                  })}
                </div>
              )}

              {selectedClient && (
                <div className="mt-3 flex items-center justify-between rounded-xl border border-emerald-900/40 bg-emerald-500/10 p-3 text-xs text-emerald-400">
                  <span className="flex items-center gap-1.5 font-medium">
                    <Check size={14} /> Linked to:{" "}
                    {selectedClient.name || selectedClient.companyName} (
                    {selectedClient.type || "N/A"})
                  </span>
                  {selectedClient.contactNo && (
                    <span className="text-emerald-300/80">
                      Tel: {selectedClient.contactNo}
                    </span>
                  )}
                </div>
              )}

              {noClientMatch && (
                <div className="mt-5 flex flex-col gap-3 rounded-xl border border-amber-900/50 bg-amber-500/10 p-4 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <p className="text-sm font-semibold text-zinc-200">
                      Client not found in directory
                    </p>
                    <p className="mt-1 text-xs text-amber-400/80">
                      Register this client in the CRM before creating its tender.
                    </p>
                  </div>
                  <Link
                    to="/sales/clients/new"
                    state={{ clientName: clientQuery.trim() }}
                    className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-zinc-100 px-4 py-2.5 text-sm font-semibold text-zinc-900 transition hover:bg-emerald-500 hover:text-white"
                  >
                    <Users size={15} />
                    Add Client
                    <ArrowUpRight size={14} />
                  </Link>
                </div>
              )}
            </div>
          </section>

          {/* 3. LINE ITEMS (Modal Trigger + Table) */}
          <section className="rounded-2xl border border-zinc-800 bg-zinc-900 p-5 shadow-lg shadow-black/20 sm:p-7">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-start gap-3">
                <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-emerald-500/10 text-emerald-400">
                  <ClipboardList size={18} />
                </span>
                <div>
                  <h2 className="font-semibold text-zinc-100">Line Items</h2>
                  <p className="mt-1 text-sm text-zinc-400">
                    Add quoted items for this tender using the modal. Price / Unit is used as the starting last quoted price during negotiation.
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={openAddLineItemModal}
                className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl border border-zinc-700 bg-zinc-800 px-4 py-2.5 text-sm font-semibold text-zinc-200 transition hover:border-emerald-500 hover:bg-emerald-500/10 hover:text-emerald-400"
              >
                <CirclePlus size={16} />
                Add Line Item
              </button>
            </div>

            {lineItems.length === 0 ? (
              <p className="mt-5 rounded-xl border border-dashed border-zinc-800 px-4 py-6 text-center text-sm text-zinc-500">
                No line items added yet. Click &ldquo;Add Line Item&rdquo; to add one.
              </p>
            ) : (
              <div className="mt-5 overflow-x-auto rounded-xl border border-zinc-800 bg-zinc-950">
                <table className="w-full min-w-[680px] text-left text-sm">
                  <thead className="border-b border-zinc-800 bg-zinc-900/60 text-[11px] font-semibold uppercase tracking-[0.08em] text-zinc-500">
                    <tr>
                      <th className="px-4 py-3">Item Code</th>
                      <th className="px-4 py-3">Item Name &amp; Desc</th>
                      <th className="px-4 py-3">HSN</th>
                      <th className="px-4 py-3">UOM</th>
                      <th className="px-4 py-3 text-right">Qty</th>
                      <th className="px-4 py-3 text-right">Price / Unit (₹)</th>
                      <th className="px-4 py-3 text-right">Total (₹)</th>
                      <th className="px-4 py-3 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-zinc-800/80">
                    {lineItems.map((item) => {
                      const total = Number(item.quantity) * Number(item.price);
                      return (
                        <tr
                          key={item.id}
                          className="transition hover:bg-zinc-900/50"
                        >
                          <td className="px-4 py-3 font-mono text-xs text-emerald-400">
                            {item.itemCode}
                          </td>
                          <td className="px-4 py-3">
                            <p className="font-medium text-zinc-200">
                              {item.name}
                            </p>
                            {item.description && (
                              <p className="mt-0.5 max-w-[220px] truncate text-xs text-zinc-500">
                                {item.description}
                              </p>
                            )}
                          </td>
                          <td className="px-4 py-3 text-xs text-zinc-400">
                            {item.hsnCode || "—"}
                          </td>
                          <td className="px-4 py-3 text-xs text-zinc-400">
                            {item.uom || "—"}
                          </td>
                          <td className="px-4 py-3 text-right tabular-nums text-zinc-300">
                            {item.quantity}
                          </td>
                          <td className="px-4 py-3 text-right tabular-nums text-zinc-300">
                            {Number(item.price).toLocaleString("en-IN")}
                          </td>
                          <td className="px-4 py-3 text-right font-medium tabular-nums text-zinc-100">
                            {total.toLocaleString("en-IN")}
                          </td>
                          <td className="px-4 py-3 text-right">
                            <div className="inline-flex items-center gap-1">
                              <button
                                type="button"
                                onClick={() => openEditLineItemModal(item)}
                                aria-label={`Edit ${item.name}`}
                                className="rounded-lg p-1.5 text-zinc-400 transition hover:bg-zinc-800 hover:text-emerald-400"
                              >
                                <Pencil size={14} />
                              </button>
                              <button
                                type="button"
                                onClick={() => removeLineItem(item.id)}
                                aria-label={`Remove ${item.name}`}
                                className="rounded-lg p-1.5 text-zinc-400 transition hover:bg-rose-500/10 hover:text-rose-500"
                              >
                                <Trash2 size={14} />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </section>

          {/* 4. ADDITIONAL ATTRIBUTES */}
          <section className="rounded-2xl border border-zinc-800 bg-zinc-900 p-5 shadow-lg shadow-black/20 sm:p-7">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-start gap-3">
                <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-zinc-800 text-zinc-300">
                  <Settings2 size={18} />
                </span>
                <div>
                  <h2 className="font-semibold text-zinc-100">
                    Custom Metadata (Others)
                  </h2>
                  <p className="mt-1 text-sm text-zinc-400">
                    Add custom key-value pairs (e.g. Estimated Value, Portal Link).
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={addAttribute}
                className="inline-flex items-center justify-center gap-2 rounded-xl border border-zinc-700 bg-zinc-800 px-4 py-2.5 text-sm font-semibold text-zinc-200 transition hover:border-emerald-500 hover:bg-emerald-500/10 hover:text-emerald-400"
              >
                <CirclePlus size={16} />
                Add Field
              </button>
            </div>

            {extraAttributes.length > 0 ? (
              <div className="mt-5 space-y-3">
                {extraAttributes.map((attribute) => (
                  <div
                    key={attribute.id}
                    className="grid gap-3 rounded-xl border border-zinc-800 bg-zinc-950 p-3 sm:grid-cols-[1fr_1.4fr_auto] sm:items-end"
                  >
                    <div>
                      <FieldLabel htmlFor={`attr-name-${attribute.id}`}>
                        Attribute Name
                      </FieldLabel>
                      <TextInput
                        id={`attr-name-${attribute.id}`}
                        value={attribute.name}
                        onChange={(e) =>
                          updateAttribute(attribute.id, "name", e.target.value)
                        }
                        placeholder="e.g. Estimated Budget"
                      />
                    </div>

                    <div>
                      <FieldLabel htmlFor={`attr-value-${attribute.id}`}>
                        Value
                      </FieldLabel>
                      <TextInput
                        id={`attr-value-${attribute.id}`}
                        value={attribute.value}
                        onChange={(e) =>
                          updateAttribute(attribute.id, "value", e.target.value)
                        }
                        placeholder="e.g. ₹50,00,000"
                      />
                    </div>

                    <button
                      type="button"
                      onClick={() => removeAttribute(attribute.id)}
                      className="grid h-11 w-11 place-items-center rounded-xl text-zinc-500 transition hover:bg-rose-500/10 hover:text-rose-500"
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                ))}
              </div>
            ) : (
              <p className="mt-5 rounded-xl border border-dashed border-zinc-800 px-4 py-5 text-center text-sm text-zinc-500">
                No custom metadata added.
              </p>
            )}
          </section>

          {/* 5. DOCUMENTS (FILE UPLOAD) */}
          <section className="rounded-2xl border border-zinc-800 bg-zinc-900 p-5 shadow-lg shadow-black/20 sm:p-7">
            <div className="mb-6 flex items-start gap-3 border-b border-zinc-800 pb-5">
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-zinc-800 text-zinc-300">
                <FileUp size={18} />
              </span>
              <div>
                <h2 className="font-semibold text-zinc-100">Documents</h2>
                <p className="mt-1 text-sm text-zinc-400">
                  Upload tender specifications, BOQs, or reference files.
                </p>
              </div>
            </div>

            <div>
              <FieldLabel>Tender Attachments</FieldLabel>

              <div className="mt-3 flex flex-wrap items-center gap-3">
                <NamedMultiUpload
                  icon={CirclePlus}
                  iconSize={16}
                  label={tenderDocs.length > 0 ? "Add More" : "Browse Files"}
                  accept=".pdf,.doc,.docx,.jpg,.png"
                  onChange={handleFileChange}
                  title="Name tender attachments"
                  buttonClassName="inline-flex items-center justify-center gap-2 rounded-xl border border-dashed border-emerald-500/30 bg-emerald-500/10 px-5 py-3 text-sm font-semibold text-emerald-500 transition hover:border-emerald-500/50 hover:bg-emerald-500/20"
                />

                {tenderDocs.length > 0 && (
                  <span className="text-xs text-emerald-400">
                    {tenderDocs.length} file(s) selected
                  </span>
                )}

                {tenderDocs.map((file, index) => (
                  <div
                    key={`${file.name}-${index}`}
                    className="flex items-center gap-2.5 rounded-xl border border-zinc-700 bg-zinc-950/50 px-3 py-2 shadow-sm transition-all"
                  >
                    <FileUp size={15} className="shrink-0 text-zinc-500" />
                    <div className="flex flex-col justify-center">
                      <span className="max-w-[160px] truncate text-xs font-medium text-zinc-200">
                        {file.name}
                      </span>
                      <span className="text-[10px] text-zinc-500">
                        {(file.size / 1024 / 1024).toFixed(2)} MB
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => removeFile(index)}
                      className="ml-1 shrink-0 rounded-md p-1 text-zinc-500 transition-colors hover:bg-rose-500/10 hover:text-rose-500"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                ))}
              </div>

              <p className="mt-4 text-xs leading-relaxed text-zinc-500">
                You can select multiple files from different directories. Max 10MB per file. Allowed formats: PDF, DOC, DOCX, JPG, PNG.
              </p>
            </div>
          </section>

          {/* ERRORS & FEEDBACK */}
          {error && (
            <div className="rounded-xl border border-rose-900/50 bg-rose-500/10 px-4 py-3 text-sm text-rose-400">
              {error}
            </div>
          )}

          {saved && (
            <div className="rounded-xl border border-emerald-900/50 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-400">
              Tender created successfully. Redirecting to overview…
            </div>
          )}

          {/* ACTION BAR */}
          <div className="sticky bottom-3 z-10 flex flex-col-reverse gap-3 rounded-2xl border border-zinc-800 bg-zinc-900/90 p-3 shadow-2xl backdrop-blur-md sm:flex-row sm:items-center sm:justify-between sm:px-5">
            <p className="px-1 text-xs text-zinc-500">
              Connected to local tender registry.
            </p>

            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => navigate("/sales")}
                className="flex-1 rounded-xl px-4 py-3 text-sm font-semibold text-zinc-400 transition hover:bg-zinc-800 hover:text-zinc-200 sm:flex-none"
              >
                Cancel
              </button>

              <button
                type="submit"
                disabled={saved || isSubmitting}
                className="flex-1 rounded-xl bg-emerald-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-emerald-500 disabled:opacity-50 sm:flex-none"
              >
                <Check size={15} className="mr-1.5 inline" />
                {isSubmitting ? "Creating..." : "Save Tender"}
              </button>
            </div>
          </div>
        </form>

        <footer className="mt-8 border-t border-zinc-800 pt-5 text-xs text-zinc-500">
          Vikram Engineering · Tender desk
        </footer>
      </div>

      <LineItemModal
        open={isLineItemModalOpen}
        initialItem={editingLineItem}
        onClose={() => {
          setIsLineItemModalOpen(false);
          setEditingLineItem(null);
        }}
        onSave={handleSaveLineItem}
      />
    </main>
  );
}