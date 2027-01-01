import mongoose from "mongoose";
import Client from "../models/Client.js";
import { deleteFileFromTigris, getDownloadUrl, uploadFilesToTigris } from "../../../utils/tigrisHelper.js";
import MasterLedger from "../models/MasterLedger.js";
import Tender from "../models/Tender.js";
import Project from "../../../models/Project.js";

const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const paginationFrom = (query) => ({
  page: Math.max(1, parseInt(query.page, 10) || 1),
  limit: Math.min(100, Math.max(1, parseInt(query.limit, 10) || 25)),
});

// GET /api/sales/clients/getAllClients
export const getAllClients = async (req, res) => {
  try {
    const [clients, tenderCounts, projectCounts] = await Promise.all([
      Client.find().sort({ createdAt: -1 }).lean(),
      Tender.aggregate([{ $group: { _id: "$client", count: { $sum: 1 } } }]),
      Project.aggregate([{ $group: { _id: "$client", count: { $sum: 1 } } }]),
    ]);

    const toCountMap = (rows) =>
      new Map(rows.map((row) => [String(row._id), row.count]));
    const tendersByClient = toCountMap(tenderCounts);
    const projectsByClient = toCountMap(projectCounts);

    res.status(200).json(
      clients.map((client) => ({
        ...client,
        tenderCount: tendersByClient.get(String(client._id)) || 0,
        projectCount: projectsByClient.get(String(client._id)) || 0,
      }))
    );
  } catch (error) {
    console.error("Fetch clients error:", error);
    res.status(500).json({ error: "Failed to fetch clients" });
  }
};

// GET /api/sales/clients/:clientId/tenders
export const getClientTenders = async (req, res) => {
  try {
    const { clientId } = req.params;
    if (!mongoose.isValidObjectId(clientId)) {
      return res.status(400).json({ error: "Invalid client ID." });
    }

    const { page, limit } = paginationFrom(req.query);
    const search = String(req.query.search || "").trim();
    const filter = { client: clientId };

    if (search) {
      const rx = new RegExp(escapeRegex(search), "i");
      filter.$or = [
        { code: rx },
        { title: rx },
        { category: rx },
        { status: rx },
      ];
    }

    const [items, total] = await Promise.all([
      Tender.find(filter)
        .sort({ createdAt: -1 })
        .select("code title clientEnquiryNo category status createdAt")
        .skip((page - 1) * limit)
        .limit(limit)
        .lean(),
      Tender.countDocuments(filter),
    ]);

    return res.status(200).json({
      items,
      total,
      page,
      limit,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    });
  } catch (error) {
    console.error("Fetch client tenders error:", error);
    return res.status(500).json({ error: "Failed to fetch client tenders." });
  }
};

// GET /api/sales/clients/:clientId/projects
export const getClientProjects = async (req, res) => {
  try {
    const { clientId } = req.params;
    if (!mongoose.isValidObjectId(clientId)) {
      return res.status(400).json({ error: "Invalid client ID." });
    }

    const { page, limit } = paginationFrom(req.query);
    const search = String(req.query.search || "").trim();
    const filter = { client: clientId };

    if (search) {
      const rx = new RegExp(escapeRegex(search), "i");
      filter.$or = [
        { projectCode: rx },
        { projectName: rx },
        { shortDescription: rx },
        { status: rx },
      ];
    }

    const [items, total] = await Promise.all([
      Project.find(filter)
        .sort({ createdAt: -1 })
        .select("projectCode projectName clientEnquiryNo shortDescription status createdAt")
        .skip((page - 1) * limit)
        .limit(limit)
        .lean(),
      Project.countDocuments(filter),
    ]);

    return res.status(200).json({
      items,
      total,
      page,
      limit,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    });
  } catch (error) {
    console.error("Fetch client projects error:", error);
    return res.status(500).json({ error: "Failed to fetch client projects." });
  }
};

