
import React, { useCallback, useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import {
    ArrowLeft,
    Download,
    Pencil,
    RefreshCw,
    FileText,
    Eye,
    Paperclip,
    Building2,
    MapPin,
    Package,
    CalendarDays,
    Loader2,
    IndianRupee,
} from "lucide-react";

import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";

import {
    fetchGeneralPurchaseOrderDetails,
    fetchGeneralPurchaseOrderDocumentUrl,
} from "../../services/generalPurchaseOrderService.js";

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

const formatCurrency = (amount) => {
    return `₹${Number(amount || 0).toLocaleString("en-IN", {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
    })}`;
};

const getDocumentName = (document) => {
    return (
        document.originalName ||
        document.filename ||
        document.name ||
        "Document"
    );
};

const getDocumentSize = (bytes) => {
    if (!bytes) return "—";

    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
};

// ==================================================
// REUSABLE UI COMPONENTS
// ==================================================

const Section = ({ title, icon: Icon, children }) => (
    <section className="overflow-hidden rounded-xl border border-zinc-800 bg-zinc-900">
        <div className="flex items-center gap-2 border-b border-zinc-800 px-5 py-4">
            {Icon && <Icon size={17} className="text-emerald-400" />}

            <h2 className="font-semibold text-zinc-100">{title}</h2>
        </div>

        <div className="p-5">{children}</div>
    </section>
);

const InfoGrid = ({ data, columns = 2 }) => (
    <div
        className={`grid grid-cols-1 gap-x-8 gap-y-5 sm:grid-cols-2 ${columns === 3 ? "lg:grid-cols-3" : ""
            }`}
    >
        {data.map(([label, value]) => (
            <div key={label} className="min-w-0">
                <p className="mb-1 text-xs font-medium uppercase tracking-wide text-zinc-500">
                    {label}
                </p>

                <p className="break-words text-sm font-medium text-zinc-200">
                    {value || "—"}
                </p>
            </div>
        ))}
    </div>
);

const StatusBadge = ({ status }) => {
    const isCancelled = status === "Cancel";

    return (
        <span
            className={`rounded-full border px-3 py-1 text-xs font-semibold ${isCancelled
                ? "border-red-500/30 bg-red-500/10 text-red-400"
                : "border-emerald-500/30 bg-emerald-500/10 text-emerald-400"
                }`}
        >
            {status || "Placed"}
        </span>
    );
};

// ==================================================
// MAIN COMPONENT
// ==================================================

const GeneralPurchaseOrderDetails = () => {
    const { poId } = useParams();
  useEffect(() => {
    console.log("========== DETAILS PAGE MOUNTED ==========");
    console.log("PO ID from useParams:", poId);
    console.log("PO ID type:", typeof poId);
    console.log("Browser URL:", window.location.href);
    console.trace("DETAILS PAGE NAVIGATION TRACE");
    console.log("===========================================");
}, [poId]);
    const navigate = useNavigate();

    const [purchaseOrder, setPurchaseOrder] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [downloadingPdf, setDownloadingPdf] = useState(false);
    const [documentLoading, setDocumentLoading] = useState("");

    // ==================================================
    // FETCH PURCHASE ORDER
    // ==================================================




    const loadPurchaseOrder = useCallback(async () => {
        try {
            setLoading(true);
            setError("");

            console.log("========== PO ROUTE DEBUG ==========");
            console.log("Current URL:", window.location.pathname);
            console.log("PO ID:", poId);
            console.log("PO ID type:", typeof poId);
            console.log("====================================");

            // Validate MongoDB ObjectId
            if (
                typeof poId !== "string" 
               
            ) {
                throw new Error(
                    `Invalid Purchase Order ID in URL: ${String(poId)} ${typeof(poId)}`
                );
            }

            const data = await fetchGeneralPurchaseOrderDetails(poId);

            setPurchaseOrder(data);
        } catch (err) {
            console.error("Unable to fetch purchase order:", err);

            setError(
                err.response?.data?.message ||
                err.message ||
                "Unable to load purchase order."
            );
        } finally {
            setLoading(false);
        }
    }, [poId]);

    useEffect(() => {
        loadPurchaseOrder();
    }, [loadPurchaseOrder]);


    // ==================================================
    // DOCUMENT ACTION
    // ==================================================

    const handleDocumentAction = async (documentId, disposition) => {
        try {
            console.log("========== DOCUMENT ACTION DEBUG ==========");
            console.log("PO ID:", poId);
            console.log("PO ID type:", typeof poId);
            console.log("Document ID:", documentId);
            console.log("Disposition:", disposition);
            console.log("============================================");

            if (!poId || typeof poId !== "string" || !/^[a-fA-F0-9]{24}$/.test(poId)) {
                throw new Error("Invalid Purchase Order ID.");
            }

            if (!documentId) {
                throw new Error("Document ID is missing.");
            }

            setDocumentLoading(`${documentId}-${disposition}`);

            const result = await fetchGeneralPurchaseOrderDocumentUrl(
                poId,
                documentId,
                disposition
            );

            const url = result?.url || result?.data?.url;

            if (!url) {
                throw new Error("Document URL was not returned by the server.");
            }

            window.open(url, "_blank", "noopener,noreferrer");
        } catch (err) {
            console.error("Document action failed:", err);

            alert(
                err.response?.data?.message ||
                err.message ||
                "Unable to open document."
            );
        } finally {
            setDocumentLoading("");
        }
    };

    // ==================================================
    // GENERATE COMMERCIAL PURCHASE ORDER PDF
    // ==================================================

    const handleDownloadPDF = () => {
        if (!purchaseOrder) return;

        try {
            setDownloadingPdf(true);

            const po = purchaseOrder;
            const work = po.workDetails || {};
            const vendor = po.vendorDetails || {};
            const shipping = po.shippingDetails || {};
            const items = po.lineItems || [];

            const doc = new jsPDF({
                orientation: "portrait",
                unit: "mm",
                format: "a4",
                compress: true,
            });

            const pageWidth = doc.internal.pageSize.getWidth();
            const pageHeight = doc.internal.pageSize.getHeight();
            const margin = 8;
            const contentWidth = pageWidth - margin * 2;

            const textOrDash = (value) => {
                if (value === null || value === undefined || value === "") return "—";
                return String(value);
            };

            const fitText = (value, maxWidth, fontSize = 7) => {
                let text = textOrDash(value).replace(/\s+/g, " ");
                doc.setFontSize(fontSize);

                if (doc.getTextWidth(text) <= maxWidth) return text;

                while (text.length > 1 && doc.getTextWidth(`${text}…`) > maxWidth) {
                    text = text.slice(0, -1);
                }

                return `${text}…`;
            };

            const sectionBar = (title, x, y, width) => {
                doc.setFillColor(235, 242, 238);
                doc.rect(x, y, width, 5.5, "F");
                doc.setFont("helvetica", "bold");
                doc.setFontSize(7.2);
                doc.setTextColor(30, 85, 60);
                doc.text(title.toUpperCase(), x + 2, y + 3.8);
            };

            // --------------------------------------------------
            // HEADER: COMPANY NAME LEFT, PO DETAILS RIGHT
            // --------------------------------------------------

            doc.setTextColor(25, 65, 48);
            doc.setFont("helvetica", "bold");
            doc.setFontSize(16);
            doc.text("VIKRAM ENGINEERING", margin, 14);

            doc.setFont("helvetica", "normal");
            doc.setFontSize(7);
            doc.setTextColor(105, 105, 105);
            doc.text("PURCHASE ORDER", margin, 19);

            const metaX = 112;
            const metaValueX = pageWidth - margin;
            const metaRows = [
                ["PO NUMBER", po.purchaseOrderNumber],
                ["REFERENCE NUMBER", po.referenceNumber],
                ["DATE", formatDate(po.date)],
            ];

            metaRows.forEach(([label, value], index) => {
                const rowY = 9 + index * 5.2;
                doc.setFont("helvetica", "normal");
                doc.setFontSize(6.2);
                doc.setTextColor(115, 115, 115);
                doc.text(label, metaX, rowY);

                doc.setFont("helvetica", "bold");
                doc.setFontSize(7);
                doc.setTextColor(35, 35, 35);
                doc.text(fitText(value, 47, 7), metaValueX, rowY, { align: "right" });
            });

            doc.setDrawColor(30, 91, 65);
            doc.setLineWidth(0.55);
            doc.line(margin, 24, pageWidth - margin, 24);

            // --------------------------------------------------
            // WORK DETAILS: COMPACT THREE-COLUMN GRID
            // --------------------------------------------------

            let y = 27;
            sectionBar("Work Details", margin, y, contentWidth);
            y += 8;

            const drawGridFields = (entries, x, startY, width, columns, rowHeight = 8) => {
                const colWidth = width / columns;

                entries.forEach(([label, value], index) => {
                    const row = Math.floor(index / columns);
                    const col = index % columns;
                    const cellX = x + col * colWidth;
                    const cellY = startY + row * rowHeight;

                    doc.setFont("helvetica", "normal");
                    doc.setFontSize(5.8);
                    doc.setTextColor(115, 115, 115);
                    doc.text(String(label).toUpperCase(), cellX + 1, cellY);

                    doc.setFont("helvetica", "bold");
                    doc.setFontSize(6.7);
                    doc.setTextColor(40, 40, 40);
                    doc.text(
                        fitText(value, colWidth - 3, 6.7),
                        cellX + 1,
                        cellY + 3.8
                    );
                });

                return startY + Math.ceil(entries.length / columns) * rowHeight;
            };

            y = drawGridFields(
                [
                    ["Address", work.address],
                    ["Contact Number", work.contactNumber],
                    ["GSTIN", work.gstin],
                    ["Email", work.email],
                    ["MSME Number", work.msmeNumber],
                ],
                margin,
                y,
                contentWidth,
                3,
                8
            );

            // --------------------------------------------------
            // VENDOR DETAILS AND SHIP TO: TWO SIDE-BY-SIDE COLUMNS
            // --------------------------------------------------

            y += 1;
            const gap = 5;
            const panelWidth = (contentWidth - gap) / 2;
            const leftX = margin;
            const rightX = margin + panelWidth + gap;

            sectionBar("Vendor Details", leftX, y, panelWidth);
            sectionBar("Ship To", rightX, y, panelWidth);

            const panelY = y + 8;
            const vendorEndY = drawGridFields(
                [
                    ["Vendor Name", vendor.name],
                    ["GSTIN", vendor.gstin],
                    ["Address", vendor.address],
                    ["Email", vendor.email],
                    ["Phone", vendor.phoneNumber],
                ],
                leftX,
                panelY,
                panelWidth,
                2,
                8
            );

            const shippingEndY = drawGridFields(
                [
                    ["Name", shipping.name],
                    ["State", shipping.state],
                    ["Address", shipping.address],
                    ["State Code", shipping.stateCode],
                    ["GSTIN", shipping.gstin],
                    ["Email", shipping.email],
                    ["Phone", shipping.phoneNumber],
                ],
                rightX,
                panelY,
                panelWidth,
                2,
                8
            );

            y = Math.max(vendorEndY, shippingEndY) + 1.5;

            doc.setDrawColor(220, 225, 222);
            doc.setLineWidth(0.2);
            doc.line(margin, y, pageWidth - margin, y);
            y += 2;

            // --------------------------------------------------
            // LINE ITEMS: SMALL TYPE AND TIGHT CELL SPACING
            // --------------------------------------------------

            doc.setFont("helvetica", "bold");
            doc.setFontSize(7.2);
            doc.setTextColor(30, 85, 60);
            doc.text("LINE ITEMS", margin, y + 3.5);
            y += 5;

            const itemCount = items.length;
            const availableTableHeight = Math.max(18, pageHeight - y - 31);
            const targetRowHeight = itemCount
                ? Math.max(1.8, Math.min(3.2, availableTableHeight / (itemCount + 1)))
                : 3.2;
            const tableFontSize = Math.max(3.5, Math.min(6.3, targetRowHeight * 1.9));
            const cellPadding = Math.max(0.35, Math.min(1.1, targetRowHeight * 0.25));

            autoTable(doc, {
                startY: y,
                margin: {
                    left: margin,
                    right: margin,
                    bottom: 31,
                },
                head: [[
                    "Sl.",
                    "Item Code",
                    "Description",
                    "HSN",
                    "UOM",
                    "Qty",
                    "Rate",
                    "Amount",
                ]],
                body: items.map((item, index) => [
                    index + 1,
                    item.itemCode || "—",
                    item.name || item.description || "—",
                    item.hsnCode || "—",
                    item.uom || "—",
                    Number(item.quantity || 0).toFixed(2),
                    formatCurrency(item.rate),
                    formatCurrency(item.amount),
                ]),
                theme: "grid",
                pageBreak: "auto",
                rowPageBreak: "avoid",
                showHead: "everyPage",
                styles: {
                    font: "helvetica",
                    fontSize: tableFontSize,
                    cellPadding,
                    minCellHeight: targetRowHeight,
                    overflow: "ellipsize",
                    textColor: [45, 45, 45],
                    lineColor: [215, 220, 217],
                    lineWidth: 0.12,
                    valign: "middle",
                },
                headStyles: {
                    fillColor: [30, 91, 65],
                    textColor: [255, 255, 255],
                    fontStyle: "bold",
                    fontSize: Math.max(4.5, tableFontSize - 0.2),
                    cellPadding: Math.max(0.5, cellPadding),
                    halign: "center",
                },
                columnStyles: {
                    0: { cellWidth: 7, halign: "center" },
                    1: { cellWidth: 22 },
                    2: { cellWidth: "auto" },
                    3: { cellWidth: 15 },
                    4: { cellWidth: 12 },
                    5: { cellWidth: 13, halign: "right" },
                    6: { cellWidth: 25, halign: "right" },
                    7: { cellWidth: 27, halign: "right" },
                },
            });

            y = doc.lastAutoTable.finalY + 2;

            // --------------------------------------------------
            // GST AND TOTAL SUMMARY: COMPACT, RIGHT ALIGNED
            // --------------------------------------------------

            const summaryWidth = 78;
            const summaryX = pageWidth - margin - summaryWidth;
            const summaryRows = [
                ["Sub Total", formatCurrency(po.subTotal)],
                [`CGST (${Number(po.cgstPercentage || 0)}%)`, formatCurrency(po.cgstAmount)],
                [`SGST (${Number(po.sgstPercentage || 0)}%)`, formatCurrency(po.sgstAmount)],
            ];

            autoTable(doc, {
                startY: y,
                margin: { left: summaryX, right: margin, bottom: 8 },
                body: summaryRows,
                theme: "plain",
                styles: {
                    font: "helvetica",
                    fontSize: 7,
                    cellPadding: 1,
                    textColor: [55, 55, 55],
                },
                columnStyles: {
                    0: { cellWidth: 45 },
                    1: { cellWidth: 33, halign: "right", fontStyle: "bold" },
                },
            });

            y = doc.lastAutoTable.finalY + 1;

            doc.setFillColor(30, 91, 65);
            doc.roundedRect(summaryX, y, summaryWidth, 9, 1, 1, "F");
            doc.setFont("helvetica", "bold");
            doc.setFontSize(8);
            doc.setTextColor(255, 255, 255);
            doc.text("GRAND TOTAL", summaryX + 3, y + 5.8);
            doc.text(formatCurrency(po.totalAmount), pageWidth - margin - 3, y + 5.8, {
                align: "right",
            });

            // --------------------------------------------------
            // KEEP A SINGLE PAGE FOR NORMAL PURCHASE ORDERS
            // --------------------------------------------------

            const pageCount = doc.internal.getNumberOfPages();
            if (pageCount > 1) {
                console.warn(
                    `This Purchase Order contains ${items.length} line items and exceeds the available space for a single A4 page.`
                );
            }

            const fileName = `${po.purchaseOrderNumber || "Purchase-Order"}.pdf`;
            doc.save(fileName);
        } catch (err) {
            console.error("PDF generation failed:", err);
            alert("Unable to generate the purchase order PDF.");
        } finally {
            setDownloadingPdf(false);
        }
    };

    // ==================================================
    // LOADING
    // ==================================================

    if (loading) {
        return (
            <div className="flex min-h-[70vh] items-center justify-center bg-zinc-950 text-zinc-400">
                <Loader2 className="mr-3 animate-spin" size={22} />
                Loading purchase order...
            </div>
        );
    }

    // ==================================================
    // ERROR
    // ==================================================

    if (error || !purchaseOrder) {
        return (
            <div className="min-h-screen bg-zinc-950 p-6 text-zinc-100">
                <button
                    onClick={() => navigate(-1)}
                    className="mb-6 flex items-center gap-2 text-sm text-zinc-400 hover:text-white"
                >
                    <ArrowLeft size={16} />
                    Back
                </button>

                <div className="rounded-xl border border-red-500/20 bg-red-500/5 p-6">
                    <p className="font-medium text-red-400">
                        {error || "Purchase order not found."}
                    </p>

                    <button
                        onClick={loadPurchaseOrder}
                        className="mt-4 flex items-center gap-2 rounded-lg bg-zinc-800 px-4 py-2 text-sm hover:bg-zinc-700"
                    >
                        <RefreshCw size={15} />
                        Retry
                    </button>
                </div>
            </div>
        );
    }

    // ==================================================
    // DATA
    // ==================================================

    const po = purchaseOrder;

    const work = po.workDetails || {};
    const vendor = po.vendorDetails || {};
    const shipping = po.shippingDetails || {};
    const documents = po.docs || [];

    const lineItems = po.lineItems || [];

    return (
        <div className="min-h-screen bg-zinc-950 p-4 text-zinc-100 sm:p-6">
            <div className="mx-auto max-w-7xl space-y-6">

                {/* ==========================================
            HEADER
        ========================================== */}

                <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
                    <div>
                        <button
                            onClick={() =>
                                navigate("/operations/purchase/general-purchase-orders")
                            }
                            className="mb-4 flex items-center gap-2 text-sm text-zinc-400 transition hover:text-emerald-400"
                        >
                            <ArrowLeft size={16} />
                            Back to Purchase Orders
                        </button>

                        <div className="flex flex-wrap items-center gap-3">
                            <h1 className="text-2xl font-semibold">
                                Purchase Order Details
                            </h1>

                            <StatusBadge status={po.status} />
                        </div>

                        <p className="mt-2 text-sm text-zinc-500">
                            PO Number:{" "}
                            <span className="font-medium text-zinc-300">
                                {po.purchaseOrderNumber}
                            </span>
                        </p>
                    </div>

                    <div className="flex flex-wrap gap-2">
                        <button
                            onClick={loadPurchaseOrder}
                            className="flex items-center gap-2 rounded-lg border border-zinc-700 bg-zinc-900 px-4 py-2.5 text-sm text-zinc-300 transition hover:bg-zinc-800"
                        >
                            <RefreshCw size={15} />
                            Refresh
                        </button>

                        <button
                            onClick={() =>
                                navigate(
                                    `/operations/purchase/general-purchase-orders/${po._id}/edit`
                                )
                            }
                            className="flex items-center gap-2 rounded-lg border border-zinc-700 bg-zinc-900 px-4 py-2.5 text-sm text-zinc-300 transition hover:bg-zinc-800"
                        >
                            <Pencil size={15} />
                            Edit
                        </button>

                        <button
                            onClick={handleDownloadPDF}
                            disabled={downloadingPdf}
                            className="flex items-center gap-2 rounded-lg bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-emerald-500 disabled:cursor-not-allowed disabled:opacity-60"
                        >
                            {downloadingPdf ? (
                                <Loader2 size={16} className="animate-spin" />
                            ) : (
                                <Download size={16} />
                            )}

                            Download PDF
                        </button>
                    </div>
                </div>

                {/* ==========================================
            PURCHASE ORDER SUMMARY
        ========================================== */}

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                    <div className="rounded-xl border border-zinc-800 bg-zinc-900 p-5">
                        <div className="mb-3 flex items-center justify-between">
                            <p className="text-sm text-zinc-500">PO Number</p>
                            <FileText size={18} className="text-emerald-400" />
                        </div>

                        <p className="break-all text-lg font-semibold">
                            {po.purchaseOrderNumber}
                        </p>
                    </div>

                    <div className="rounded-xl border border-zinc-800 bg-zinc-900 p-5">
                        <div className="mb-3 flex items-center justify-between">
                            <p className="text-sm text-zinc-500">PO Date</p>
                            <CalendarDays size={18} className="text-emerald-400" />
                        </div>

                        <p className="text-lg font-semibold">
                            {formatDate(po.date)}
                        </p>
                    </div>

                    <div className="rounded-xl border border-zinc-800 bg-zinc-900 p-5">
                        <div className="mb-3 flex items-center justify-between">
                            <p className="text-sm text-zinc-500">Total Items</p>
                            <Package size={18} className="text-emerald-400" />
                        </div>

                        <p className="text-lg font-semibold">
                            {lineItems.length}
                        </p>
                    </div>

                    <div className="rounded-xl border border-zinc-800 bg-zinc-900 p-5">
                        <div className="mb-3 flex items-center justify-between">
                            <p className="text-sm text-zinc-500">Grand Total</p>
                            <IndianRupee size={18} className="text-emerald-400" />
                        </div>

                        <p className="text-lg font-semibold text-emerald-400">
                            {formatCurrency(po.totalAmount)}
                        </p>
                    </div>
                </div>

                {/* ==========================================
            BASIC INFORMATION
        ========================================== */}

                <Section title="Purchase Order Information" icon={FileText}>
                    <InfoGrid
                        data={[
                            ["Purchase Order Number", po.purchaseOrderNumber],
                            ["Date", formatDate(po.date)],
                            ["Reference Number", po.referenceNumber],
                            ["Status", po.status || "Placed"],
                        ]}
                    />
                </Section>

                {/* ==========================================
            WORK DETAILS
        ========================================== */}

                <Section title="Work Details" icon={Building2}>
                    <InfoGrid
                        columns={3}
                        data={[
                            ["Address", work.address],
                            ["Contact Number", work.contactNumber],
                            ["GSTIN Number", work.gstin],
                            ["Email Address", work.email],
                            ["MSME Number", work.msmeNumber],
                        ]}
                    />
                </Section>

                {/* ==========================================
            VENDOR DETAILS
        ========================================== */}

                <Section title="Vendor Details" icon={Building2}>
                    <InfoGrid
                        columns={3}
                        data={[
                            ["Vendor Name", vendor.name],
                            ["Address", vendor.address],
                            ["GSTIN Number", vendor.gstin],
                            ["Email Address", vendor.email],
                            ["Phone Number", vendor.phoneNumber],
                        ]}
                    />
                </Section>

                {/* ==========================================
            SHIPPING DETAILS
        ========================================== */}

                <Section title="Shipping Details" icon={MapPin}>
                    <InfoGrid
                        columns={3}
                        data={[
                            ["Shipping Name", shipping.name],
                            ["Address", shipping.address],
                            ["State", shipping.state],
                            ["State Code", shipping.stateCode],
                            ["GSTIN Number", shipping.gstin],
                            ["Email Address", shipping.email],
                            ["Phone Number", shipping.phoneNumber],
                        ]}
                    />
                </Section>

                {/* ==========================================
            LINE ITEMS
        ========================================== */}

                <Section title="Line Item Details" icon={Package}>
                    <div className="overflow-x-auto">
                        <table className="w-full min-w-[850px] text-left text-sm">
                            <thead>
                                <tr className="border-b border-zinc-800 text-xs uppercase tracking-wide text-zinc-500">
                                    <th className="px-4 py-3">Sl. No.</th>
                                    <th className="px-4 py-3">Item Code</th>
                                    <th className="px-4 py-3">Item Name</th>
                                    <th className="px-4 py-3">HSN Code</th>
                                    <th className="px-4 py-3">UOM</th>
                                    <th className="px-4 py-3 text-right">Quantity</th>
                                    <th className="px-4 py-3 text-right">Rate</th>
                                    <th className="px-4 py-3 text-right">Amount</th>
                                </tr>
                            </thead>

                            <tbody>
                                {lineItems.map((item, index) => (
                                    <tr
                                        key={item.lineItem?._id || item.lineItem || index}
                                        className="border-b border-zinc-800/70 transition hover:bg-zinc-800/30"
                                    >
                                        <td className="px-4 py-4 text-zinc-500">
                                            {index + 1}
                                        </td>

                                        <td className="px-4 py-4 font-medium text-zinc-300">
                                            {item.itemCode || "—"}
                                        </td>

                                        <td className="px-4 py-4">
                                            <p className="font-medium text-zinc-200">
                                                {item.name || "—"}
                                            </p>

                                            {item.description && (
                                                <p className="mt-1 max-w-xs text-xs text-zinc-500">
                                                    {item.description}
                                                </p>
                                            )}
                                        </td>

                                        <td className="px-4 py-4 text-zinc-400">
                                            {item.hsnCode || "—"}
                                        </td>

                                        <td className="px-4 py-4 text-zinc-400">
                                            {item.uom || "—"}
                                        </td>

                                        <td className="px-4 py-4 text-right tabular-nums">
                                            {Number(item.quantity || 0).toFixed(2)}
                                        </td>

                                        <td className="px-4 py-4 text-right tabular-nums">
                                            {formatCurrency(item.rate)}
                                        </td>

                                        <td className="px-4 py-4 text-right font-semibold tabular-nums text-zinc-200">
                                            {formatCurrency(item.amount)}
                                        </td>
                                    </tr>
                                ))}

                                {lineItems.length === 0 && (
                                    <tr>
                                        <td
                                            colSpan="8"
                                            className="px-4 py-10 text-center text-zinc-500"
                                        >
                                            No line items found.
                                        </td>
                                    </tr>
                                )}
                            </tbody>
                        </table>
                    </div>

                    {/* TOTAL SUMMARY */}

                    <div className="mt-6 flex justify-end">
                        <div className="w-full max-w-sm space-y-3 rounded-lg border border-zinc-800 bg-zinc-950 p-5">
                            <div className="flex justify-between text-sm">
                                <span className="text-zinc-500">Sub Total</span>
                                <span className="font-medium">
                                    {formatCurrency(po.subTotal)}
                                </span>
                            </div>

                            <div className="flex justify-between text-sm">
                                <span className="text-zinc-500">
                                    CGST ({Number(po.cgstPercentage || 0)}%)
                                </span>
                                <span className="font-medium">
                                    {formatCurrency(po.cgstAmount)}
                                </span>
                            </div>

                            <div className="flex justify-between text-sm">
                                <span className="text-zinc-500">
                                    SGST ({Number(po.sgstPercentage || 0)}%)
                                </span>
                                <span className="font-medium">
                                    {formatCurrency(po.sgstAmount)}
                                </span>
                            </div>

                            <div className="border-t border-zinc-800 pt-3">
                                <div className="flex items-center justify-between">
                                    <span className="font-semibold text-zinc-200">
                                        Grand Total
                                    </span>

                                    <span className="text-xl font-bold text-emerald-400">
                                        {formatCurrency(po.totalAmount)}
                                    </span>
                                </div>
                            </div>
                        </div>
                    </div>
                </Section>

                {/* ==========================================
            TERMS AND CONDITIONS
        ========================================== */}

                <Section title="Terms and Conditions" icon={FileText}>
                    {po.termsAndConditions ? (
                        <p className="whitespace-pre-wrap text-sm leading-7 text-zinc-300">
                            {po.termsAndConditions}
                        </p>
                    ) : (
                        <p className="text-sm text-zinc-500">
                            No terms and conditions have been specified.
                        </p>
                    )}
                </Section>

                {/* ==========================================
            ATTACHED DOCUMENTS
        ========================================== */}

                <Section title="Attached Documents" icon={Paperclip}>
                    {documents.length > 0 ? (
                        <div className="space-y-3">
                            {documents.map((document) => (
                                <div
                                    key={document._id}
                                    className="flex flex-col justify-between gap-3 rounded-lg border border-zinc-800 bg-zinc-950 p-4 sm:flex-row sm:items-center"
                                >
                                    <div className="flex min-w-0 items-center gap-3">
                                        <div className="rounded-lg bg-emerald-500/10 p-3">
                                            <FileText
                                                size={19}
                                                className="text-emerald-400"
                                            />
                                        </div>

                                        <div className="min-w-0">
                                            <p className="truncate text-sm font-medium text-zinc-200">
                                                {getDocumentName(document)}
                                            </p>

                                            <p className="mt-1 text-xs text-zinc-500">
                                                {getDocumentSize(document.size)}
                                            </p>
                                        </div>
                                    </div>

                                    <div className="flex gap-2">
                                        <button
                                            disabled={!!documentLoading}
                                            onClick={() => {
                                                console.log("VIEW DOCUMENT BUTTON CLICKED");
                                                console.log("Document:", document);
                                                console.log("PO ID:", poId);

                                                handleDocumentAction(document._id, "inline");
                                            }}
                                            className="flex items-center gap-2 rounded-lg border border-zinc-700 px-3 py-2 text-xs text-zinc-300 hover:bg-zinc-800 disabled:opacity-50"
                                        >
                                            {documentLoading === `${document._id}-inline` ? (
                                                <Loader2 size={14} className="animate-spin" />
                                            ) : (
                                                <Eye size={14} />
                                            )}
                                            View
                                        </button>

                                        <button
                                            disabled={!!documentLoading}
                                            onClick={() =>
                                                handleDocumentAction(document._id, "attachment")
                                            }
                                            className="flex items-center gap-2 rounded-lg border border-zinc-700 px-3 py-2 text-xs text-zinc-300 hover:bg-zinc-800 disabled:opacity-50"
                                        >
                                            {documentLoading === `${document._id}-attachment` ? (
                                                <Loader2 size={14} className="animate-spin" />
                                            ) : (
                                                <Download size={14} />
                                            )}
                                            Download
                                        </button>
                                    </div>
                                </div>
                            ))}
                        </div>
                    ) : (
                        <div className="py-8 text-center">
                            <Paperclip
                                size={25}
                                className="mx-auto mb-3 text-zinc-600"
                            />

                            <p className="text-sm text-zinc-500">
                                No documents attached to this purchase order.
                            </p>
                        </div>
                    )}
                </Section>
            </div>
        </div>
    );
};

export default GeneralPurchaseOrderDetails;
