
import operationsApi from "../api/operations_Api.js";

// ==================================================
// HELPER: VALIDATE AND EXTRACT PURCHASE ORDER ID
// ==================================================

const getValidPurchaseOrderId = (value, fieldName = "Purchase Order ID") => {
  let id = value;

  if (value && typeof value === "object") {
    id = value._id || value.id || value.purchaseOrderId;

    // Support ObjectId-like values without accepting plain objects.
    if (
      !id &&
      typeof value.toHexString === "function"
    ) {
      id = value.toHexString();
    }
  }

  if (typeof id !== "string" || !id.trim()) {
    console.error(`Invalid ${fieldName} received:`, value);
    throw new Error(`Invalid ${fieldName}. Expected a valid ID string.`);
  }

  id = id.trim();

  if (id === "[object Object]") {
    console.error(`Object was passed instead of ${fieldName}:`, value);
    throw new Error(`Invalid ${fieldName}. Received an object instead of an ID.`);
  }

  return id;
};

// ==================================================
// CREATE GENERAL PURCHASE ORDER
// ==================================================

export const createGeneralPurchaseOrder = async (purchaseOrderData) => {
  const response = await operationsApi.post(
    "/general-purchase-orders",
    purchaseOrderData,
    {
      headers: {
        "Content-Type": "multipart/form-data",
      },
    }
  );

  if (!response.data.success) {
    throw new Error(
      response.data.message || "Unable to create Purchase Order."
    );
  }

  return response.data.data;
};

// ==================================================
// FETCH ALL GENERAL PURCHASE ORDERS
// ==================================================

export const fetchAllGeneralPurchaseOrders = async () => {
  const response = await operationsApi.get(
    "/general-purchase-orders"
  );

  if (!response.data.success) {
    throw new Error(
      response.data.message || "Unable to fetch Purchase Orders."
    );
  }

  return response.data.data || [];
};

// ==================================================
// FETCH GENERAL PURCHASE ORDER DETAILS
// ==================================================

export const fetchGeneralPurchaseOrderDetails = async (purchaseOrderId) => {
  console.log("Raw Purchase Order ID received by service:", purchaseOrderId);
  console.trace("fetchGeneralPurchaseOrderDetails caller");

  const id = getValidPurchaseOrderId(purchaseOrderId);

  console.log("Validated Purchase Order ID:", id);

  const response = await operationsApi.get(
    `/general-purchase-orders/${encodeURIComponent(id)}`
  );

  if (!response.data.success) {
    throw new Error(
      response.data.message || "Unable to fetch Purchase Order details."
    );
  }

  return response.data.data;
};

// ==================================================
// UPDATE GENERAL PURCHASE ORDER
// ==================================================

export const updateGeneralPurchaseOrder = async (
  purchaseOrderId,
  updatedData
) => {
  const id = getValidPurchaseOrderId(purchaseOrderId);

  const response = await operationsApi.put(
    `/general-purchase-orders/${encodeURIComponent(id)}`,
    updatedData,
    {
      headers: {
        "Content-Type": "multipart/form-data",
      },
    }
  );

  if (!response.data.success) {
    throw new Error(
      response.data.message || "Unable to update Purchase Order."
    );
  }

  return response.data.data;
};

// ==================================================
// DELETE GENERAL PURCHASE ORDER
// ==================================================

export const deleteGeneralPurchaseOrder = async (purchaseOrderId) => {
  const id = getValidPurchaseOrderId(purchaseOrderId);

  const response = await operationsApi.delete(
    `/general-purchase-orders/${encodeURIComponent(id)}`
  );

  if (!response.data.success) {
    throw new Error(
      response.data.message || "Unable to delete Purchase Order."
    );
  }

  return response.data;
};

// ==================================================
// FETCH PURCHASE ORDER DOCUMENT URL
// disposition = "inline" | "attachment"
// ==================================================

export const fetchGeneralPurchaseOrderDocumentUrl = async (
  purchaseOrderId,
  documentId,
  disposition = "inline"
) => {
  const poId = getValidPurchaseOrderId(
    purchaseOrderId,
    "Purchase Order ID"
  );

  const docId = getValidPurchaseOrderId(
    documentId,
    "Document ID"
  );

  const response = await operationsApi.get(
    `/general-purchase-orders/${encodeURIComponent(poId)}/documents/${encodeURIComponent(docId)}`,
    {
      params: { disposition },
    }
  );

  if (!response.data.success) {
    throw new Error(
      response.data.message || "Unable to fetch document."
    );
  }

  return response.data.data;
};

// ==================================================
// DELETE PURCHASE ORDER DOCUMENT
// ==================================================

export const deleteGeneralPurchaseOrderDocument = async (
  purchaseOrderId,
  documentId
) => {
  const poId = getValidPurchaseOrderId(
    purchaseOrderId,
    "Purchase Order ID"
  );

  const docId = getValidPurchaseOrderId(
    documentId,
    "Document ID"
  );

  const response = await operationsApi.delete(
    `/general-purchase-orders/${encodeURIComponent(poId)}/documents/${encodeURIComponent(docId)}`
  );

  if (!response.data.success) {
    throw new Error(
      response.data.message || "Unable to delete document."
    );
  }

  return response.data;
};
