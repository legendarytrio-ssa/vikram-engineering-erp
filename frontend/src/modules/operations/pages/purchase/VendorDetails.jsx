
import { useCallback, useEffect, useState } from "react";
import {
  ArrowLeft,
  BriefcaseBusiness,
  IndianRupee,
  Loader2,
  RefreshCw,
  Store,
  FileDown,
  Pencil,
  X,
  Building2,
  Mail,
  Phone,
  MapPin,
  FileText,
} from "lucide-react";
import { useNavigate, useParams } from "react-router-dom";

import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";

import {
  fetchVendorDetails,
  updateVendorTotalOrderBooked,
  updateVendorDetails,
} from "../../services/vendorService.js";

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

const formatPdfAmount = (amount = 0) => {
  return Number(amount || 0).toLocaleString("en-IN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
};

const formatIndianDate = (date) => {
  if (!date) return "-";

  return new Date(date).toLocaleDateString("en-IN", {
    timeZone: "Asia/Kolkata",
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });
};

const emptyVendorForm = {
  name: "",
  description: "",
  email: "",
  phoneNumber: "",
  state: "",
  stateCode: "",
  gstin: "",
  address: "",
};

// ==================================================
// VENDOR DETAILS PAGE
// ==================================================

export default function VendorDetails() {
  const { vendorId } = useParams();
  const navigate = useNavigate();

  const [vendor, setVendor] = useState(null);
  const [ledgerData, setLedgerData] = useState(null);

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");

  // EDIT ORDER BOOKED
  const [showOrderModal, setShowOrderModal] = useState(false);
  const [orderAmount, setOrderAmount] = useState("");
  const [savingOrder, setSavingOrder] = useState(false);
  const [orderError, setOrderError] = useState("");

  // EDIT VENDOR DETAILS
  const [showVendorModal, setShowVendorModal] = useState(false);
  const [vendorForm, setVendorForm] = useState(emptyVendorForm);
  const [savingVendor, setSavingVendor] = useState(false);
  const [vendorError, setVendorError] = useState("");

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
        setError(err.message || "Unable to fetch vendor details.");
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
  // OPEN EDIT ORDER MODAL
  // ==================================================

  const openOrderModal = () => {
    setOrderAmount(String(vendor.totalOrderBooked ?? 0));
    setOrderError("");
    setShowOrderModal(true);
  };

  // ==================================================
  // UPDATE TOTAL ORDER BOOKED
  // ==================================================

  const handleUpdateOrderBooked = async (e) => {
    e.preventDefault();

    const amount = Number(orderAmount);

    if (
      orderAmount.trim() === "" ||
      !Number.isFinite(amount) ||
      amount < 0
    ) {
      setOrderError("Enter a valid non-negative amount.");
      return;
    }

    try {
      setSavingOrder(true);
      setOrderError("");

      const result = await updateVendorTotalOrderBooked(
        vendorId,
        amount
      );

      setVendor((prev) => ({
        ...prev,
        totalOrderBooked: result.totalOrderBooked,
      }));

      setShowOrderModal(false);
    } catch (err) {
      setOrderError(
        err.message || "Unable to update total order booked."
      );
    } finally {
      setSavingOrder(false);
    }
  };

  // ==================================================
  // OPEN EDIT VENDOR DETAILS MODAL
  // ==================================================

  const openVendorModal = () => {
    setVendorForm({
      name: vendor.name || "",
      description: vendor.description || "",
      email: vendor.email || "",
      phoneNumber: vendor.phoneNumber || "",
      state: vendor.state || "",
      stateCode: vendor.stateCode || "",
      gstin: vendor.gstin || "",
      address: vendor.address || "",
    });

    setVendorError("");
    setShowVendorModal(true);
  };

  // ==================================================
  // HANDLE VENDOR FORM CHANGE
  // ==================================================

  const handleVendorFormChange = (e) => {
    const { name, value } = e.target;

    setVendorForm((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  // ==================================================
  // UPDATE VENDOR DETAILS
  // ==================================================

  const handleUpdateVendorDetails = async (e) => {
    e.preventDefault();

    if (!vendorForm.name.trim()) {
      setVendorError("Vendor name is required.");
      return;
    }

    try {
      setSavingVendor(true);
      setVendorError("");

      const updatedVendor = await updateVendorDetails(
        vendorId,
        {
          ...vendorForm,
          name: vendorForm.name.trim(),
          description: vendorForm.description.trim(),
          email: vendorForm.email.trim(),
          phoneNumber: vendorForm.phoneNumber.trim(),
          state: vendorForm.state.trim(),
          stateCode: vendorForm.stateCode.trim(),
          gstin: vendorForm.gstin.trim().toUpperCase(),
          address: vendorForm.address.trim(),
        }
      );

      setVendor((prev) => ({
        ...prev,
        ...updatedVendor,
      }));

      setShowVendorModal(false);
    } catch (err) {
      setVendorError(
        err.message || "Unable to update vendor details."
      );
    } finally {
      setSavingVendor(false);
    }
  };

  // ==================================================
  // DOWNLOAD VENDOR LEDGER PDF
  // ==================================================

  const handleDownloadPDF = () => {
    if (!vendor) return;

    const entries = ledgerData?.entries || [];

    const doc = new jsPDF({
      orientation: "portrait",
      unit: "mm",
      format: "a4",
    });

    const pageWidth = doc.internal.pageSize.getWidth();

    // HEADER
    doc.setFillColor(16, 185, 129);
    doc.rect(14, 12, pageWidth - 28, 1.5, "F");

    doc.setFont("helvetica", "bold");
    doc.setFontSize(20);
    doc.setTextColor(24, 24, 27);
    doc.text("Bikram-Engineering", 14, 23);

    doc.setFont("helvetica", "normal");
    doc.setFontSize(9);
    doc.setTextColor(113, 113, 122);

    doc.text(
      `Statement Date: ${formatIndianDate(new Date())}`,
      pageWidth - 14,
      23,
      { align: "right" }
    );

    // STATEMENT TITLE
    doc.setFont("helvetica", "bold");
    doc.setFontSize(12);
    doc.setTextColor(39, 39, 42);
    doc.text("Vendor Statement", 14, 34);

    // VENDOR NAME
    doc.setFont("helvetica", "bold");
    doc.setFontSize(10);
    doc.setTextColor(39, 39, 42);
    doc.text(`Vendor: ${vendor.name || "-"}`, 14, 42);

    // VENDOR CONTACT DETAILS
    let detailsY = 49;

    doc.setFont("helvetica", "normal");
    doc.setFontSize(8.5);
    doc.setTextColor(82, 82, 91);

    const vendorDetails = [
      vendor.description
        ? `Description: ${vendor.description}`
        : null,
      vendor.email
        ? `Email: ${vendor.email}`
        : null,
      vendor.phoneNumber
        ? `Phone: ${vendor.phoneNumber}`
        : null,
      vendor.address
        ? `Address: ${vendor.address}`
        : null,
      vendor.state
        ? `State: ${vendor.state}`
        : null,
      vendor.stateCode
        ? `State Code: ${vendor.stateCode}`
        : null,
      vendor.gstin
        ? `GSTIN: ${vendor.gstin}`
        : null,
    ].filter(Boolean);

    vendorDetails.forEach((detail) => {
      const lines = doc.splitTextToSize(
        detail,
        pageWidth - 28
      );

      doc.text(lines, 14, detailsY);
      detailsY += lines.length * 4.2;
    });

    // SUMMARY BOX
    const summaryY = Math.max(53, detailsY + 4);

    doc.setDrawColor(212, 212, 216);
    doc.setFillColor(250, 250, 250);

    doc.roundedRect(
      14,
      summaryY,
      pageWidth - 28,
      25,
      2,
      2,
      "FD"
    );

    const summaryItems = [
      {
        label: "Total Orders Booked",
        value: formatPdfAmount(vendor.totalOrderBooked),
      },
      {
        label: "Total Payment Paid",
        value: formatPdfAmount(vendor.totalPaymentPaid),
      },
      {
        label: "Total Payment Due",
        value: formatPdfAmount(vendor.totalPaymentDue),
      },
    ];

    const columnWidth = (pageWidth - 28) / 3;

    summaryItems.forEach((item, index) => {
      const x = 18 + index * columnWidth;

      doc.setFont("helvetica", "normal");
      doc.setFontSize(8);
      doc.setTextColor(113, 113, 122);
      doc.text(item.label, x, summaryY + 9);

      doc.setFont("helvetica", "bold");
      doc.setFontSize(10);
      doc.setTextColor(39, 39, 42);
      doc.text(item.value, x, summaryY + 17);
    });

    // LEDGER TABLE
    const tableBody = entries.map((entry, index) => [
      entry.slNo || index + 1,
      formatIndianDate(entry.date),
      entry.billOrChequeNo || "-",
      Number(entry.debit)
        ? formatPdfAmount(entry.debit)
        : "-",
      Number(entry.credit)
        ? formatPdfAmount(entry.credit)
        : "-",
      formatPdfAmount(entry.balance),
    ]);

    autoTable(doc, {
      startY: summaryY + 33,

      head: [[
        "Sl. No.",
        "Date",
        "Bill / Cheque No.",
        "Debit (Rs.)",
        "Credit (Rs.)",
        "Balance (Rs.)",
      ]],

      body: tableBody,

      theme: "grid",

      styles: {
        font: "helvetica",
        fontSize: 8,
        cellPadding: 2.5,
        textColor: [63, 63, 70],
        lineColor: [228, 228, 231],
        lineWidth: 0.2,
      },

      headStyles: {
        fillColor: [24, 24, 27],
        textColor: [255, 255, 255],
        fontStyle: "bold",
      },

      alternateRowStyles: {
        fillColor: [250, 250, 250],
      },

      columnStyles: {
        0: { cellWidth: 13, halign: "center" },
        1: { cellWidth: 25 },
        2: { cellWidth: 40 },
        3: { halign: "right" },
        4: { halign: "right" },
        5: { halign: "right" },
      },

      didDrawPage: () => {
        const pageHeight = doc.internal.pageSize.getHeight();

        doc.setDrawColor(228, 228, 231);
        doc.line(
          14,
          pageHeight - 15,
          pageWidth - 14,
          pageHeight - 15
        );

        doc.setFont("helvetica", "normal");
        doc.setFontSize(8);
        doc.setTextColor(113, 113, 122);

        doc.text(
          "Bikram-Engineering | Vendor Master Ledger",
          14,
          pageHeight - 9
        );

        doc.text(
          `Page ${doc.internal.getNumberOfPages()}`,
          pageWidth - 14,
          pageHeight - 9,
          { align: "right" }
        );
      },
    });

    const safeFileName = (vendor.name || "Vendor")
      .replace(/[^a-z0-9]/gi, "_")
      .replace(/_+/g, "_");

    doc.save(`Bikram-Engineering_${safeFileName}_Ledger.pdf`);
  };

  // ==================================================
  // LOADING STATE
  // ==================================================

  if (loading) {
    return (
      <div className="min-h-screen bg-zinc-950 p-8 text-zinc-100">
        <div className="flex min-h-[50vh] items-center justify-center gap-3 text-zinc-400">
          <Loader2
            size={22}
            className="animate-spin text-emerald-400"
          />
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
          onClick={() => navigate("/operations/purchase/vendors")}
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
      editable: true,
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
            onClick={() => navigate("/operations/purchase/vendors")}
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

        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={openVendorModal}
            className="flex items-center gap-2 rounded-lg border border-zinc-700 bg-zinc-900 px-3 py-2 text-sm font-medium text-zinc-300 transition hover:border-emerald-500/40 hover:bg-emerald-500/10 hover:text-emerald-400"
          >
            <Pencil size={15} />
            Edit Vendor
          </button>

          <button
            onClick={handleDownloadPDF}
            className="flex items-center gap-2 rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 text-sm font-medium text-emerald-400 transition hover:bg-emerald-500/20"
          >
            <FileDown size={16} />
            Download PDF
          </button>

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
      </div>

      {/* VENDOR INFORMATION */}
      <div className="rounded-xl border border-zinc-800 bg-zinc-900 p-5">
        <div className="mb-4 flex items-center gap-2">
          <Building2 size={17} className="text-emerald-400" />
          <h2 className="text-base font-semibold text-white">
            Vendor Information
          </h2>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <div>
            <p className="text-xs text-zinc-500">Email</p>
            <p className="mt-1 flex items-center gap-2 text-sm text-zinc-200">
              <Mail size={14} className="text-zinc-500" />
              {vendor.email || "-"}
            </p>
          </div>

          <div>
            <p className="text-xs text-zinc-500">Phone Number</p>
            <p className="mt-1 flex items-center gap-2 text-sm text-zinc-200">
              <Phone size={14} className="text-zinc-500" />
              {vendor.phoneNumber || "-"}
            </p>
          </div>

          <div>
            <p className="text-xs text-zinc-500">GSTIN</p>
            <p className="mt-1 flex items-center gap-2 text-sm text-zinc-200">
              <FileText size={14} className="text-zinc-500" />
              {vendor.gstin || "-"}
            </p>
          </div>

          <div>
            <p className="text-xs text-zinc-500">State</p>
            <p className="mt-1 text-sm text-zinc-200">
              {vendor.state || "-"}
            </p>
          </div>

          <div>
            <p className="text-xs text-zinc-500">State Code</p>
            <p className="mt-1 text-sm text-zinc-200">
              {vendor.stateCode || "-"}
            </p>
          </div>

          <div>
            <p className="text-xs text-zinc-500">Address</p>
            <p className="mt-1 flex items-center gap-2 text-sm text-zinc-200">
              <MapPin size={14} className="shrink-0 text-zinc-500" />
              {vendor.address || "-"}
            </p>
          </div>
        </div>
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
                  <Icon size={17} className="text-emerald-400" />
                </div>
              </div>

              <div className="mt-4 flex items-center gap-3">
                <p className="text-xl font-semibold text-zinc-100">
                  {card.value}
                </p>

                {card.editable && (
                  <button
                    type="button"
                    onClick={openOrderModal}
                    title="Edit total orders booked"
                    className="rounded-md border border-zinc-700 bg-zinc-800 p-1.5 text-zinc-400 transition hover:border-emerald-500/40 hover:bg-emerald-500/10 hover:text-emerald-400"
                  >
                    <Pencil size={14} />
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* MASTER LEDGER SECTION */}
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-zinc-800 pb-4">
          <div>
            <h2 className="text-lg font-semibold text-white">
              Master Ledger
            </h2>

            <p className="mt-1 text-sm text-zinc-400">
              Transaction history and running account balance for this vendor.
            </p>
          </div>
        </div>

        <MasterLedger
          vendorId={vendor._id}
          onLedgerDataChange={setLedgerData}
        />
      </div>

      {/* EDIT VENDOR DETAILS MODAL */}
      {showVendorModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/70 p-4 backdrop-blur-sm"
          onMouseDown={(e) => {
            if (
              e.target === e.currentTarget &&
              !savingVendor
            ) {
              setShowVendorModal(false);
            }
          }}
        >
          <div className="my-auto w-full max-w-2xl rounded-xl border border-zinc-800 bg-zinc-900 shadow-2xl">

            <div className="flex items-center justify-between border-b border-zinc-800 px-5 py-4">
              <div>
                <h2 className="text-base font-semibold text-white">
                  Edit Vendor Details
                </h2>
                <p className="mt-1 text-xs text-zinc-400">
                  Update vendor contact and registration information.
                </p>
              </div>

              <button
                type="button"
                onClick={() => setShowVendorModal(false)}
                disabled={savingVendor}
                className="rounded-lg p-2 text-zinc-400 transition hover:bg-zinc-800 hover:text-white disabled:opacity-50"
              >
                <X size={18} />
              </button>
            </div>

            <form
              onSubmit={handleUpdateVendorDetails}
              className="space-y-5 p-5"
            >
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">

                {/* VENDOR NAME */}
                <div className="sm:col-span-2">
                  <label className="mb-2 block text-sm font-medium text-zinc-300">
                    Vendor Name *
                  </label>

                  <input
                    type="text"
                    name="name"
                    value={vendorForm.name}
                    onChange={handleVendorFormChange}
                    required
                    disabled={savingVendor}
                    className="w-full rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2.5 text-sm text-white outline-none transition focus:border-emerald-500"
                    placeholder="Enter vendor name"
                  />
                </div>

                {/* DESCRIPTION */}
                <div className="sm:col-span-2">
                  <label className="mb-2 block text-sm font-medium text-zinc-300">
                    Description
                  </label>

                  <textarea
                    name="description"
                    value={vendorForm.description}
                    onChange={handleVendorFormChange}
                    rows={2}
                    disabled={savingVendor}
                    className="w-full resize-none rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2.5 text-sm text-white outline-none transition focus:border-emerald-500"
                    placeholder="Enter vendor description"
                  />
                </div>

                {/* EMAIL */}
                <div>
                  <label className="mb-2 block text-sm font-medium text-zinc-300">
                    Email
                  </label>

                  <input
                    type="email"
                    name="email"
                    value={vendorForm.email}
                    onChange={handleVendorFormChange}
                    disabled={savingVendor}
                    className="w-full rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2.5 text-sm text-white outline-none transition focus:border-emerald-500"
                    placeholder="vendor@example.com"
                  />
                </div>

                {/* PHONE */}
                <div>
                  <label className="mb-2 block text-sm font-medium text-zinc-300">
                    Phone Number
                  </label>

                  <input
                    type="tel"
                    name="phoneNumber"
                    value={vendorForm.phoneNumber}
                    onChange={handleVendorFormChange}
                    disabled={savingVendor}
                    className="w-full rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2.5 text-sm text-white outline-none transition focus:border-emerald-500"
                    placeholder="Enter phone number"
                  />
                </div>

                {/* STATE */}
                <div>
                  <label className="mb-2 block text-sm font-medium text-zinc-300">
                    State
                  </label>

                  <input
                    type="text"
                    name="state"
                    value={vendorForm.state}
                    onChange={handleVendorFormChange}
                    disabled={savingVendor}
                    className="w-full rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2.5 text-sm text-white outline-none transition focus:border-emerald-500"
                    placeholder="Enter state"
                  />
                </div>

                {/* STATE CODE */}
                <div>
                  <label className="mb-2 block text-sm font-medium text-zinc-300">
                    State Code
                  </label>

                  <input
                    type="text"
                    name="stateCode"
                    value={vendorForm.stateCode}
                    onChange={handleVendorFormChange}
                    disabled={savingVendor}
                    className="w-full rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2.5 text-sm text-white outline-none transition focus:border-emerald-500"
                    placeholder="Enter state code"
                  />
                </div>

                {/* GSTIN */}
                <div className="sm:col-span-2">
                  <label className="mb-2 block text-sm font-medium text-zinc-300">
                    GSTIN Number
                  </label>

                  <input
                    type="text"
                    name="gstin"
                    value={vendorForm.gstin}
                    onChange={handleVendorFormChange}
                    disabled={savingVendor}
                    maxLength={15}
                    className="w-full rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2.5 text-sm uppercase text-white outline-none transition focus:border-emerald-500"
                    placeholder="Enter GSTIN"
                  />
                </div>

                {/* ADDRESS */}
                <div className="sm:col-span-2">
                  <label className="mb-2 block text-sm font-medium text-zinc-300">
                    Address
                  </label>

                  <textarea
                    name="address"
                    value={vendorForm.address}
                    onChange={handleVendorFormChange}
                    rows={3}
                    disabled={savingVendor}
                    className="w-full resize-none rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2.5 text-sm text-white outline-none transition focus:border-emerald-500"
                    placeholder="Enter complete vendor address"
                  />
                </div>
              </div>

              {vendorError && (
                <p className="rounded-lg border border-red-500/20 bg-red-500/10 px-3 py-2 text-sm text-red-400">
                  {vendorError}
                </p>
              )}

              <div className="flex justify-end gap-3 border-t border-zinc-800 pt-4">
                <button
                  type="button"
                  onClick={() => setShowVendorModal(false)}
                  disabled={savingVendor}
                  className="rounded-lg border border-zinc-700 bg-zinc-800 px-4 py-2 text-sm text-zinc-300 transition hover:bg-zinc-700 disabled:opacity-50"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={savingVendor}
                  className="flex items-center gap-2 rounded-lg bg-emerald-500 px-4 py-2 text-sm font-medium text-zinc-950 transition hover:bg-emerald-400 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {savingVendor && (
                    <Loader2
                      size={15}
                      className="animate-spin"
                    />
                  )}

                  {savingVendor ? "Saving..." : "Save Details"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* EDIT TOTAL ORDER BOOKED MODAL */}
      {showOrderModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm"
          onMouseDown={(e) => {
            if (
              e.target === e.currentTarget &&
              !savingOrder
            ) {
              setShowOrderModal(false);
            }
          }}
        >
          <div className="w-full max-w-md rounded-xl border border-zinc-800 bg-zinc-900 shadow-2xl">
            <div className="flex items-center justify-between border-b border-zinc-800 px-5 py-4">
              <div>
                <h2 className="text-base font-semibold text-white">
                  Edit Total Orders Booked
                </h2>

                <p className="mt-1 text-xs text-zinc-400">
                  Update the total order value for {vendor.name}.
                </p>
              </div>

              <button
                type="button"
                onClick={() => setShowOrderModal(false)}
                disabled={savingOrder}
                className="rounded-lg p-2 text-zinc-400 transition hover:bg-zinc-800 hover:text-white disabled:opacity-50"
              >
                <X size={18} />
              </button>
            </div>

            <form
              onSubmit={handleUpdateOrderBooked}
              className="space-y-5 p-5"
            >
              <div>
                <label className="mb-2 block text-sm font-medium text-zinc-300">
                  Total Orders Booked (₹)
                </label>

                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={orderAmount}
                  onChange={(e) => setOrderAmount(e.target.value)}
                  placeholder="Enter total order value"
                  disabled={savingOrder}
                  autoFocus
                  className="w-full rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2.5 text-sm text-white outline-none transition placeholder:text-zinc-600 focus:border-emerald-500"
                />
              </div>

              {orderError && (
                <p className="rounded-lg border border-red-500/20 bg-red-500/10 px-3 py-2 text-sm text-red-400">
                  {orderError}
                </p>
              )}

              <div className="flex justify-end gap-3 border-t border-zinc-800 pt-4">
                <button
                  type="button"
                  onClick={() => setShowOrderModal(false)}
                  disabled={savingOrder}
                  className="rounded-lg border border-zinc-700 bg-zinc-800 px-4 py-2 text-sm text-zinc-300 transition hover:bg-zinc-700 disabled:opacity-50"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={savingOrder}
                  className="flex items-center gap-2 rounded-lg bg-emerald-500 px-4 py-2 text-sm font-medium text-zinc-950 transition hover:bg-emerald-400 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {savingOrder && (
                    <Loader2
                      size={15}
                      className="animate-spin"
                    />
                  )}

                  {savingOrder ? "Saving..." : "Save Changes"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
