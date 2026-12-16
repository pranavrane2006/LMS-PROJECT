
import { getToken } from "./authService";

const API_URL =
  import.meta.env.VITE_API_URL || "http://localhost:5000/api";

export async function downloadCertificate(courseId) {
  if (!courseId) {
    throw new Error("Course ID is required.");
  }

  const token = getToken();

  if (!token) {
    throw new Error("Please log in to download your certificate.");
  }

  const response = await fetch(
    `${API_URL}/progress/certificate/${encodeURIComponent(courseId)}`,
    {
      method: "GET",
      headers: {
        Authorization: `Bearer ${token}`,
      },
    }
  );

  if (!response.ok) {
    let message = "Unable to generate certificate.";

    try {
      const data = await response.json();
      message = data.message || message;
    } catch {
      // Use the default error message.
    }

    throw new Error(message);
  }

  const blob = await response.blob();

  if (blob.type !== "application/pdf") {
    throw new Error("The server did not return a valid PDF certificate.");
  }

  const url = window.URL.createObjectURL(blob);
  const link = document.createElement("a");

  link.href = url;
  link.download = "course-certificate.pdf";
  document.body.appendChild(link);
  link.click();
  link.remove();

  window.URL.revokeObjectURL(url);
}
