import axios from "axios";

const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL || "http://localhost:3000";

const salesApi = axios.create({
  baseURL: `${API_BASE_URL}/api/sales`,
});

// Some Sales screens need the shared /api project endpoints (for example the
// CEO project file upload). Keeping the base URL here avoids hard-coded hosts.
export const apiClient = axios.create({
  baseURL: `${API_BASE_URL}/api`,
});

export default salesApi;