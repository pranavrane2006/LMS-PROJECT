import { useMemo, useState } from "react";
import CourseCard from "../../components/CourseCard";
import EmptyState from "../../components/common/EmptyState";
import LoadingState from "../../components/common/LoadingState";
import { useStudent } from "../../context/StudentContext";
import { getCourseKey, navigateToHash } from "../../utils/courseHelpers";
import "./AvailableCourses.css";

function AvailableCourses({ onNotify }) {
  const {
    courses,
    coursesLoading,
    isEnrolled,
    enrollCourse,
    trackLastVisited,
  } = useStudent();

  const [search, setSearch] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("All");
  const [sortBy, setSortBy] = useState("default");

  const categories = useMemo(() => {
    const unique = new Set();
    courses.forEach((course) => {
      if (typeof course?.category === "string" && course.category.trim()) {
        unique.add(course.category.trim());
      }
    });
    return Array.from(unique);
  }, [courses]);

  const hasPriceData = useMemo(
    () =>
      courses.some(
        (course) => typeof course?.price === "number" && !Number.isNaN(course.price)
      ),
    [courses]
  );

  const filteredAndSortedCourses = useMemo(() => {
    const query = search.trim().toLowerCase();

    const filtered = courses.filter((course) => {
      const titleMatch = String(course?.title || "")
        .toLowerCase()
        .includes(query);
      const descriptionMatch = String(course?.description || "")
        .toLowerCase()
        .includes(query);

      const matchesSearch = !query || titleMatch || descriptionMatch;

      const matchesCategory =
        categories.length === 0 ||
        selectedCategory === "All" ||
        course?.category === selectedCategory;

      return matchesSearch && matchesCategory;
    });

    const sorted = [...filtered];
    if (sortBy === "title-asc") {
      sorted.sort((a, b) =>
        String(a?.title || "").localeCompare(String(b?.title || ""))
      );
    } else if (sortBy === "title-desc") {
      sorted.sort((a, b) =>
        String(b?.title || "").localeCompare(String(a?.title || ""))
      );
    } else if (sortBy === "price-asc" && hasPriceData) {
      sorted.sort((a, b) => (Number(a?.price) || 0) - (Number(b?.price) || 0));
    } else if (sortBy === "price-desc" && hasPriceData) {
      sorted.sort((a, b) => (Number(b?.price) || 0) - (Number(a?.price) || 0));
    }

    return sorted;
  }, [courses, search, selectedCategory, sortBy, categories.length, hasPriceData]);

  const hasActiveFilters =
    search.trim() !== "" || selectedCategory !== "All" || sortBy !== "default";

  function resetFilters() {
    setSearch("");
    setSelectedCategory("All");
    setSortBy("default");
  }

  function handleEnroll(course) {
    const result = enrollCourse(course);
    onNotify?.(result.message, result.enrolled ? "success" : "info");
  }

  function handleContinue(course) {
    const id = getCourseKey(course);
    if (id) {
      trackLastVisited(id);
      navigateToHash(`#learning/${encodeURIComponent(id)}`);
      return;
    }
    navigateToHash("#learning");
  }

  function handleViewDetails(course) {
    const id = getCourseKey(course);
    if (id) {
      trackLastVisited(id);
      navigateToHash(`#details/${encodeURIComponent(id)}`);
      return;
    }
    navigateToHash("#details");
  }

  return (
    <div className="lh-page lh-catalog-page">
      <div className="lh-container lh-catalog-stack">
        <header className="lh-page-header">
          <div>
            <span className="lh-page-header__eyebrow">Course Catalog</span>
            <h1 className="lh-page-header__title">Explore Available Courses</h1>
            <p className="lh-page-header__subtitle">
              Discover courses across our curriculum and enroll to start tracking your progress.
            </p>
          </div>
          <a href="#courses" className="lh-btn lh-btn--secondary">
            View My Courses
          </a>
        </header>

        {/* Search, Category & Sort Controls */}
        <section className="lh-toolbar" aria-label="Course search and filters">
          <div className="lh-toolbar__row">
            <div className="lh-search-field">
              <svg
                className="lh-search-field__icon"
                width="18"
                height="18"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <circle cx="11" cy="11" r="8" />
                <line x1="21" y1="21" x2="16.65" y2="16.65" />
              </svg>
              <input
                type="search"
                className="lh-search-field__input"
                placeholder="Search courses by title or description..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                aria-label="Search courses"
              />
            </div>

            <div className="lh-toolbar__controls">
              <label className="lh-select-wrap">
                <span className="sr-only">Sort courses</span>
                <select
                  className="lh-select"
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value)}
                  aria-label="Sort courses"
                >
                  <option value="default">Sort: Featured</option>
                  <option value="title-asc">Title: A to Z</option>
                  <option value="title-desc">Title: Z to A</option>
                  {hasPriceData && (
                    <option value="price-asc">Price: Low to High</option>
                  )}
                  {hasPriceData && (
                    <option value="price-desc">Price: High to Low</option>
                  )}
                </select>
              </label>

              {hasActiveFilters && (
                <button
                  type="button"
                  className="lh-btn lh-btn--ghost"
                  onClick={resetFilters}
                >
                  Reset Filters
                </button>
              )}
            </div>
          </div>

          {categories.length > 0 && (
            <div className="lh-chip-group" role="group" aria-label="Filter by category">
              {["All", ...categories].map((category) => {
                const active = selectedCategory === category;
                return (
                  <button
                    key={category}
                    type="button"
                    className={`lh-chip ${active ? "is-active" : ""}`}
                    onClick={() => setSelectedCategory(category)}
                    aria-pressed={active}
                  >
                    {category === "All" ? "All Categories" : category}
                  </button>
                );
              })}
            </div>
          )}
        </section>

        <div className="lh-results-bar">
          <p className="lh-results-bar__count">
            Showing <strong>{filteredAndSortedCourses.length}</strong> of{" "}
            <strong>{courses.length}</strong>{" "}
            {courses.length === 1 ? "course" : "courses"}
          </p>
        </div>

        {coursesLoading ? (
          <LoadingState count={6} message="Loading available courses..." />
        ) : courses.length === 0 ? (
          <EmptyState
            title="No courses available right now"
            description="Courses published by instructors will appear here once they are ready."
            actionLabel="Back to Dashboard"
            actionHref="#dashboard"
          />
        ) : filteredAndSortedCourses.length > 0 ? (
          <div className="lh-course-grid">
            {filteredAndSortedCourses.map((course) => (
              <CourseCard
                key={getCourseKey(course)}
                course={course}
                variant="catalog"
                enrolled={isEnrolled(course)}
                onEnroll={handleEnroll}
                onContinue={handleContinue}
                onViewDetails={handleViewDetails}
              />
            ))}
          </div>
        ) : (
          <EmptyState
            title="No matching courses found"
            description="Try adjusting your search keywords or clearing your category filters."
            actionLabel="Reset All Filters"
            onAction={resetFilters}
          />
        )}
      </div>
    </div>
  );
}

export default AvailableCourses;
