
import operationsApi from "../api/operations_Api.js";

// ==================================================
// CREATE GENERAL PURCHASE BILL
// ==================================================

export const createGeneralPurchaseBill = async (billData) => {
  const response = await operationsApi.post(
    "/general-purchase-bills",
    billData
  );

  if (!response.data.success) {
    throw new Error(
      response.data.message || "Unable to create purchase bill."
    );
  }

  return response.data.data;
};

// ==================================================
// FETCH ALL GENERAL PURCHASE BILLS
// ==================================================

export const fetchAllGeneralPurchaseBills = async () => {
  const response = await operationsApi.get(
    "/general-purchase-bills"
  );

  if (!response.data.success) {
    throw new Error(
      response.data.message || "Unable to fetch purchase bills."
    );
  }

  return response.data.data || [];
};

// ==================================================
// FETCH GENERAL PURCHASE BILL DETAILS
// ==================================================

export const fetchGeneralPurchaseBillDetails = async (billId) => {
  const response = await operationsApi.get(
    `/general-purchase-bills/${billId}`
  );

  if (!response.data.success) {
    throw new Error(
      response.data.message || "Unable to fetch purchase bill details."
    );
  }

  return response.data.data;
};

// ==================================================
// UPDATE GENERAL PURCHASE BILL
// ==================================================

export const updateGeneralPurchaseBill = async (
  billId,
  updatedData
) => {
  const response = await operationsApi.put(
    `/general-purchase-bills/${billId}`,
    updatedData
  );

  if (!response.data.success) {
    throw new Error(
      response.data.message || "Unable to update purchase bill."
    );
  }

  return response.data.data;
};

// ==================================================
// DELETE GENERAL PURCHASE BILL
// ==================================================

export const deleteGeneralPurchaseBill = async (billId) => {
  const response = await operationsApi.delete(
    `/general-purchase-bills/${billId}`
  );

  if (!response.data.success) {
    throw new Error(
      response.data.message || "Unable to delete purchase bill."
    );
  }

  return response.data;
};

// ==================================================
// GET PURCHASE BILL DOCUMENT URL
// disposition: inline | attachment
// ==================================================

export const getGeneralPurchaseBillDocumentUrl = async (
  billId,
  documentId,
  disposition = "inline"
) => {
  const response = await operationsApi.get(
    `/general-purchase-bills/${billId}/documents/${documentId}`,
    {
      params: { disposition },
    }
  );

  if (!response.data.success) {
    throw new Error(
      response.data.message || "Unable to retrieve document."
    );
  }

  return response.data.data;
};
