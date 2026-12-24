
import { Routes, Route, Navigate } from "react-router-dom";

import PurchaseHub from "./PurchaseHub";

import VendorDirectory from "./VendorDirectory";
import VendorDetails from "./VendorDetails";
import LineItemDirectory from "./LineItemDirectory";
import CreatePurchaseBill from "./CreatePurchaseBill";
import CreateGeneralPurchaseBill from "./CreateGeneralPurchaseBill";
import GeneralPurchaseBillDirectory from "./GeneralPurchaseBillDirectory";
import GeneralPurchaseOrderDirectory from "./GeneralPurchaseOrderDirectory";
import GeneralPurchaseOrderDetails from "./GeneralPurchaseOrderDetails";
import EditGeneralPurchaseOrder from "./EditGeneralPurchaseOrder";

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
      {/* General Purchase Order Routes */}
      <Route
        path="general-purchase-orders"
        element={<GeneralPurchaseOrderDirectory />}
      />

      <Route
        path="general-purchase-orders/:poId/edit"
        element={<EditGeneralPurchaseOrder />}
      />

      <Route
        path="general-purchase-orders/:poId"
        element={<GeneralPurchaseOrderDetails />}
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
