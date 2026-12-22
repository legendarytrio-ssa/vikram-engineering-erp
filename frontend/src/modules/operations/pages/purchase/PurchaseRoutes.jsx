
import { Routes, Route, Navigate } from "react-router-dom";

import PurchaseHub from "./PurchaseHub";
import ProjectPurchaseDashboard from "./ProjectPurchaseDashboard";
import EditPurchaseOrder from "./EditPurchaseOrder";
import VendorDirectory from "./VendorDirectory";
import VendorDetails from "./VendorDetails";
import LineItemDirectory from "./LineItemDirectory";

export default function PurchaseRoutes() {
  return (
    <Routes>
      <Route index element={<PurchaseHub />} />

      {/* VENDOR ROUTES */}
      <Route
        path="vendors"
        element={<VendorDirectory />}
      />

      <Route
        path="vendors/:vendorId"
        element={<VendorDetails />}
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

      {/* FALLBACK */}
      <Route
        path="*"
        element={<Navigate to="/operations/purchase" replace />}
      />

      <Route
        path="line-items"
        element={<LineItemDirectory />}
      />
    </Routes>
  );
}
