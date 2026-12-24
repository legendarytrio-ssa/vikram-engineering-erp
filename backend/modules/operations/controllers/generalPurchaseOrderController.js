
import mongoose from "mongoose";

import GeneralPurchaseOrder from "../models/GeneralPurchaseOrder.js";
import Vendor from "../models/Vendor.js";
import LineItem from "../models/LineItem.js";

import {
    uploadFilesToTigris,
    getDownloadUrl,
    getViewUrl,
    deleteFileFromTigris,
} from "../../../utils/tigrisHelper.js";

// ==================================================
// HELPER: PARSE LINE ITEMS
// ==================================================

const parseLineItems = (lineItems) => {
    if (typeof lineItems === "string") {
        try {
            return JSON.parse(lineItems);
        } catch {
            throw new Error("Invalid line items JSON.");
        }
    }

    return lineItems;
};

// ==================================================
// HELPER: VALIDATE OBJECT ID
// ==================================================

const isValidId = (id) => mongoose.Types.ObjectId.isValid(id);

// ==================================================
// HELPER: BUILD VENDOR SNAPSHOT
// ==================================================

const buildVendorDetails = (vendor) => ({
    name: vendor.name || "",
    address: vendor.address || "",
    gstin: vendor.gstin || "",
    email: vendor.email || "",
    phoneNumber: vendor.phoneNumber || "",
});

// ==================================================
// HELPER: BUILD LINE ITEM SNAPSHOTS
// ==================================================

const buildLineItems = async (items) => {
    if (!Array.isArray(items) || items.length === 0) {
        throw new Error("At least one line item is required.");
    }

    const preparedItems = [];

    for (const item of items) {
        if (!item.lineItem || !isValidId(item.lineItem)) {
            throw new Error("Invalid line item ID.");
        }

        const quantity = Number(item.quantity);
        const rate = Number(item.rate);

        if (!Number.isFinite(quantity) || quantity <= 0) {
            throw new Error("Line item quantity must be greater than zero.");
        }

        if (!Number.isFinite(rate) || rate < 0) {
            throw new Error("Line item rate cannot be negative.");
        }

        const masterItem = await LineItem.findById(item.lineItem);

        if (!masterItem) {
            throw new Error(`Line item not found: ${item.lineItem}`);
        }

        preparedItems.push({
            lineItem: masterItem._id,
            itemCode: masterItem.itemCode,
            name: masterItem.name,
            description: masterItem.description || "",
            hsnCode: masterItem.hsnCode || "",
            uom: masterItem.uom || "",
            quantity,
            rate,
            amount: Number((quantity * rate).toFixed(2)),
        });
    }

    return preparedItems;
};

// ==================================================
// HELPER: UPLOAD DOCUMENTS
// ==================================================

const uploadPurchaseOrderDocuments = async (
    purchaseOrderId,
    files
) => {
    if (!files || files.length === 0) {
        return [];
    }

    const folderPath = `generalPurchaseOrders/${purchaseOrderId}`;

    const uploadedDocuments = await uploadFilesToTigris(
        files,
        folderPath
    );

    return uploadedDocuments || [];
};

// ==================================================
// CREATE GENERAL PURCHASE ORDER
// ==================================================

