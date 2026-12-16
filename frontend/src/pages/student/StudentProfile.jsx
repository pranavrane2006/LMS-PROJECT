import { useEffect, useState } from "react";
import Badge from "../../components/common/Badge";
import EmptyState from "../../components/common/EmptyState";
import ProgressBar from "../../components/ProgressBar";
import { useStudent } from "../../context/StudentContext";
import { getCourseKey } from "../../utils/courseHelpers";
import "./StudentProfile.css";

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function getInitials(name) {
  const parts = String(name || "Student")
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length === 1) {
    return parts[0].slice(0, 2).toUpperCase();
  }
  return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
}

function formatActivityBadge(type) {
  switch (type) {
    case "enroll":
      return { label: "Enrolled", variant: "violet" };
    case "lesson_completed":
      return { label: "Lesson", variant: "success" };
    case "unenroll":
      return { label: "Removed", variant: "warning" };
    case "profile_updated":
      return { label: "Profile", variant: "navy" };
    default:
      return { label: "Activity", variant: "neutral" };
  }
}

function formatTimestamp(isoString) {
  if (!isoString) {
    return "";
  }
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) {
    return "";
  }
  return date.toLocaleString(undefined, {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

function validateForm(values) {
  const errors = {};
  const trimmedName = values.name.trim();
  const trimmedEmail = values.email.trim();
  const trimmedDept = values.department.trim();
  const trimmedYear = values.year.trim();

  if (trimmedName.length < 2) {
    errors.name = "Please enter your full name (at least 2 characters).";
  }

  if (!trimmedEmail) {
    errors.email = "Email address is required.";
  } else if (!EMAIL_REGEX.test(trimmedEmail)) {
    errors.email = "Please enter a valid email address.";
  }

  if (!trimmedDept) {
    errors.department = "Department is required.";
  }

  if (!trimmedYear) {
    errors.year = "Academic year is required.";
  }

  return errors;
}

function StudentProfile({ onNotify }) {
  const {
    usingFallbackCourses,
    enrolledCourses,
    lessonsByCourse,
    studentProfile,
    learningStats,
    recentActivities,
    loadLessonsForCourse,
    getCourseProgress,
    trackLastVisited,
    updateProfile,
  } = useStudent();

  const [editing, setEditing] = useState(false);
  const [formValues, setFormValues] = useState({
    name: studentProfile.name,
    email: studentProfile.email,
    department: studentProfile.department,
    year: studentProfile.year,
  });
  const [formErrors, setFormErrors] = useState({});

  useEffect(() => {
    if (usingFallbackCourses || enrolledCourses.length === 0) {
      return;
    }

    enrolledCourses.forEach((course) => {
      const id = getCourseKey(course);
      if (id && !Array.isArray(lessonsByCourse[id])) {
        loadLessonsForCourse(id);
      }
    });
  }, [enrolledCourses, lessonsByCourse, loadLessonsForCourse, usingFallbackCourses]);

  function startEditing() {
    setFormValues({
      name: studentProfile.name,
      email: studentProfile.email,
      department: studentProfile.department,
      year: studentProfile.year,
    });
    setFormErrors({});
    setEditing(true);
  }

  function cancelEditing() {
    setFormValues({
      name: studentProfile.name,
      email: studentProfile.email,
      department: studentProfile.department,
      year: studentProfile.year,
    });
    setFormErrors({});
    setEditing(false);
  }

  function handleChange(event) {
    const { name, value } = event.target;
    setFormValues((prev) => ({
      ...prev,
      [name]: value,
    }));

    if (formErrors[name]) {
      setFormErrors((prev) => {
        const next = { ...prev };
        delete next[name];
        return next;
      });
    }
  }

  function handleSave(event) {
    event.preventDefault();
    const errors = validateForm(formValues);
    if (Object.keys(errors).length > 0) {
      setFormErrors(errors);
      return;
    }

    updateProfile({
      name: formValues.name.trim(),
      email: formValues.email.trim(),
      department: formValues.department.trim(),
      year: formValues.year.trim(),
    });

    setEditing(false);
    setFormErrors({});
    onNotify?.("Profile updated successfully!", "success");
  }

  function handleOpenCourse(course) {
    const id = getCourseKey(course);
    if (id) {
      trackLastVisited(id);
    }
  }

  return (
    <div className="lh-page lh-profile-page">
      <div className="lh-container lh-profile-stack">
        <header className="lh-page-header">
          <div>
            <span className="lh-page-header__eyebrow">Student Account</span>
            <h1 className="lh-page-header__title">My Profile</h1>
            <p className="lh-page-header__subtitle">
              Manage your student details and review your verified learning progress.
            </p>
          </div>
          {!editing && (
            <button
              type="button"
              className="lh-btn lh-btn--primary"
              onClick={startEditing}
            >
              Edit Profile
            </button>
          )}
        </header>

        {/* Identity / Edit Profile Card */}
        <section className="lh-profile-card" aria-label="Student profile information">
          <div className="lh-profile-banner">
            <div className="lh-profile-avatar" aria-hidden="true">
              {getInitials(editing ? formValues.name : studentProfile.name)}
            </div>
            <div className="lh-profile-identity">
              <div className="lh-profile-identity__top">
                <h2 className="lh-profile-identity__name">
                  {studentProfile.name}
                </h2>
                <Badge variant="violet" size="md">
                  {studentProfile.studentId}
                </Badge>
              </div>
              <p className="lh-profile-identity__email">{studentProfile.email}</p>
              <div className="lh-profile-identity__tags">
                {studentProfile.department && (
                  <Badge variant="neutral">{studentProfile.department}</Badge>
                )}
                {studentProfile.year && (
                  <Badge variant="neutral">{studentProfile.year}</Badge>
                )}
              </div>
            </div>
          </div>

          {editing ? (
            <form className="lh-profile-form" onSubmit={handleSave} noValidate>
              <div className="lh-profile-form__grid">
                <div className="lh-field">
                  <label htmlFor="profile-name" className="lh-field__label">
                    Full Name
                  </label>
                  <input
                    id="profile-name"
                    name="name"
                    type="text"
                    className={`lh-field__input ${
                      formErrors.name ? "is-invalid" : ""
                    }`}
                    value={formValues.name}
                    onChange={handleChange}
                    aria-invalid={Boolean(formErrors.name)}
                    required
                  />
                  {formErrors.name && (
                    <span className="lh-field__error" role="alert">
                      {formErrors.name}
                    </span>
                  )}
                </div>

                <div className="lh-field">
                  <label htmlFor="profile-email" className="lh-field__label">
                    Email Address
                  </label>
                  <input
                    id="profile-email"
                    name="email"
                    type="email"
                    className={`lh-field__input ${
                      formErrors.email ? "is-invalid" : ""
                    }`}
                    value={formValues.email}
                    onChange={handleChange}
                    aria-invalid={Boolean(formErrors.email)}
                    required
                  />
                  {formErrors.email && (
                    <span className="lh-field__error" role="alert">
                      {formErrors.email}
                    </span>
                  )}
                </div>

                <div className="lh-field">
                  <label htmlFor="profile-dept" className="lh-field__label">
                    Department
                  </label>
                  <input
                    id="profile-dept"
                    name="department"
                    type="text"
                    className={`lh-field__input ${
                      formErrors.department ? "is-invalid" : ""
                    }`}
                    value={formValues.department}
                    onChange={handleChange}
                    aria-invalid={Boolean(formErrors.department)}
                    required
                  />
                  {formErrors.department && (
                    <span className="lh-field__error" role="alert">
                      {formErrors.department}
                    </span>
                  )}
                </div>

                <div className="lh-field">
                  <label htmlFor="profile-year" className="lh-field__label">
                    Academic Year
                  </label>
                  <input
                    id="profile-year"
                    name="year"
                    type="text"
                    className={`lh-field__input ${
                      formErrors.year ? "is-invalid" : ""
                    }`}
                    value={formValues.year}
                    onChange={handleChange}
                    aria-invalid={Boolean(formErrors.year)}
                    required
                  />
                  {formErrors.year && (
                    <span className="lh-field__error" role="alert">
                      {formErrors.year}
                    </span>
                  )}
                </div>

                <div className="lh-field lh-field--full">
                  <label htmlFor="profile-student-id" className="lh-field__label">
                    Student ID
                  </label>
                  <input
                    id="profile-student-id"
                    type="text"
                    className="lh-field__input lh-field__input--readonly"
                    value={studentProfile.studentId}
                    readOnly
                    disabled
                  />
                  <span className="lh-field__hint">
                    Student ID is assigned by your institution and cannot be edited.
                  </span>
                </div>
              </div>

              <div className="lh-profile-form__actions">
                <button
                  type="button"
                  className="lh-btn lh-btn--secondary"
                  onClick={cancelEditing}
                >
                  Cancel
                </button>
                <button type="submit" className="lh-btn lh-btn--primary">
                  Save Changes
                </button>
              </div>
            </form>
          ) : (
            <dl className="lh-profile-details-grid">
              <div className="lh-profile-detail">
                <dt>Full Name</dt>
                <dd>{studentProfile.name}</dd>
              </div>
              <div className="lh-profile-detail">
                <dt>Email Address</dt>
                <dd>{studentProfile.email}</dd>
              </div>
              <div className="lh-profile-detail">
                <dt>Student ID</dt>
                <dd>{studentProfile.studentId}</dd>
              </div>
              <div className="lh-profile-detail">
                <dt>Department</dt>
                <dd>{studentProfile.department || "Not specified"}</dd>
              </div>
              <div className="lh-profile-detail">
                <dt>Academic Year</dt>
                <dd>{studentProfile.year || "Not specified"}</dd>
              </div>
            </dl>
          )}
        </section>

        {/* Learning Statistics (Consistent with Dashboard) */}
        <section className="lh-section" aria-labelledby="profile-stats-heading">
          <div className="lh-section__header">
            <div>
              <h2 id="profile-stats-heading" className="lh-section__title">
                Learning Statistics
              </h2>
              <p className="lh-section__subtitle">
                Live summary synced with your dashboard and course progress.
              </p>
            </div>
          </div>

          <div className="lh-profile-stats">
            <div className="lh-profile-stat">
              <p className="lh-profile-stat__value">
                {learningStats.enrolledCount}
              </p>
              <p className="lh-profile-stat__label">Enrolled Courses</p>
            </div>

            <div className="lh-profile-stat">
              <p className="lh-profile-stat__value">
                {learningStats.completedLessonsCount}
              </p>
              <p className="lh-profile-stat__label">Completed Lessons</p>
            </div>

            <div className="lh-profile-stat">
              <p className="lh-profile-stat__value">
                {learningStats.averageProgress}%
              </p>
              <p className="lh-profile-stat__label">Overall Progress</p>
            </div>

            <div className="lh-profile-stat">
              <p className="lh-profile-stat__value">
                {learningStats.completedCoursesCount}
              </p>
              <p className="lh-profile-stat__label">Completed Courses</p>
            </div>
          </div>
        </section>

        {/* Activity & Enrolled Progress Split */}
        <div className="lh-profile-bottom-grid">
          <section
            className="lh-profile-panel"
            aria-labelledby="recent-activity-heading"
          >
            <div className="lh-profile-panel__header">
              <h2 id="recent-activity-heading" className="lh-profile-panel__title">
                Recent Learning Activity
              </h2>
              <span className="lh-profile-panel__count">
                {recentActivities.length}
              </span>
            </div>

            {recentActivities.length > 0 ? (
              <ul className="lh-activity-list">
                {recentActivities.map((activity) => {
                  const badge = formatActivityBadge(activity.type);
                  const timeLabel = formatTimestamp(activity.timestamp);

                  return (
                    <li key={activity.id} className="lh-activity-item">
                      <Badge variant={badge.variant}>{badge.label}</Badge>
                      <span className="lh-activity-item__message">
                        {activity.message}
                      </span>
                      {timeLabel && (
                        <time
                          className="lh-activity-item__time"
                          dateTime={activity.timestamp}
                        >
                          {timeLabel}
                        </time>
                      )}
                    </li>
                  );
                })}
              </ul>
            ) : (
              <EmptyState
                compact
                title="No learning activity yet"
                description="Enroll in a course or complete lessons to see your activity timeline here."
                actionLabel="Explore Courses"
                actionHref="#available"
              />
            )}
          </section>

          <section
            className="lh-profile-panel"
            aria-labelledby="course-progress-heading"
          >
            <div className="lh-profile-panel__header">
              <h2 id="course-progress-heading" className="lh-profile-panel__title">
                Course Progress
              </h2>
              <a href="#courses" className="lh-section__link">
                My Courses →
              </a>
            </div>

            {enrolledCourses.length > 0 ? (
              <div className="lh-profile-courses">
                {enrolledCourses.map((course) => {
                  const id = getCourseKey(course);
                  const progress = getCourseProgress(course);

                  return (
                    <div key={id} className="lh-profile-course-row">
                      <div className="lh-profile-course-row__head">
                        <span className="lh-profile-course-row__title">
                          {course.title}
                        </span>
                        <a
                          href={`#learning/${encodeURIComponent(id)}`}
                          className="lh-btn lh-btn--soft lh-btn--sm"
                          onClick={() => handleOpenCourse(course)}
                        >
                          Open
                        </a>
                      </div>
                      <ProgressBar
                        percentage={progress.percentage}
                        sublabel={
                          progress.totalLessons > 0
                            ? `${progress.completedCount} of ${progress.totalLessons} lessons completed`
                            : "Ready to start"
                        }
                        size="sm"
                      />
                    </div>
                  );
                })}
              </div>
            ) : (
              <EmptyState
                compact
                title="No enrolled courses"
                description="Enroll in a course to track lesson completion here."
                actionLabel="Browse Courses"
                actionHref="#available"
              />
            )}
          </section>
        </div>
      </div>
    </div>
  );
}

export default StudentProfile;
