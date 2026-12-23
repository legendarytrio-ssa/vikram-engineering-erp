
import { Routes, Route, Navigate } from "react-router-dom";

import PurchaseHub from "./PurchaseHub";
import ProjectPurchaseDashboard from "./ProjectPurchaseDashboard";
import EditPurchaseOrder from "./EditPurchaseOrder";
import VendorDirectory from "./VendorDirectory";
import VendorDetails from "./VendorDetails";
import LineItemDirectory from "./LineItemDirectory";
import CreatePurchaseBill from "./CreatePurchaseBill";
import CreateGeneralPurchaseBill from "./CreateGeneralPurchaseBill";
import GeneralPurchaseBillDirectory from "./GeneralPurchaseBillDirectory";

export default function PurchaseRoutes() {
  return (
    <Routes>
      <Route index element={<PurchaseHub />} />

      {/* VENDOR ROUTES */}
      <Route path="vendors" element={<VendorDirectory />} />

      <Route
        path="vendors/:vendorId"
        element={<VendorDetails />}
      />

      {/* LINE ITEM ROUTES */}
      <Route
        path="line-items"
        element={<LineItemDirectory />}
      />

      {/* PROJECT PURCHASE ROUTES */}
      <Route
        path="projects/:projectId/purchase-orders/new"
        element={<ProjectPurchaseDashboard />}
      />

      <Route
        path="projects/:projectId/purchase-orders/:poId/edit"
        element={<EditPurchaseOrder />}
      />

      {/* PURCHASE BILL ROUTES */}
      <Route
        path="create-bill"
        element={<CreatePurchaseBill />}
      />

      {/* FUTURE PROJECT BILL ROUTES */}
      {/* <Route path="project-bills" element={<ProjectPurchaseBillDirectory />} /> */}
      {/* <Route path="project-bills/create" element={<CreateProjectPurchaseBill />} /> */}

      {/* FUTURE GENERAL BILL ROUTES */}
      <Route path="general-bills" element={<GeneralPurchaseBillDirectory />} />
      <Route path="general-bills/create" element={<CreateGeneralPurchaseBill />} />

      {/* FALLBACK */}
      <Route
        path="*"
        element={<Navigate to="/operations/purchase" replace />}
      />
    </Routes>
  );
}