export const createGeneralPurchaseOrder = async (req, res) => {
    let uploadedDocuments = [];

    try {
        const {
            purchaseOrderNumber,
            date,
            referenceNumber,
            workDetails,
            vendor,
            shippingDetails,
            lineItems,
            cgstPercentage = 9,
            sgstPercentage = 9,
            termsAndConditions,
        } = req.body;

        // Validate required fields
        if (
            !purchaseOrderNumber ||
            !purchaseOrderNumber.trim()
        ) {
            return res.status(400).json({
                success: false,
                message: "Purchase Order Number is required.",
            });
        }

        if (!vendor || !isValidId(vendor)) {
            return res.status(400).json({
                success: false,
                message: "A valid vendor must be selected.",
            });
        }

        // Check duplicate PO number
        const existingPO = await GeneralPurchaseOrder.findOne({
            purchaseOrderNumber: purchaseOrderNumber.trim(),
        });

        if (existingPO) {
            return res.status(409).json({
                success: false,
                message: "Purchase Order Number already exists.",
            });
        }

        // Fetch vendor
        const vendorDocument = await Vendor.findById(vendor);

        if (!vendorDocument) {
            return res.status(404).json({
                success: false,
                message: "Vendor not found.",
            });
        }

        // Parse line items
        const parsedItems = parseLineItems(lineItems);

        // Build line item snapshots
        const preparedItems = await buildLineItems(parsedItems);

        // Validate tax percentages
        const cgst = Number(cgstPercentage);
        const sgst = Number(sgstPercentage);

        if (
            !Number.isFinite(cgst) ||
            cgst < 0 ||
            !Number.isFinite(sgst) ||
            sgst < 0
        ) {
            return res.status(400).json({
                success: false,
                message: "Invalid GST percentage.",
            });
        }

        // Create PO document
        const purchaseOrder = new GeneralPurchaseOrder({
            purchaseOrderNumber: purchaseOrderNumber.trim(),
            date: date || Date.now(),
            referenceNumber: referenceNumber || "",

            status: "Placed",

            workDetails:
                typeof workDetails === "string"
                    ? JSON.parse(workDetails)
                    : workDetails || {},

            vendor: vendorDocument._id,
            vendorDetails: buildVendorDetails(vendorDocument),

            shippingDetails:
                typeof shippingDetails === "string"
                    ? JSON.parse(shippingDetails)
                    : shippingDetails || {},

            lineItems: preparedItems,

            cgstPercentage: cgst,
            sgstPercentage: sgst,

            termsAndConditions: termsAndConditions || "",
        });

        // Upload documents
        uploadedDocuments = await uploadPurchaseOrderDocuments(
            purchaseOrder._id,
            req.files || []
        );

        purchaseOrder.docs = uploadedDocuments;

        await purchaseOrder.save();

        return res.status(201).json({
            success: true,
            message: "Purchase Order created successfully.",
            data: purchaseOrder,
        });
    } catch (error) {
        console.error("Create Purchase Order Error:", error);

        // Clean up uploaded documents if saving fails
        if (uploadedDocuments.length > 0) {
            for (const document of uploadedDocuments) {
                try {
                    await deleteFileFromTigris(document.key);
                } catch (deleteError) {
                    console.error(
                        "Document cleanup failed:",
                        deleteError
                    );
                }
            }
        }

        return res.status(500).json({
            success: false,
            message: error.message || "Unable to create Purchase Order.",
        });
    }
};

// ==================================================
// FETCH ALL GENERAL PURCHASE ORDERS
// ==================================================

export const getAllGeneralPurchaseOrders = async (req, res) => {
    try {
        const purchaseOrders = await GeneralPurchaseOrder.find()
            .populate("vendor", "name gstin email phoneNumber")
            .sort({ createdAt: -1 });

        return res.status(200).json({
            success: true,
            count: purchaseOrders.length,
            data: purchaseOrders,
        });
    } catch (error) {
        console.error("Fetch Purchase Orders Error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to fetch Purchase Orders.",
        });
    }
};

// ==================================================
// FETCH SINGLE GENERAL PURCHASE ORDER
// ==================================================

export const getGeneralPurchaseOrderDetails = async (req, res) => {
    try {
        const { purchaseOrderId } = req.params;

        if (!isValidId(purchaseOrderId)) {
            return res.status(400).json({
                success: false,
                message: "Invalid Purchase Order ID.",
            });
        }

        const purchaseOrder = await GeneralPurchaseOrder.findById(
            purchaseOrderId
        )
            .populate("vendor")
            .populate("lineItems.lineItem");

        if (!purchaseOrder) {
            return res.status(404).json({
                success: false,
                message: "Purchase Order not found.",
            });
        }

        return res.status(200).json({
            success: true,
            data: purchaseOrder,
        });
    } catch (error) {
        console.error("Fetch Purchase Order Details Error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to fetch Purchase Order details.",
        });
    }
};

// ==================================================
// UPDATE GENERAL PURCHASE ORDER
// ==================================================

