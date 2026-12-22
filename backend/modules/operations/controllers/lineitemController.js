
import LineItem from "../models/LineItem.js";

// ==================================================
// CREATE LINE ITEM
// ==================================================

export const createLineItem = async (req, res) => {
  try {
    const { name, price, specifications = [] } = req.body;

    // Validate required fields
    if (!name || !name.trim()) {
      return res.status(400).json({
        success: false,
        message: "Line item name is required.",
      });
    }

    if (
      price === undefined ||
      price === null ||
      price === "" ||
      !Number.isFinite(Number(price)) ||
      Number(price) < 0
    ) {
      return res.status(400).json({
        success: false,
        message: "A valid non-negative price is required.",
      });
    }

    // Validate specifications
    if (!Array.isArray(specifications)) {
      return res.status(400).json({
        success: false,
        message: "Specifications must be an array.",
      });
    }

    for (const specification of specifications) {
      if (
        !specification.key ||
        !specification.key.trim() ||
        specification.value === undefined ||
        specification.value === null ||
        !String(specification.value).trim()
      ) {
        return res.status(400).json({
          success: false,
          message: "Each specification must have a key and value.",
        });
      }
    }

    // Create line item
    const lineItem = await LineItem.create({
      name: name.trim(),
      price: Number(price),
      specifications: specifications.map((specification) => ({
        key: specification.key.trim(),
        value: String(specification.value).trim(),
      })),
    });

    return res.status(201).json({
      success: true,
      message: "Line item created successfully.",
      data: lineItem,
    });
  } catch (error) {
    console.error("Create Line Item Error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to create line item.",
    });
  }
};

// ==================================================
// GET ALL LINE ITEMS
// ==================================================

export const getAllLineItems = async (req, res) => {
  try {
    const lineItems = await LineItem.find()
      .select("name price specifications")
      .sort({ name: 1 });

    return res.status(200).json({
      success: true,
      message: "Line items fetched successfully.",
      count: lineItems.length,
      data: lineItems,
    });
  } catch (error) {
    console.error("Get All Line Items Error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to fetch line items.",
    });
  }
};


 // ==================================================
// GET INDIVIDUAL LINE ITEM DETAILS
// ==================================================

export const getLineItemDetails = async (req, res) => {
  try {
    const { lineItemId } = req.params;

    const lineItem = await LineItem.findById(lineItemId);

    if (!lineItem) {
      return res.status(404).json({
        success: false,
        message: "Line item not found.",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Line item details fetched successfully.",
      data: lineItem,
    });
  } catch (error) {
    console.error("Get Line Item Details Error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to fetch line item details.",
    });
  }
};


 // ==================================================
// UPDATE LINE ITEM
// ==================================================

export const updateLineItem = async (req, res) => {
  try {
    const { lineItemId } = req.params;
    const { name, price, specifications } = req.body;

    // Find existing line item
    const lineItem = await LineItem.findById(lineItemId);

    if (!lineItem) {
      return res.status(404).json({
        success: false,
        message: "Line item not found.",
      });
    }

    // Validate name if provided
    if (name !== undefined) {
      if (typeof name !== "string" || !name.trim()) {
        return res.status(400).json({
          success: false,
          message: "Line item name cannot be empty.",
        });
      }

      lineItem.name = name.trim();
    }

    // Validate price if provided
    if (price !== undefined) {
      if (
        price === null ||
        price === "" ||
        !Number.isFinite(Number(price)) ||
        Number(price) < 0
      ) {
        return res.status(400).json({
          success: false,
          message: "A valid non-negative price is required.",
        });
      }

      lineItem.price = Number(price);
    }

    // Validate and update specifications if provided
    if (specifications !== undefined) {
      if (!Array.isArray(specifications)) {
        return res.status(400).json({
          success: false,
          message: "Specifications must be an array.",
        });
      }

      for (const specification of specifications) {
        if (
          !specification.key ||
          typeof specification.key !== "string" ||
          !specification.key.trim() ||
          specification.value === undefined ||
          specification.value === null ||
          !String(specification.value).trim()
        ) {
          return res.status(400).json({
            success: false,
            message: "Each specification must have a valid key and value.",
          });
        }
      }

      lineItem.specifications = specifications.map((specification) => ({
        key: specification.key.trim(),
        value: String(specification.value).trim(),
      }));
    }

    await lineItem.save();

    return res.status(200).json({
      success: true,
      message: "Line item updated successfully.",
      data: lineItem,
    });
  } catch (error) {
    console.error("Update Line Item Error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to update line item.",
    });
  }
};


 // ==================================================
// DELETE LINE ITEM
// ==================================================

export const deleteLineItem = async (req, res) => {
  try {
    const { lineItemId } = req.params;

    const lineItem = await LineItem.findByIdAndDelete(lineItemId);

    if (!lineItem) {
      return res.status(404).json({
        success: false,
        message: "Line item not found.",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Line item deleted successfully.",
      data: lineItem,
    });
  } catch (error) {
    console.error("Delete Line Item Error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to delete line item.",
    });
  }
};

