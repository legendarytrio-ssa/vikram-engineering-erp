import Project from "../../../models/Project.js";

// ==================================================
// GET ACTIVE PROJECTS FOR PROJECT PURCHASE DIRECTORY
// ==================================================

export const getActiveProjectsForPurchase = async (req, res) => {
  try {
    const projects = await Project.find({
      status: "ACTIVE",
    })
      .select("_id projectCode projectName status")
      .sort({ projectCode: 1 })
      .lean();

    return res.status(200).json({
      success: true,
      message: "Active projects fetched successfully",
      count: projects.length,
      data: projects,
    });
  } catch (error) {
    console.error(
      "GET ACTIVE PROJECTS FOR PURCHASE ERROR:",
      error
    );

    return res.status(500).json({
      success: false,
      message: "Failed to fetch active projects",
      error: error.message,
    });
  }
};