export const updateGeneralPurchaseOrder = async (req, res) => {
    let uploadedDocuments = [];

    try {
        const { purchaseOrderId } = req.params;

        if (!isValidId(purchaseOrderId)) {
            return res.status(400).json({
                success: false,
                message: "Invalid Purchase Order ID.",
            });
        }

        const purchaseOrder = await GeneralPurchaseOrder.findById(
            purchaseOrderId
        );

        if (!purchaseOrder) {
            return res.status(404).json({
                success: false,
                message: "Purchase Order not found.",
            });
        }

        const {
            purchaseOrderNumber,
            date,
            referenceNumber,
            workDetails,
            vendor,
            shippingDetails,
            lineItems,
            cgstPercentage,
            sgstPercentage,
            termsAndConditions,
            status,
        } = req.body;

        // Update PO number
        if (purchaseOrderNumber !== undefined) {
            if (!purchaseOrderNumber.trim()) {
                return res.status(400).json({
                    success: false,
                    message: "Purchase Order Number cannot be empty.",
                });
            }

            const duplicate = await GeneralPurchaseOrder.findOne({
                purchaseOrderNumber: purchaseOrderNumber.trim(),
                _id: { $ne: purchaseOrderId },
            });

            if (duplicate) {
                return res.status(409).json({
                    success: false,
                    message: "Purchase Order Number already exists.",
                });
            }

            purchaseOrder.purchaseOrderNumber =
                purchaseOrderNumber.trim();
        }

        if (date !== undefined) {
            purchaseOrder.date = date;
        }

        if (referenceNumber !== undefined) {
            purchaseOrder.referenceNumber = referenceNumber;
        }

        if (workDetails !== undefined) {
            purchaseOrder.workDetails =
                typeof workDetails === "string"
                    ? JSON.parse(workDetails)
                    : workDetails;
        }

        // Update vendor and its snapshot
        if (vendor !== undefined) {
            if (!isValidId(vendor)) {
                return res.status(400).json({
                    success: false,
                    message: "Invalid vendor ID.",
                });
            }

            const vendorDocument = await Vendor.findById(vendor);

            if (!vendorDocument) {
                return res.status(404).json({
                    success: false,
                    message: "Vendor not found.",
                });
            }

            purchaseOrder.vendor = vendorDocument._id;
            purchaseOrder.vendorDetails =
                buildVendorDetails(vendorDocument);
        }

        if (shippingDetails !== undefined) {
            purchaseOrder.shippingDetails =
                typeof shippingDetails === "string"
                    ? JSON.parse(shippingDetails)
                    : shippingDetails;
        }

        // Update line items and snapshots
        if (lineItems !== undefined) {
            const parsedItems = parseLineItems(lineItems);
            purchaseOrder.lineItems = await buildLineItems(parsedItems);
        }

        // Update tax percentages
        if (cgstPercentage !== undefined) {
            const cgst = Number(cgstPercentage);

            if (!Number.isFinite(cgst) || cgst < 0) {
                return res.status(400).json({
                    success: false,
                    message: "Invalid CGST percentage.",
                });
            }

            purchaseOrder.cgstPercentage = cgst;
        }

        if (sgstPercentage !== undefined) {
            const sgst = Number(sgstPercentage);

            if (!Number.isFinite(sgst) || sgst < 0) {
                return res.status(400).json({
                    success: false,
                    message: "Invalid SGST percentage.",
                });
            }

            purchaseOrder.sgstPercentage = sgst;
        }

        if (termsAndConditions !== undefined) {
            purchaseOrder.termsAndConditions = termsAndConditions;
        }

        // Status is currently restricted by the schema to "Placed"
        if (status !== undefined) {
            if (!["Placed", "Cancel"].includes(status)) {
                return res.status(400).json({
                    success: false,
                    message: "Invalid Purchase Order status.",
                });
            }

            purchaseOrder.status = status;
        }

        // Upload additional documents
        uploadedDocuments = await uploadPurchaseOrderDocuments(
            purchaseOrder._id,
            req.files || []
        );

        if (uploadedDocuments.length > 0) {
            purchaseOrder.docs.push(...uploadedDocuments);
        }

        await purchaseOrder.save();

        return res.status(200).json({
            success: true,
            message: "Purchase Order updated successfully.",
            data: purchaseOrder,
        });
    } catch (error) {
        console.error("Update Purchase Order Error:", error);

        // Clean up newly uploaded documents if update fails
        if (uploadedDocuments.length > 0) {
            for (const document of uploadedDocuments) {
                try {
                    await deleteFileFromTigris(document.key);
                } catch (deleteError) {
                    console.error(
                        "Document cleanup failed:",
                        deleteError
                    );
                }
            }
        }

        return res.status(500).json({
            success: false,
            message: error.message || "Unable to update Purchase Order.",
        });
    }
};

