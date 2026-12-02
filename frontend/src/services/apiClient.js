const DEFAULT_API_BASE_URL = "http://localhost:5000/api";

export const API_BASE_URL = (
  import.meta.env.VITE_API_BASE_URL || DEFAULT_API_BASE_URL
).replace(/\/+$/, "");

/**
 * Error class representing failed network requests or unsuccessful API responses.
 */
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
  const normalizedEndpoint = endpoint.startsWith("/") ? endpoint : `/${endpoint}`;
  return `${API_BASE_URL}${normalizedEndpoint}`;
}

async function parseResponseBody(response) {
  const contentType = response.headers.get("content-type") || "";
  if (contentType.includes("application/json")) {
    return response.json();
  }

  const text = await response.text();
  if (!text) {
    return null;
  }

  try {
    return JSON.parse(text);
  } catch {
    return { message: text };
  }
}

/**
 * Executes an HTTP request against the LMS backend using native fetch.
 *
 * @param {string} endpoint - API path relative to API_BASE_URL (e.g. "/courses")
 * @param {RequestInit} [options] - Optional fetch configuration
 * @returns {Promise<any>} Parsed response payload
 */
export async function request(endpoint, options = {}) {
  const url = buildUrl(endpoint);
  const { headers, ...restOptions } = options;

  let response;
  try {
    response = await fetch(url, {
      ...restOptions,
      headers: {
        Accept: "application/json",
        ...headers,
      },
    });
  } catch (error) {
    if (error?.name === "AbortError") {
      throw error;
    }

    throw new ApiError(
      "Unable to reach the server. Please check your connection or backend status.",
      { status: 0, isNetworkError: true }
    );
  }

  let data;
  try {
    data = await parseResponseBody(response);
  } catch {
    if (!response.ok) {
      throw new ApiError(
        `Request failed with status ${response.status} ${response.statusText}`.trim(),
        { status: response.status }
      );
    }

    throw new ApiError("Received an invalid response format from the server.", {
      status: response.status,
    });
  }

  if (!response.ok || data?.success === false) {
    const message =
      data?.message ||
      `Request failed with status ${response.status} ${response.statusText}`.trim();

    throw new ApiError(message, {
      status: response.status,
      data,
    });
  }

  return data;
}

/**
 * Performs a GET request to the LMS backend.
 *
 * @param {string} endpoint - API path relative to API_BASE_URL
 * @param {RequestInit} [options] - Optional fetch options (e.g. signal, headers)
 * @returns {Promise<any>} Parsed response payload
 */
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
