
import { getToken } from "./authService";

const DEFAULT_API_BASE_URL = import.meta.env.DEV
  ? "http://localhost:5000/api"
  : "https://lms-project-n1x2.onrender.com/api";
export const API_BASE_URL = (
  import.meta.env.VITE_API_URL || DEFAULT_API_BASE_URL
).replace(/\/+$/, "");

export class ApiError extends Error {
  constructor(message, { status = 0, data = null, isNetworkError = false } = {}) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.data = data;
    this.isNetworkError = isNetworkError;
  }
}

function buildUrl(endpoint) {
  const normalizedEndpoint = endpoint.startsWith("/")
    ? endpoint
    : `/${endpoint}`;

  return `${API_BASE_URL}${normalizedEndpoint}`;
}

async function parseResponseBody(response) {
  const contentType = response.headers.get("content-type") || "";

  if (contentType.includes("application/json")) {
    return response.json();
  }

  const text = await response.text();

  if (!text) return null;

  try {
    return JSON.parse(text);
  } catch {
    return { message: text };
  }
}

export async function request(endpoint, options = {}) {
  const url = buildUrl(endpoint);
  const { headers, ...restOptions } = options;
  const token = getToken();

  let response;

  try {
    response = await fetch(url, {
      ...restOptions,
      headers: {
        Accept: "application/json",
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...headers,
      },
    });
  } catch (error) {
    if (error?.name === "AbortError") throw error;

    throw new ApiError(
      "Unable to reach the server. Please check your connection or backend status.",
      { status: 0, isNetworkError: true }
    );
  }

  let data;

  try {
    data = await parseResponseBody(response);
  } catch {
    throw new ApiError(
      "Received an invalid response format from the server.",
      { status: response.status }
    );
  }

  if (!response.ok || data?.success === false) {
    throw new ApiError(
      data?.message ||
        `Request failed with status ${response.status} ${response.statusText}`.trim(),
      {
        status: response.status,
        data,
      }
    );
  }

  return data;
}

export function get(endpoint, options = {}) {
  return request(endpoint, {
    ...options,
    method: "GET",
  });
}

const apiClient = {
  baseUrl: API_BASE_URL,
  get,
  request,
};

export default apiClient;
