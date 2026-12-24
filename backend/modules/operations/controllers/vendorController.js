
import Vendor from "../models/Vendor.js";
import MasterLedger from "../models/MasterLedger.js";

// ==================================================
// CREATE VENDOR
// ==================================================

export const createVendor = async (req, res) => {
  try {
    const { name, description } = req.body;

    // Validate vendor name
    if (!name || !name.trim()) {
      return res.status(400).json({
        success: false,
        message: "Vendor name is required.",
      });
    }

    // Check for duplicate vendor name
    const existingVendor = await Vendor.findOne({
      name: name.trim(),
    });

    if (existingVendor) {
      return res.status(409).json({
        success: false,
        message: "A vendor with this name already exists.",
      });
    }

    // Create vendor
    const vendor = await Vendor.create({
      name: name.trim(),
      description: description?.trim() || "",
      totalOrderBooked: 0,
      ongoingProjects: [],
      totalPaymentDue: 0,
      totalPaymentPaid: 0,
    });

    // Create an empty Master Ledger for this vendor
    await MasterLedger.create({
      vendor: vendor._id,
      totalOrderBooked: 0,
      entries: [],
    });

    return res.status(201).json({
      success: true,
      message: "Vendor created successfully.",
      data: vendor,
    });

  } catch (error) {
    console.error("Create Vendor Error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to create vendor.",
      error: error.message,
    });
  }
};


// ==================================================
// GET ALL VENDORS
// ==================================================

export const getAllVendors = async (req, res) => {
  try {
    const vendors = await Vendor.find()
      .select("name description totalOrderBooked ongoingProjects totalPaymentDue totalPaymentPaid")
      .sort({ name: 1 });

    return res.status(200).json({
      success: true,
      message: "Vendors fetched successfully.",
      count: vendors.length,
      data: vendors,
    });

  } catch (error) {
    console.error("Get All Vendors Error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to fetch vendors.",
      error: error.message,
    });
  }
};


// ==================================================
// GET INDIVIDUAL VENDOR DETAILS
// ==================================================

export const getVendorDetails = async (req, res) => {
  try {
    const { vendorId } = req.params;

    const vendor = await Vendor.findById(vendorId).select(
      "name description totalOrderBooked ongoingProjects totalPaymentDue totalPaymentPaid"
    );

    if (!vendor) {
      return res.status(404).json({
        success: false,
        message: "Vendor not found.",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Vendor details fetched successfully.",
      data: vendor,
    });
  } catch (error) {
    console.error("Get Vendor Details Error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to fetch vendor details.",
    });
  }
};

// ==================================================
// UPDATE TOTAL ORDER BOOKED
// ==================================================

export const updateVendorTotalOrderBooked = async (req, res) => {
  try {
    const { vendorId } = req.params;
    const { totalOrderBooked } = req.body;

    const amount = Number(totalOrderBooked);

    if (
      totalOrderBooked === undefined ||
      totalOrderBooked === null ||
      totalOrderBooked === "" ||
      !Number.isFinite(amount) ||
      amount < 0
    ) {
      return res.status(400).json({
        success: false,
        message: "Total order booked must be a valid non-negative number.",
      });
    }

    const vendor = await Vendor.findById(vendorId);

    if (!vendor) {
      return res.status(404).json({
        success: false,
        message: "Vendor not found.",
      });
    }

    vendor.totalOrderBooked = amount;
    await vendor.save();

    // Keep the corresponding Master Ledger value synchronized.
    await MasterLedger.findOneAndUpdate(
      { vendor: vendorId },
      { $set: { totalOrderBooked: amount } },
      { new: true }
    );

    return res.status(200).json({
      success: true,
      message: "Total order booked updated successfully.",
      data: {
        totalOrderBooked: vendor.totalOrderBooked,
      },
    });
  } catch (error) {
    console.error("Update Vendor Total Order Booked Error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to update total order booked.",
      error: error.message,
    });
  }
};