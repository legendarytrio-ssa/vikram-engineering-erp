import Project from "../models/Project.js";
import { uploadFilesToTigris, getDownloadUrl, getViewUrl } from "../utils/tigrisHelper.js";


// --- UPLOAD PROJECT FILES ---
export const uploadProjectFiles = async (req, res) => {
  try {
    const { id } = req.params;
    const { targetVault } = req.body; // e.g., "operationsData.qcDocuments"
    const files = req.files?.projectDocs || [];

    if (!files || files.length === 0) {
      return res.status(400).json({ error: "No files provided." });
    }

    const project = await Project.findById(id);
    if (!project) return res.status(404).json({ error: "Project not found." });

    // Upload to Tigris under a specific project folder
    const uploadedDocs = await uploadFilesToTigris(files, `projects/${project.projectCode}/${targetVault}`);

    // Dynamically push the files into the correct department array (Sales, Ops, or Finance)
    const updatedProject = await Project.findByIdAndUpdate(
      id,
      { $push: { [targetVault]: { $each: uploadedDocs } } },
      { new: true }
    );

    return res.status(200).json(updatedProject);
  } catch (error) {
    console.error("Project file upload error:", error);
    return res.status(500).json({ error: "Failed to upload project files." });
  }
};

export const getProjectFileUrl = async (req, res) => {
  try {
    const { fileKey, originalName } = req.query;
    if (!fileKey || !originalName) {
      return res.status(400).json({ error: "fileKey and originalName are required." });
    }

    const downloadUrl = await getDownloadUrl(fileKey, originalName);
    return res.status(200).json({ url: downloadUrl });
  } catch (error) {
    console.error("Project download link error:", error);
    return res.status(500).json({ error: "Failed to generate secure download link." });
  }
};

export const getProjectFileViewUrl = async (req, res) => {
  try {
    const { fileKey, originalName } = req.query;
    if (!fileKey) return res.status(400).json({ error: "fileKey is required." });

    const url = await getViewUrl(fileKey, originalName || "view");
    return res.status(200).json({ url });
  } catch (error) {
    console.error("Project view link error:", error);
    return res.status(500).json({ error: "Failed to generate secure view link." });
  }
};