// GET /api/clients/:id
export const getClientById = async (req, res) => {
  try {
    const client = await Client.findById(req.params.id);
    if (!client) {
      return res.status(404).json({ error: "Client not found" });
    }
    res.status(200).json(client);
  } catch (error) {
    res.status(500).json({ error: "Failed to fetch client" });
  }
};

export const createClient = async (req, res) => {
  try {
    const { name, type, contactNo, organisationCEO, totalOrderBooked } = req.body;
    let others = req.body.others;

    // 1. Parse 'others' string back into an object
    if (typeof others === "string") {
      try {
        others = JSON.parse(others);
      } catch (e) {
        others = {};
      }
    }

    if (!name || !type || !contactNo) {
      return res.status(400).json({ error: "Name, type, and contactNo are required" });
    }

    if (!["GOVT", "PVT", "MAIN_CONTRACTOR"].includes(type)) {
      return res.status(400).json({ error: "Invalid client type." });
    }

    // 2. Extract and Upload files intercepted by Multer
    const clientFiles = req.files?.clientDocs || [];
    const safeFolderName = name.replace(/[^a-zA-Z0-9]/g, "_").toLowerCase();
    
    // Assumes req.user exists. If not, omit the creatorId from the helper params
    // const creatorId = req.user?._id || undefined; 
    const uploadedDocs = await uploadFilesToTigris(clientFiles, `clients/${safeFolderName}`);

    // 3. Save to MongoDB
    const newClient = new Client({
      name,
      type,
      contactNo,
      organisationCEO,
      clientDocs: uploadedDocs,
      others,
    });

    const savedClient = await newClient.save();

    try {
      const masterLedger = await MasterLedger.create({
        client: savedClient._id,
        totalOrderBooked: Number(totalOrderBooked) || 0,
        entries: [],
      });

      return res.status(201).json({
        ...savedClient.toObject(),
        masterLedgerId: masterLedger._id,
      });
    } catch (ledgerErr) {
      // Roll back client creation so no client exists without a MasterLedger
      await Client.findByIdAndDelete(savedClient._id);
      throw ledgerErr;
    }
    // res.status(201).json(savedClient);
  } catch (error) {
    res.status(400).json({ error: error.message || "Failed to create client" });
  }
};

export const addClientFiles = async (req, res) => {
  try {
    const { id } = req.params;
    const clientFiles = req.files?.clientDocs || [];

    if (clientFiles.length === 0) {
      return res.status(400).json({ error: "No files provided." });
    }

    const client = await Client.findById(id);
    if (!client) return res.status(404).json({ error: "Client not found." });

    const safeFolderName = client.name.replace(/[^a-zA-Z0-9]/g, "_").toLowerCase();
    const newDocs = await uploadFilesToTigris(clientFiles, `clients/${safeFolderName}`);

    const updatedClient = await Client.findByIdAndUpdate(
      id,
      { $push: { clientDocs: { $each: newDocs } } },
      { new: true }
    );

    return res.status(200).json(updatedClient);
  } catch (error) {
    res.status(500).json({ error: "Failed to add client files." });
  }
};

export const deleteClientFile = async (req, res) => {
  try {
    const { id } = req.params;
    const { fileKey } = req.body;

    if (!fileKey) return res.status(400).json({ error: "File key required." });

    await deleteFileFromTigris(fileKey);

    const updatedClient = await Client.findByIdAndUpdate(
      id,
      { $pull: { clientDocs: { key: fileKey } } },
      { new: true }
    );

    return res.status(200).json(updatedClient);
  } catch (error) {
    res.status(500).json({ error: "Failed to delete client file." });
  }
};

export const getClientFileUrl = async (req, res) => {
  try {
    const { fileKey, originalName } = req.query;
    
    if (!fileKey || !originalName) {
      return res.status(400).json({ error: "fileKey and originalName are required." });
    }

    const downloadUrl = await getDownloadUrl(fileKey, originalName);
    return res.status(200).json({ url: downloadUrl });
  } catch (error) {
    console.error("Download link error:", error);
    res.status(500).json({ error: "Failed to generate secure download link." });
  }
};