

import { Routes, Route, Navigate } from "react-router-dom";

// ==================================================
// PURCHASE HUB
// ==================================================
import PurchaseHub from "./PurchaseHub";

// ==================================================
// VENDOR MANAGEMENT
// ==================================================
import VendorDirectory from "./VendorDirectory";
import VendorDetails from "./VendorDetails";

// ==================================================
// LINE ITEM MANAGEMENT
// ==================================================
import LineItemDirectory from "./LineItemDirectory";

// ==================================================
// GENERAL PURCHASE ORDER MANAGEMENT
// ==================================================
import GeneralPurchaseOrderDirectory from "./GeneralPurchaseOrderDirectory";
import GeneralPurchaseOrderDetails from "./GeneralPurchaseOrderDetails";
import EditGeneralPurchaseOrder from "./EditGeneralPurchaseOrder";

// ==================================================
// PURCHASE BILL MANAGEMENT
// ==================================================
import CreatePurchaseBill from "./CreatePurchaseBill";
import CreateGeneralPurchaseBill from "./CreateGeneralPurchaseBill";
import GeneralPurchaseBillDirectory from "./GeneralPurchaseBillDirectory";
import ProjectPurchaseDirectory from "./ProjectPurchaseDirectory";

// ==================================================
// PURCHASE ROUTES
// ==================================================
export default function PurchaseRoutes() {
  return (
    <Routes>

      {/* ==================================================
          PURCHASE HUB
      ================================================== */}
      <Route index element={<PurchaseHub />} />


      {/* ==================================================
          VENDOR MANAGEMENT ROUTES
      ================================================== */}
      <Route
        path="vendors"
        element={<VendorDirectory />}
      />

      <Route
        path="vendors/:vendorId"
        element={<VendorDetails />}
      />


      {/* ==================================================
          LINE ITEM MANAGEMENT ROUTES
      ================================================== */}
      <Route
        path="line-items"
        element={<LineItemDirectory />}
      />


      {/* ==================================================
          GENERAL PURCHASE ORDER ROUTES
      ================================================== */}
      <Route
        path="general-purchase-orders"
        element={<GeneralPurchaseOrderDirectory />}
      />

      <Route
        path="general-purchase-orders/:poId"
        element={<GeneralPurchaseOrderDetails />}
      />

      <Route
        path="general-purchase-orders/:poId/edit"
        element={<EditGeneralPurchaseOrder />}
      />


      {/* ==================================================
          PROJECT PURCHASE ORDER ROUTES
      ================================================== */}
      {/* Add Project Purchase Directory, Create PO and View PO routes here */}

      <Route
  path="project-purchase"
  element={<ProjectPurchaseDirectory />}
/>


      {/* ==================================================
          PURCHASE BILL ROUTES
      ================================================== */}
      <Route
        path="create-bill"
        element={<CreatePurchaseBill />}
      />


      {/* ==================================================
          GENERAL PURCHASE BILL ROUTES
      ================================================== */}
      <Route
        path="general-bills"
        element={<GeneralPurchaseBillDirectory />}
      />

      <Route
        path="general-bills/create"
        element={<CreateGeneralPurchaseBill />}
      />


      {/* ==================================================
          PROJECT PURCHASE BILL ROUTES (FUTURE)
      ================================================== */}
      {/* <Route path="project-bills" element={<ProjectPurchaseBillDirectory />} /> */}
      {/* <Route path="project-bills/create" element={<CreateProjectPurchaseBill />} /> */}


      {/* ==================================================
          FALLBACK ROUTE
      ================================================== */}
      <Route
        path="*"
        element={<Navigate to="/operations/purchase" replace />}
      />

    </Routes>
  );
}

