
import { useEffect, useState } from "react";
import { get } from "../../services/apiClient";
import { getAllCourses } from "../../services/instructorService";
import "./Quizzes.css";
import {
  createQuiz,
  getQuizResults,
} from "../../services/quizService";

const createEmptyQuestion = () => ({
  question: "",
  options: [
    { text: "", isCorrect: true },
    { text: "", isCorrect: false },
    { text: "", isCorrect: false },
    { text: "", isCorrect: false },
  ],
});

function Quizzes({ notify }) {
  const [courses, setCourses] = useState([]);
  const [courseId, setCourseId] = useState("");
  const [title, setTitle] = useState("");
  const [passPercentage, setPassPercentage] = useState(40);
  const [questions, setQuestions] = useState([createEmptyQuestion()]);
  const [quizzes, setQuizzes] = useState([]);
  const [results, setResults] = useState([]);
  const [selectedQuiz, setSelectedQuiz] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [loadingQuizzes, setLoadingQuizzes] = useState(false);
  const [loadingResults, setLoadingResults] = useState(false);

  useEffect(() => {
    async function loadCourses() {
      try {
        const data = await getAllCourses();
        setCourses(data);
        if (data.length) setCourseId(data[0]._id);
      } catch (error) {
        notify?.(error.message || "Unable to load courses.", "error");
      } finally {
        setLoading(false);
      }
    }

    loadCourses();
  }, [notify]);

  async function loadQuizzes(id) {
    if (!id) return;

    setLoadingQuizzes(true);
    setSelectedQuiz(null);
    setResults([]);

    try {
      const response = await get(
        `/quizzes/course/${encodeURIComponent(id)}`
      );
      setQuizzes(response.quizzes || []);
    } catch (error) {
      setQuizzes([]);
      notify?.(error.message || "Unable to load quizzes.", "error");
    } finally {
      setLoadingQuizzes(false);
    }
  }

  useEffect(() => {
    if (courseId) loadQuizzes(courseId);
  }, [courseId]);

  function updateQuestion(index, value) {
    setQuestions((previous) =>
      previous.map((item, i) =>
        i === index ? { ...item, question: value } : item
      )
    );
  }

  function updateOption(questionIndex, optionIndex, value) {
    setQuestions((previous) =>
      previous.map((question, i) =>
        i === questionIndex
          ? {
              ...question,
              options: question.options.map((option, j) =>
                j === optionIndex
                  ? { ...option, text: value }
                  : option
              ),
            }
          : question
      )
    );
  }

  function setCorrectOption(questionIndex, optionIndex) {
    setQuestions((previous) =>
      previous.map((question, i) =>
        i === questionIndex
          ? {
              ...question,
              options: question.options.map((option, j) => ({
                ...option,
                isCorrect: j === optionIndex,
              })),
            }
          : question
      )
    );
  }

  function addQuestion() {
    setQuestions((previous) => [
      ...previous,
      createEmptyQuestion(),
    ]);
  }

  function removeQuestion(index) {
    setQuestions((previous) =>
      previous.length > 1
        ? previous.filter((_, i) => i !== index)
        : previous
    );
  }

  async function handleSubmit(event) {
    event.preventDefault();

    if (!courseId || !title.trim()) {
      notify?.("Select a course and enter a quiz title.", "error");
      return;
    }

    const invalidQuestion = questions.some(
      (question) =>
        !question.question.trim() ||
        question.options.some((option) => !option.text.trim()) ||
        question.options.filter((option) => option.isCorrect).length !== 1
    );

    if (invalidQuestion) {
      notify?.(
        "Complete every question and all four options, and select the correct answer.",
        "error"
      );
      return;
    }

    setSaving(true);

    try {
      await createQuiz({
        title: title.trim(),
        courseId,
        passPercentage: Number(passPercentage),
        questions,
      });

      notify?.("Quiz created successfully!", "success");
      setTitle("");
      setPassPercentage(40);
      setQuestions([createEmptyQuestion()]);
      await loadQuizzes(courseId);
    } catch (error) {
      notify?.(error.message || "Unable to create quiz.", "error");
    } finally {
      setSaving(false);
    }
  }

  async function viewResults(quiz) {
    setSelectedQuiz(quiz);
    setResults([]);
    setLoadingResults(true);

    try {
      const response = await getQuizResults(quiz._id);
      const items =
        response.results ||
        response.quizResults ||
        response.data?.results ||
        [];

      setResults(Array.isArray(items) ? items : []);
    } catch (error) {
      notify?.(error.message || "Unable to load quiz results.", "error");
    } finally {
      setLoadingResults(false);
    }
  }

  if (loading) {
    return <p>Loading your courses...</p>;
  }

  return (
    <section className="lh-instructor-page lh-quiz-management">
  <div className="lh-page-header">
        <div>
          <h1>Quiz Management</h1>
          <p>Create assessments and review student performance.</p>
        </div>
      </div>

      {courses.length === 0 ? (
        <div className="lh-card">
          <h2>No courses available</h2>
          <p>Create a course before creating a quiz.</p>
          <a href="#instructor/courses/new">Create Course</a>
        </div>
      ) : (
        <>
          <div className="lh-card">
            <h2>Select Course</h2>
            <select
              value={courseId}
              onChange={(event) => setCourseId(event.target.value)}
            >
              {courses.map((course) => (
                <option key={course._id} value={course._id}>
                  {course.title}
                </option>
              ))}
            </select>
          </div>

          <div className="lh-card">
            <h2>Create a New Quiz</h2>

            <form onSubmit={handleSubmit}>
              <div className="lh-form-group">
                <label htmlFor="quiz-title">Quiz Title</label>
                <input
                  id="quiz-title"
                  value={title}
                  onChange={(event) => setTitle(event.target.value)}
                  placeholder="e.g. JavaScript Basics Quiz"
                  required
                />
              </div>

              <div className="lh-form-group">
                <label htmlFor="pass-percentage">
                  Passing Percentage
                </label>
                <input
                  id="pass-percentage"
                  type="number"
                  min="1"
                  max="100"
                  value={passPercentage}
                  onChange={(event) =>
                    setPassPercentage(event.target.value)
                  }
                  required
                />
              </div>

              <h3>Questions</h3>

              {questions.map((question, questionIndex) => (
                <div className="lh-card" key={questionIndex}>
                  <div className="lh-form-group">
                    <label>Question {questionIndex + 1}</label>
                    <input
                      value={question.question}
                      onChange={(event) =>
                        updateQuestion(questionIndex, event.target.value)
                      }
                      placeholder="Enter your question"
                      required
                    />
                  </div>

                  <p>Select the radio button beside the correct answer.</p>

                  {question.options.map((option, optionIndex) => (
                    <div
                      key={optionIndex}
                      className="lh-form-group"
                      style={{
                        display: "flex",
                        alignItems: "center",
                        gap: "12px",
                      }}
                    >
                      <input
                        type="radio"
                        name={`correct-${questionIndex}`}
                        checked={option.isCorrect}
                        onChange={() =>
                          setCorrectOption(questionIndex, optionIndex)
                        }
                        aria-label={`Option ${optionIndex + 1} is correct`}
                      />

                      <input
                        value={option.text}
                        onChange={(event) =>
                          updateOption(
                            questionIndex,
                            optionIndex,
                            event.target.value
                          )
                        }
                        placeholder={`Option ${optionIndex + 1}`}
                        required
                      />
                    </div>
                  ))}

                  {questions.length > 1 && (
                    <button
                      type="button"
                      onClick={() => removeQuestion(questionIndex)}
                    >
                      Remove Question
                    </button>
                  )}
                </div>
              ))}

              <button type="button" onClick={addQuestion}>
                + Add Another Question
              </button>

              <button type="submit" disabled={saving}>
                {saving ? "Creating Quiz..." : "Create Quiz"}
              </button>
            </form>
          </div>

          <div className="lh-card">
            <h2>Existing Quizzes</h2>

            {loadingQuizzes ? (
              <p>Loading quizzes...</p>
            ) : quizzes.length === 0 ? (
              <p>No quizzes have been created for this course yet.</p>
            ) : (
              quizzes.map((quiz) => (
                <div
                  key={quiz._id}
                  className="lh-card"
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    gap: "16px",
                    flexWrap: "wrap",
                  }}
                >
                  <div>
                    <h3>{quiz.title}</h3>
                    <p>
                      {quiz.questions?.length || quiz.totalQuestions || 0} questions
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => viewResults(quiz)}
                  >
                    View Results
                  </button>
                </div>
              ))
            )}
          </div>

          {selectedQuiz && (
            <div className="lh-card">
              <h2>Results: {selectedQuiz.title}</h2>

              <button
                type="button"
                onClick={() => setSelectedQuiz(null)}
              >
                Close Results
              </button>

              {loadingResults ? (
                <p>Loading student results...</p>
              ) : results.length === 0 ? (
                <p>No student submissions are available for this quiz yet.</p>
              ) : (
                <div style={{ overflowX: "auto" }}>
                  <table>
                    <thead>
                      <tr>
                        <th>Student</th>
                        <th>Score</th>
                        <th>Percentage</th>
                        <th>Result</th>
                        <th>Submitted</th>
                      </tr>
                    </thead>
                    <tbody>
                      {results.map((item) => (
                        <tr key={item._id}>
                          <td>
                            {item.studentId?.name ||
                              item.student?.name ||
                              item.studentName ||
                              "Student"}
                          </td>
                          <td>
                            {item.score ?? 0}/{item.totalQuestions ?? 0}
                          </td>
                          <td>{item.percentage ?? 0}%</td>
                          <td>
                            {item.passed ? "Passed" : "Not passed"}
                          </td>
                          <td>
                            {item.submittedAt
                              ? new Date(item.submittedAt).toLocaleDateString()
                              : "—"}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}
        </>
      )}
    </section>
  );
}

export default Quizzes;
