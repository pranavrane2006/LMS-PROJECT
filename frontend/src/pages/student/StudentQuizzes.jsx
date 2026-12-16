
import { useEffect, useState } from "react";
import { get, request } from "../../services/apiClient";

function StudentQuizzes({ onNotify }) {
  const [courses, setCourses] = useState([]);
  const [selectedCourse, setSelectedCourse] = useState(null);
  const [quizzes, setQuizzes] = useState([]);
  const [quiz, setQuiz] = useState(null);
  const [answers, setAnswers] = useState({});
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    async function loadCourses() {
      try {
        const response = await get("/enrollments/my-courses");
        const items = response.enrollments || response.courses || [];
        setCourses(items);
      } catch (error) {
        onNotify?.(error.message || "Unable to load enrolled courses.", "error");
      } finally {
        setLoading(false);
      }
    }

    loadCourses();
  }, [onNotify]);

  async function loadCourseQuizzes(course) {
    const courseData = course.course || course;
    setSelectedCourse(courseData);
    setQuiz(null);
    setResult(null);
    setQuizzes([]);
    setLoading(true);

    try {
      const response = await get(
        `/quizzes/course/${encodeURIComponent(courseData._id)}`
      );
      setQuizzes(response.quizzes || []);
    } catch (error) {
      onNotify?.(error.message || "Unable to load course quizzes.", "error");
    } finally {
      setLoading(false);
    }
  }

  async function loadQuiz(quizId) {
    setLoading(true);
    setQuiz(null);
    setResult(null);
    setAnswers({});

    try {
      const response = await get(`/quizzes/${encodeURIComponent(quizId)}`);
      setQuiz(response.quiz || response);
    } catch (error) {
      onNotify?.(error.message || "Unable to load quiz.", "error");
    } finally {
      setLoading(false);
    }
  }

  function selectAnswer(questionId, optionId) {
    setAnswers((previous) => ({
      ...previous,
      [questionId]: optionId,
    }));
  }

  async function handleSubmit(event) {
    event.preventDefault();
    if (!quiz) return;

    if (quiz.questions.some((question) => !answers[question._id])) {
      onNotify?.("Please answer every question before submitting.", "warning");
      return;
    }

    setSubmitting(true);

    try {
      const formattedAnswers = quiz.questions.map((question) => ({
        questionId: question._id,
        selectedOptionId: answers[question._id],
      }));

      const response = await request(
        `/quizzes/${encodeURIComponent(quiz._id)}/submit`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ answers: formattedAnswers }),
        }
      );

      setResult(response.result);
      onNotify?.("Quiz submitted successfully!", "success");
    } catch (error) {
      onNotify?.(error.message || "Unable to submit quiz.", "error");
    } finally {
      setSubmitting(false);
    }
  }

  if (loading && courses.length === 0) {
    return <div className="lh-page"><div className="lh-container">Loading your quizzes...</div></div>;
  }

  return (
    <section className="lh-page">
      <div className="lh-container">
        <h1>My Quizzes</h1>
        <p>Take assessments for your enrolled courses.</p>

        {result ? (
          <div className="lh-card">
            <h2>Quiz Result</h2>
            <p>Score: {result.score} / {result.totalQuestions}</p>
            <p>Percentage: {result.percentage}%</p>
            <h3>{result.passed ? "Congratulations! You Passed." : "Keep Practising!"}</h3>
            <button type="button" onClick={() => {
              setQuiz(null);
              setResult(null);
              setAnswers({});
            }}>
              Back to Quizzes
            </button>
          </div>
        ) : quiz ? (
          <form className="lh-card" onSubmit={handleSubmit}>
            <button type="button" onClick={() => setQuiz(null)}>
              ← Back to Quiz List
            </button>
            <h2>{quiz.title}</h2>

            {quiz.questions.map((question, index) => (
              <div className="lh-card" key={question._id}>
                <h3>{index + 1}. {question.question}</h3>

                {question.options.map((option) => (
                  <label
                    key={option._id}
                    style={{ display: "flex", gap: "10px", padding: "10px", cursor: "pointer" }}
                  >
                    <input
                      type="radio"
                      name={`question-${question._id}`}
                      checked={answers[question._id] === option._id}
                      onChange={() => selectAnswer(question._id, option._id)}
                    />
                    {option.text}
                  </label>
                ))}
              </div>
            ))}

            <button type="submit" disabled={submitting}>
              {submitting ? "Submitting..." : "Submit Quiz"}
            </button>
          </form>
        ) : selectedCourse ? (
          <div className="lh-card">
            <button type="button" onClick={() => {
              setSelectedCourse(null);
              setQuizzes([]);
            }}>
              ← Back to Courses
            </button>
            <h2>{selectedCourse.title}</h2>

            {loading ? <p>Loading quizzes...</p> : quizzes.length === 0 ? (
              <p>No quizzes have been published for this course yet.</p>
            ) : (
              quizzes.map((item) => (
                <div className="lh-card" key={item._id}>
                  <h3>{item.title}</h3>
                  <p>Passing score: {item.passPercentage}%</p>
                  <button type="button" onClick={() => loadQuiz(item._id)}>
                    Start Quiz
                  </button>
                </div>
              ))
            )}
          </div>
        ) : (
          <div className="lh-card">
            <h2>Your Enrolled Courses</h2>
            {courses.length === 0 ? (
              <p>Enroll in a course to access its quizzes.</p>
            ) : (
              courses.map((item) => {
                const course = item.course || item;
                return (
                  <div className="lh-card" key={course._id}>
                    <h3>{course.title}</h3>
                    <button type="button" onClick={() => loadCourseQuizzes(item)}>
                      View Quizzes
                    </button>
                  </div>
                );
              })
            )}
          </div>
        )}
      </div>
    </section>
  );
}

export default StudentQuizzes;
