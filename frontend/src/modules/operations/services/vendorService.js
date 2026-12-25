
import operationsApi from "../api/operations_Api.js";

// ==================================================
// FETCH ALL VENDORS
// ==================================================

export const fetchAllVendors = async () => {
  const response = await operationsApi.get("/vendors");

  if (!response.data.success) {
    throw new Error(
      response.data.message || "Unable to fetch vendors."
    );
  }

  return response.data.data || [];
};

// ================================================
// CREATE VENDOR
// ================================================

export const createVendor = async (vendorData) => {
  const response = await operationsApi.post(
    "/vendors",
    vendorData
  );

  if (!response.data.success) {
    throw new Error(
      response.data.message || "Unable to create vendor."
    );
  }

  return response.data.data;
};

// ==================================================
// FETCH VENDOR MASTER LEDGER
// ==================================================

export const fetchVendorMasterLedger = async (vendorId) => {
  const response = await operationsApi.get(
    `/vendors/${vendorId}/master-ledger`
  );

  if (!response.data.success) {
    throw new Error(
      response.data.message || "Unable to fetch Master Ledger."
    );
  }

  return response.data.data;
};

// ==================================================
// ADD MASTER LEDGER ENTRY
// ==================================================

export const addVendorLedgerEntry = async (vendorId, entryData) => {
  const response = await operationsApi.post(
    `/vendors/${vendorId}/master-ledger/entries`,
    entryData
  );

  if (!response.data.success) {
    throw new Error(
      response.data.message || "Unable to add ledger entry."
    );
  }

  return response.data.data;
};

// ==================================================
// EDIT MASTER LEDGER ENTRY
// ==================================================

export const editVendorLedgerEntry = async (
  vendorId,
  entryId,
  entryData
) => {
  const response = await operationsApi.put(
    `/vendors/${vendorId}/master-ledger/entries/${entryId}`,
    entryData
  );

  if (!response.data.success) {
    throw new Error(
      response.data.message || "Unable to update ledger entry."
    );
  }

  return response.data.data;
};

// ==================================================
// DELETE MASTER LEDGER ENTRY
// ==================================================

export const deleteVendorLedgerEntry = async (vendorId, entryId) => {
  const response = await operationsApi.delete(
    `/vendors/${vendorId}/master-ledger/entries/${entryId}`
  );

  if (!response.data.success) {
    throw new Error(
      response.data.message || "Unable to delete ledger entry."
    );
  }

  return response.data.data;
};

// ==================================================
// FETCH INDIVIDUAL VENDOR DETAILS
// ==================================================

export const fetchVendorDetails = async (vendorId) => {
  const response = await operationsApi.get(`/vendors/${vendorId}`);

  if (!response.data.success) {
    throw new Error(
      response.data.message || "Unable to fetch vendor details."
    );
  }

  return response.data.data;
};

// ==================================================
// UPDATE TOTAL ORDER BOOKED
// ==================================================

export const updateVendorTotalOrderBooked = async (
  vendorId,
  totalOrderBooked
) => {
  const response = await operationsApi.patch(
    `/vendors/${vendorId}/total-order-booked`,
    { totalOrderBooked }
  );

  if (!response.data.success) {
    throw new Error(
      response.data.message || "Unable to update total order booked."
    );
  }

  return response.data.data;
};

// ==================================================
// UPDATE VENDOR DETAILS
// ==================================================

export const updateVendorDetails = async (vendorId, vendorData) => {
  const response = await operationsApi.put(
    `/vendors/${vendorId}`,
    vendorData
  );

  if (!response.data.success) {
    throw new Error(
      response.data.message || "Unable to update vendor details."
    );
  }

  return response.data.data;
};
