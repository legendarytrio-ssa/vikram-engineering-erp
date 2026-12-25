import operationsApi from "../api/operations_Api.js";

// ==================================================
// GET ACTIVE PROJECTS FOR PROJECT PURCHASE DIRECTORY
// ==================================================

export const getActiveProjectsForPurchase = async () => {
  try {
    const response = await operationsApi.get(
      "/project-purchase/projects"
    );

    if (!response.data.success) {
      throw new Error(
        response.data.message || "Failed to fetch active projects"
      );
    }

    return response.data.data || [];
  } catch (error) {
    console.error(
      "GET ACTIVE PROJECTS FOR PURCHASE ERROR:",
      error
    );

    throw new Error(
      error.response?.data?.message ||
      error.message ||
      "Unable to fetch active projects"
    );
  }
};