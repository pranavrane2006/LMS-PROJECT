
import { get, request } from "./apiClient";

export async function createQuiz(fields) {
  return request("/quizzes", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(fields),
  });
}

export async function getQuiz(quizId) {
  return get(`/quizzes/${encodeURIComponent(quizId)}`);
}

export async function submitQuiz(quizId, answers) {
  return request(`/quizzes/${encodeURIComponent(quizId)}/submit`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ answers }),
  });
}

export async function getQuizResults(quizId) {
  return get(`/quizzes/results/${encodeURIComponent(quizId)}`);
}
