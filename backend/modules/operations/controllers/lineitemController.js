
import LineItem from "../models/LineItem.js";

// ==================================================
// CREATE LINE ITEM
// ==================================================

export const createLineItem = async (req, res) => {
  try {
    const {
      itemCode,
      name,
      description = "",
      hsnCode = "",
      uom = "",
      quantity = 0,
      price,
      specifications = [],
    } = req.body;

    // Validate item code
    if (
      typeof itemCode !== "string" ||
      !itemCode.trim()
    ) {
      return res.status(400).json({
        success: false,
        message: "Item code is required.",
      });
    }

    // Validate name
    if (typeof name !== "string" || !name.trim()) {
      return res.status(400).json({
        success: false,
        message: "Line item name is required.",
      });
    }

    // Validate optional string fields
    const optionalStringFields = {
      description,
      hsnCode,
      uom,
    };

    for (const [field, value] of Object.entries(optionalStringFields)) {
      if (typeof value !== "string") {
        return res.status(400).json({
          success: false,
          message: `${field} must be a string.`,
        });
      }
    }

    // Validate quantity
    if (
      quantity === null ||
      quantity === "" ||
      !Number.isFinite(Number(quantity)) ||
      Number(quantity) < 0
    ) {
      return res.status(400).json({
        success: false,
        message: "A valid non-negative quantity is required.",
      });
    }

    // Validate price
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
        typeof specification.key !== "string" ||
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
      itemCode: itemCode.trim(),
      name: name.trim(),

      description: description.trim(),
      hsnCode: hsnCode.trim(),
      uom: uom.trim(),

      quantity: Number(quantity),
      price: Number(price),
      priceHistory: [
        {
          previousPrice: null,
          newPrice: Number(price),
          source: "LINE_ITEM_CREATE",
        },
      ],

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

    // Handle duplicate item code
    if (error.code === 11000) {
      return res.status(409).json({
        success: false,
        message: "This item code already exists.",
      });
    }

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
      .select(
        "itemCode name description hsnCode uom quantity price priceHistory specifications"
      )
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

    const {
      itemCode,
      name,
      description,
      hsnCode,
      uom,
      quantity,
      price,
      specifications,
    } = req.body;

    // Find existing line item
    const lineItem = await LineItem.findById(lineItemId);

    if (!lineItem) {
      return res.status(404).json({
        success: false,
        message: "Line item not found.",
      });
    }

    // Validate and update item code
    if (itemCode !== undefined) {
      if (
        typeof itemCode !== "string" ||
        !itemCode.trim()
      ) {
        return res.status(400).json({
          success: false,
          message: "Item code cannot be empty.",
        });
      }

      lineItem.itemCode = itemCode.trim();
    }

    // Validate and update name
    if (name !== undefined) {
      if (typeof name !== "string" || !name.trim()) {
        return res.status(400).json({
          success: false,
          message: "Line item name cannot be empty.",
        });
      }

      lineItem.name = name.trim();
    }

    // Validate and update optional string fields
    const optionalStringFields = {
      description,
      hsnCode,
      uom,
    };

    for (const [field, value] of Object.entries(optionalStringFields)) {
      if (value !== undefined) {
        if (typeof value !== "string") {
          return res.status(400).json({
            success: false,
            message: `${field} must be a string.`,
          });
        }

        lineItem[field] = value.trim();
      }
    }

    // Validate and update quantity
    if (quantity !== undefined) {
      if (
        quantity === null ||
        quantity === "" ||
        !Number.isFinite(Number(quantity)) ||
        Number(quantity) < 0
      ) {
        return res.status(400).json({
          success: false,
          message: "A valid non-negative quantity is required.",
        });
      }

      lineItem.quantity = Number(quantity);
    }

    // Validate and update price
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

      const newPrice = Number(price);
      if (lineItem.price !== newPrice) {
        lineItem.priceHistory.push({
          previousPrice: lineItem.price,
          newPrice,
          source: "LINE_ITEM_UPDATE",
          changedAt: new Date(),
        });
        lineItem.price = newPrice;
      }
    }

    // Validate and update specifications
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

    // Handle duplicate item code
    if (error.code === 11000) {
      return res.status(409).json({
        success: false,
        message: "This item code already exists.",
      });
    }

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
