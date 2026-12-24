
import operationsApi from "../api/operations_Api.js";

// ==================================================
// FETCH ALL LINE ITEMS
// ==================================================

export const fetchAllLineItems = async () => {
  const response = await operationsApi.get("/line-items");

  if (!response.data.success) {
    throw new Error(
      response.data.message || "Unable to fetch line items."
    );
  }

  return response.data.data || [];
};

// ==================================================
// FETCH LINE ITEM DETAILS
// ==================================================

export const fetchLineItemDetails = async (lineItemId) => {
  const response = await operationsApi.get(
    `/line-items/${lineItemId}`
  );

  if (!response.data.success) {
    throw new Error(
      response.data.message || "Unable to fetch line item details."
    );
  }

  return response.data.data;
};

// ==================================================
// CREATE LINE ITEM
// ==================================================

export const createLineItem = async (lineItemData) => {
  const response = await operationsApi.post(
    "/line-items",
    lineItemData
  );

  if (!response.data.success) {
    throw new Error(
      response.data.message || "Unable to create line item."
    );
  }

  return response.data.data;
};

// ==================================================
// UPDATE LINE ITEM
// ==================================================

export const updateLineItem = async (lineItemId, updatedData) => {
  const response = await operationsApi.put(
    `/line-items/${lineItemId}`,
    updatedData
  );

  if (!response.data.success) {
    throw new Error(
      response.data.message || "Unable to update line item."
    );
  }

  return response.data.data;
};

// ==================================================
// DELETE LINE ITEM
// ==================================================

export const deleteLineItem = async (lineItemId) => {
  const response = await operationsApi.delete(
    `/line-items/${lineItemId}`
  );

  if (!response.data.success) {
    throw new Error(
      response.data.message || "Unable to delete line item."
    );
  }

  return response.data.data;
};
