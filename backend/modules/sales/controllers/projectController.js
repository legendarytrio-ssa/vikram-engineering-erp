import Project from "../../../models/Project.js";

const ALLOWED_STATUSES = ["ACTIVE", "ON_HOLD", "COMPLETED", "CANCELLED"];

export const getProjects = async (req, res) => {
  try {
    const { status } = req.query;
    if (status && !ALLOWED_STATUSES.includes(status)) {
      return res.status(400).json({ error: "Invalid project status." });
    }

    const projects = await Project.find(status ? { status } : { status: "ACTIVE" })
      .sort({ createdAt: -1 })
      .select(
        "projectCode projectName clientEnquiryNo shortDescription status client tender lineItems createdAt salesData.poDescription operationsData.qcDocuments financeData.documents financeData.paymentDetails financeData.paymentStatus"
      )
      .populate("client", "name type")
      .populate("tender", "title code clientEnquiryNo poDocs")
      .populate("lineItems")
      .lean();

    return res.status(200).json(projects);
  } catch (error) {
    console.error("Fetch projects error:", error);

    return res.status(500).json({
      error: "Server error fetching projects.",
    });
  }
};

export const updateProjectShortDescription = async (req, res) => {
  try {
    const { shortDescription } = req.body;
    if (typeof shortDescription !== "string") {
      return res.status(400).json({ error: "Short description must be a string." });
    }

    const project = await Project.findByIdAndUpdate(
      req.params.id,
      { $set: { shortDescription: shortDescription.trim() } },
      { new: true, runValidators: true },
    )
      .select("projectCode projectName clientEnquiryNo shortDescription status client tender lineItems createdAt salesData.poDescription operationsData.qcDocuments financeData.documents financeData.paymentDetails financeData.paymentStatus")
      .populate("client", "name type")
      .populate("tender", "title code clientEnquiryNo poDocs")
      .populate("lineItems");

    if (!project) return res.status(404).json({ error: "Project not found." });
    return res.status(200).json(project);
  } catch (error) {
    if (error.name === "CastError") {
      return res.status(400).json({ error: "Invalid project ID." });
    }
    console.error("Update project short description error:", error);
    return res.status(500).json({ error: "Failed to update project short description." });
  }
};

export const cancelProject = async (req, res) => {
  try {
    const project = await Project.findByIdAndUpdate(
      req.params.id,
      { $set: { status: "CANCELLED" } },
      { new: true, runValidators: true },
    );
    if (!project) return res.status(404).json({ error: "Project not found." });
    return res.status(200).json({ message: "Project cancelled.", project });
  } catch (error) {
    if (error.name === "CastError") {
      return res.status(400).json({ error: "Invalid project ID." });
    }
    console.error("Cancel project error:", error);
    return res.status(500).json({ error: "Failed to cancel project." });
  }
};
