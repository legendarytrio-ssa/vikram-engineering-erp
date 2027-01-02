const formatDateDMY = (value) => {
  if (!value) return "—";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "—";
  const dd = String(d.getDate()).padStart(2, "0");
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const yyyy = d.getFullYear();
  return `${dd}.${mm}.${yyyy}`;
};

const splitRupeesPaise = (value) => {
  const num = Number(value);
  if (!Number.isFinite(num)) return { rs: "0", p: "00" };
  const [rs, p] = num.toFixed(2).split(".");
  return {
    rs: Number(rs).toLocaleString("en-IN"),
    p: p || "00",
  };
};

const escapeHtml = (str = "") =>
  String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");

export function printTenderPdf(tender, options = {}) {
  if (!tender) return;

  const {
    companyName = "BIKRAM ENGINEERING",
    companyTagline = "ENGINEERS, FABRICATORS, CONTRACTORS & GENERAL ORDER SUPPLIERS",
    companyCert = "AN ISO 9001: 2015 CERTIFIED COMPANY",
    companyAddress = "HOWRAH, WEST BENGAL",
    companyPhone = "—",
    companyEmail = "—",
    companyGstin = "—",
    companyMsme = "—",
    logoUrl = `${window.location.origin}/Bikram_Engineering_ERP_Origin_logo.png`,
  } = options;

  const clientName = tender.client?.name || tender.client?.companyName || "—";
  const clientPhone = tender.client?.contactNo || "—";
  const clientCeo = tender.client?.organisationCEO || "—";
  const tenderDate = formatDateDMY(tender.createdAt);
  const enquiryNo = tender.clientEnquiryNo || "........................";
  const lineItems = Array.isArray(tender.lineItems) ? tender.lineItems : [];

  const grandTotal = lineItems.reduce(
    (sum, item) => sum + Number(item.quantity || 0) * Number(item.price || 0),
    0
  );
  const totalParts = splitRupeesPaise(grandTotal);

  const rowsHtml =
    lineItems.length === 0
      ? `<tr><td colspan="8" style="text-align:center; padding:18px; color:#555;">No line items recorded.</td></tr>`
      : lineItems
          .map((item, idx) => {
            const qty = Number(item.quantity || 0);
            const rate = Number(item.price || 0);
            const amount = qty * rate;
            const rateParts = splitRupeesPaise(rate);
            const amountParts = splitRupeesPaise(amount);

            return `
              <tr>
                <td class="center">${idx + 1}</td>
                <td><strong>${escapeHtml(item.name || "Untitled item")}</strong></td>
                <td class="center">${escapeHtml(item.quantity ?? 0)} ${escapeHtml(item.uom || "")}</td>
                <td class="right">${rateParts.rs}</td>
                <td class="center">${rateParts.p}</td>
                <td class="center">${item.uom ? `PER ${escapeHtml(item.uom.toUpperCase())}` : "—"}</td>
                <td class="right">${amountParts.rs}</td>
                <td class="center">${amountParts.p}</td>
              </tr>
            `;
          })
          .join("");

  const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <style>
    @page {
      size: A4;
      margin: 0;
    }
    * { box-sizing: border-box; }
    body {
      font-family: "Times New Roman", Georgia, serif;
      color: #111;
      margin: 0;
      padding: 14mm;
      font-size: 12px;
      line-height: 1.45;
    }
    .doc { width: 100%; }
    .doc-title {
      text-align: center;
      font-size: 18px;
      font-weight: bold;
      letter-spacing: 2px;
      text-decoration: underline;
      margin-bottom: 10px;
    }
    .meta-row {
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
      margin-bottom: 10px;
      font-size: 12px;
    }
    .meta-left { font-weight: bold; }
    .meta-right { text-align: right; }
    .company-block {
      border-top: 2px solid #111;
      border-bottom: 2px solid #111;
      padding: 10px 0 8px;
      margin: 10px 0 12px;
    }
    .company-header {
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 14px;
      margin-bottom: 6px;
    }
    .company-logo {
      height: 58px;
      width: auto;
      object-fit: contain;
      flex-shrink: 0;
    }
    .company-title-group {
      text-align: center;
    }
    .company-name {
      font-size: 24px;
      font-weight: bold;
      letter-spacing: 1px;
      margin: 0;
    }
    .company-cert {
      font-size: 10.5px;
      font-weight: bold;
      letter-spacing: 0.6px;
      margin: 2px 0;
    }
    .company-tag {
      font-size: 11px;
      font-weight: bold;
      margin: 2px 0 0;
    }
    .company-footer-row {
      display: flex;
      justify-content: space-between;
      font-size: 10.5px;
      text-align: left;
      padding-top: 4px;
      border-top: 1px solid #999;
    }
    .client-box {
      margin: 8px 0 12px;
      font-size: 12.5px;
    }
    .client-box div { margin-bottom: 2px; }
    .intro {
      margin: 10px 0 12px;
      text-align: justify;
    }
    table {
      width: 100%;
      border-collapse: collapse;
      margin-top: 6px;
      font-size: 11.5px;
    }
    th, td {
      border: 1px solid #111;
      padding: 6px 7px;
      vertical-align: top;
    }
    th {
      background: #f3f4f6;
      text-transform: uppercase;
      font-size: 10.5px;
      letter-spacing: 0.3px;
    }
    .center { text-align: center; }
    .right { text-align: right; }
    .total-row td {
      font-weight: bold;
      background: #fafafa;
    }
    .closing {
      margin: 14px 0 18px;
    }
    .bottom-grid {
      display: flex;
      justify-content: space-between;
      align-items: flex-end;
      gap: 24px;
      margin-top: 10px;
    }
    .terms {
      width: 65%;
      font-size: 11px;
      line-height: 1.5;
    }
    .terms h4 {
      margin: 0 0 4px;
      text-decoration: underline;
      font-size: 11.5px;
    }
    .sign {
      width: 30%;
      text-align: center;
      font-size: 12px;
    }
    .sign-line {
      margin-top: 46px;
      border-top: 1px solid #111;
      padding-top: 4px;
      font-weight: bold;
    }
    @media print {
      .no-print { display: none; }
    }
  </style>
</head>
<body>
  <div class="doc">
    <div class="doc-title">QUOTATION</div>

    <div class="meta-row">
      <div class="meta-left">
        <div>QUOTATION / TENDER NO: ${escapeHtml(tender.code || "—")}</div>
        <div>ENQUIRY NO: ${escapeHtml(enquiryNo)}</div>
      </div>
      <div class="meta-right">
        <div><strong>DATE:</strong> ${escapeHtml(tenderDate)}</div>
        <div><strong>Phone:</strong> ${escapeHtml(companyPhone)}</div>
        <div><strong>Email:</strong> ${escapeHtml(companyEmail)}</div>
      </div>
    </div>

    <div class="company-block">
      <div class="company-header">
        <img
          src="${escapeHtml(logoUrl)}"
          alt="Bikram Engineering Logo"
          class="company-logo"
        />
        <div class="company-title-group">
          <p class="company-name">${escapeHtml(companyName)}</p>
          <p class="company-cert">${escapeHtml(companyCert)}</p>
          <p class="company-tag">${escapeHtml(companyTagline)}</p>
        </div>
      </div>
      <div class="company-footer-row">
        <div><strong>OFFICE &amp; WORKS:</strong> ${escapeHtml(companyAddress)}</div>
        <div style="text-align:right;">
          <div><strong>GSTIN NO:</strong> ${escapeHtml(companyGstin)}</div>
          <div><strong>MSME NO:</strong> ${escapeHtml(companyMsme)}</div>
        </div>
      </div>
    </div>

    <div class="client-box">
      <div><strong>Client:</strong> ${escapeHtml(clientName)}</div>
      <div><strong>CEO:</strong> ${escapeHtml(clientCeo)}</div>
      <div><strong>Client Phone:</strong> ${escapeHtml(clientPhone)}</div>
      <div><strong>Enquiry Title:</strong> ${escapeHtml(tender.title || "Untitled Tender")}</div>
    </div>

    <div class="intro">
      Dear Sir,<br />
      &nbsp;&nbsp;&nbsp;&nbsp;With reference to your Enquiry No. <strong>${escapeHtml(enquiryNo)}</strong>
      dated <strong>${escapeHtml(tenderDate)}</strong>, we have the pleasure to submit our lowest price
      as per the under-noted description and Terms &amp; Conditions.
    </div>

    <table>
      <thead>
        <tr>
          <th rowspan="2" style="width:7%;">SL. NO.</th>
          <th rowspan="2" style="width:36%;">DESCRIPTION</th>
          <th rowspan="2" style="width:12%;">QUANTITY</th>
          <th colspan="2" style="width:16%;">RATE</th>
          <th rowspan="2" style="width:11%;">UNIT</th>
          <th colspan="2" style="width:18%;">TOTAL AMOUNT</th>
        </tr>
        <tr>
          <th style="width:11%;">RS.</th>
          <th style="width:5%;">P.</th>
          <th style="width:13%;">RS.</th>
          <th style="width:5%;">P.</th>
        </tr>
      </thead>
      <tbody>
        ${rowsHtml}
        <tr class="total-row">
          <td></td>
          <td class="center">GRAND TOTAL</td>
          <td></td>
          <td></td>
          <td></td>
          <td></td>
          <td class="right">${totalParts.rs}</td>
          <td class="center">${totalParts.p}</td>
        </tr>
      </tbody>
    </table>

    <div class="closing">
      We hope you will favour us with your valued order at your earliest convenience. Should you require any further clarification, please do not hesitate to contact us.
    </div>

    <div class="bottom-grid">
      <div class="terms">
        <h4>TERMS &amp; CONDITIONS:</h4>
        <div><strong>Delivery:</strong> WITHIN 45-60 DAYS AFTER RECEIVING OF ORDER</div>
        <div><strong>Inspection:</strong> AT OUR WORKSHOP / CONSIGNEE STORES</div>
        <div><strong>Payment:</strong> AS PER YOUR ORDER TERMS, NOT EXCEEDING 45 DAYS FROM ACCEPTANCE</div>
        <div><strong>Taxes:</strong> EXCLUDING GST @ 18%</div>
        <div><strong>Freight Charges:</strong> INCLUSIVE (Up to Door Delivery)</div>
      </div>

      <div class="sign">
        <div>Yours faithfully,</div>
        <div style="font-weight:bold; margin-top:4px;">For ${escapeHtml(companyName)}</div>
        <div class="sign-line">Authorised Signatory</div>
      </div>
    </div>
  </div>

  <script>
    (function () {
      const img = document.querySelector(".company-logo");
      const doPrint = () => {
        window.focus();
        window.print();
      };
      if (img && !img.complete) {
        img.addEventListener("load", doPrint, { once: true });
        img.addEventListener("error", doPrint, { once: true });
      } else {
        window.addEventListener("load", doPrint, { once: true });
      }
    })();
  </script>
</body>
</html>`;

  const printWindow = window.open("", "_blank", "width=900,height=700");
  if (!printWindow) {
    window.alert("Popup blocked. Please allow popups to print the PDF.");
    return;
  }

  printWindow.document.open();
  printWindow.document.write(html);
  printWindow.document.close();
}