// ==================================================
// DELETE INDIVIDUAL PURCHASE ORDER DOCUMENT
// ==================================================

export const deleteGeneralPurchaseOrderDocument = async (
    req,
    res
) => {
    try {
        const { purchaseOrderId, documentId } = req.params;

        if (
            !isValidId(purchaseOrderId) ||
            !isValidId(documentId)
        ) {
            return res.status(400).json({
                success: false,
                message: "Invalid Purchase Order or document ID.",
            });
        }

        const purchaseOrder = await GeneralPurchaseOrder.findById(
            purchaseOrderId
        );

        if (!purchaseOrder) {
            return res.status(404).json({
                success: false,
                message: "Purchase Order not found.",
            });
        }

        const document = purchaseOrder.docs.id(documentId);

        if (!document) {
            return res.status(404).json({
                success: false,
                message: "Document not found.",
            });
        }

        // Delete from Tigris
        await deleteFileFromTigris(document.key);

        // Remove document metadata
        document.deleteOne();

        await purchaseOrder.save();

        return res.status(200).json({
            success: true,
            message: "Purchase Order document deleted successfully.",
        });
    } catch (error) {
        console.error("Delete PO Document Error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to delete Purchase Order document.",
        });
    }
};

// ==================================================
// GET PURCHASE ORDER DOCUMENT URL
// ==================================================

export const getGeneralPurchaseOrderDocument = async (
    req,
    res
) => {
    try {
        const { purchaseOrderId, documentId } = req.params;

        const { disposition = "inline" } = req.query;

        if (
            !isValidId(purchaseOrderId) ||
            !isValidId(documentId)
        ) {
            return res.status(400).json({
                success: false,
                message: "Invalid Purchase Order or document ID.",
            });
        }

        if (!["inline", "attachment"].includes(disposition)) {
            return res.status(400).json({
                success: false,
                message: "Invalid document disposition.",
            });
        }

        const purchaseOrder = await GeneralPurchaseOrder.findById(
            purchaseOrderId
        );

        if (!purchaseOrder) {
            return res.status(404).json({
                success: false,
                message: "Purchase Order not found.",
            });
        }

        const document = purchaseOrder.docs.id(documentId);

        if (!document) {
            return res.status(404).json({
                success: false,
                message: "Document not found.",
            });
        }

        const url =
            disposition === "attachment"
                ? await getDownloadUrl(document.key, document.originalName)
                : await getViewUrl(document.key, document.originalName);

        return res.status(200).json({
            success: true,
            data: {
                url,
                document: {
                    _id: document._id,
                    originalName: document.originalName,
                    mimeType: document.mimeType,
                    size: document.size,
                },
            },
        });
    } catch (error) {
        console.error("Get PO Document Error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to retrieve Purchase Order document.",
        });
    }
};

// ==================================================
// DELETE ENTIRE PURCHASE ORDER
// ==================================================

export const deleteGeneralPurchaseOrder = async (req, res) => {
    try {
        const { purchaseOrderId } = req.params;

        if (!isValidId(purchaseOrderId)) {
            return res.status(400).json({
                success: false,
                message: "Invalid Purchase Order ID.",
            });
        }

        const purchaseOrder = await GeneralPurchaseOrder.findById(
            purchaseOrderId
        );

        if (!purchaseOrder) {
            return res.status(404).json({
                success: false,
                message: "Purchase Order not found.",
            });
        }

        // Delete all associated Tigris documents
        for (const document of purchaseOrder.docs) {
            await deleteFileFromTigris(document.key);
        }

        await GeneralPurchaseOrder.findByIdAndDelete(purchaseOrderId);

        return res.status(200).json({
            success: true,
            message: "Purchase Order deleted successfully.",
        });
    } catch (error) {
        console.error("Delete Purchase Order Error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to delete Purchase Order.",
        });
    }
};
