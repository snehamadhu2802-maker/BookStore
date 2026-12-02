import axiosInstance, { API_BASE_URL } from "./axiosinstance";

/**
 * Centralized API request wrapper.
 * Returns the Axios response on success or the AxiosError on failure.
 */
const apiService = async (
  httpMethod,
  url,
  reqBody = undefined,
  reqHeader = undefined,
  params = undefined
) => {
  const reqConfig = {
    method: httpMethod,
    url,
    data: reqBody,
    headers: reqHeader,
    params,
  };
  try {
    const response = await axiosInstance(reqConfig);
    return response;
  } catch (err) {
    return err;
  }
};

/**
 * Extract a human-readable error message from an API response/AxiosError.
 */
export const getApiErrorMessage = (
  result,
  fallback = "Something went wrong. Please try again."
) => {
  if (!result) return fallback;
  if (typeof result === "string") return result;

  const data = result?.response?.data ?? result?.data;
  if (typeof data === "string" && data.trim()) return data;
  if (data?.message) return data.message;
  if (data?.error) return data.error;

  if (result?.code === "ERR_NETWORK" || (!result?.response && result?.request)) {
    return "Unable to connect to the server. Please make sure the backend server is running.";
  }
  if (result?.response?.status === 404) {
    return "This API endpoint is not available on the server yet (404).";
  }
  if (result?.message) return result.message;

  return fallback;
};

/**
 * Resolve book/user image paths (supports full URLs, blob/data URLs, and backend upload filenames).
 */
export const getImageUrl = (imagePath, fallback = "") => {
  if (!imagePath || typeof imagePath !== "string") return fallback;
  const trimmed = imagePath.trim();
  if (!trimmed) return fallback;
  if (
    trimmed.startsWith("http://") ||
    trimmed.startsWith("https://") ||
    trimmed.startsWith("data:") ||
    trimmed.startsWith("blob:")
  ) {
    return trimmed;
  }
  const normalized = trimmed.replace(/^\/+/, "");
  if (normalized.startsWith("uploads/")) {
    return `${API_BASE_URL}/${normalized}`;
  }
  return `${API_BASE_URL}/uploads/${normalized}`;
};

export default apiService;
