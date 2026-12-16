import { useState } from "react";
import Badge from "../../components/common/Badge";
import EmptyState from "../../components/common/EmptyState";
import { ConfirmDialog, Loaded, PageHeader } from "../../components/instructor/Shared";
import useLoad from "../../components/instructor/useLoad";
import { deleteCourseWithLessons, getAllCourses } from "../../services/instructorService";
import { formatPrice } from "../../utils/courseHelpers";

function Courses({ notify }) {
  const state = useLoad(getAllCourses);
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("all");
  const [target, setTarget] = useState(null);
  const [busy, setBusy] = useState(false);

  async function confirmDelete() {
    setBusy(true);
    try {
      await deleteCourseWithLessons(target._id);
      notify("Course deleted.");
    } catch (error) {
      notify(`Delete failed: ${error.message}`, "warning");
    }
    setBusy(false);
    setTarget(null);
    state.reload();
  }

  return (
    <>
      <PageHeader title="My Courses" subtitle="Search, edit and organise your courses.">
        <a className="lh-btn lh-btn--primary" href="#instructor/courses/new">Create course</a>
      </PageHeader>
      <Loaded state={state}>
        {(courses) => {
          const term = query.trim().toLowerCase();
          const shown = courses.filter(
            (c) =>
              (status === "all" || Boolean(c.isPublished) === (status === "published")) &&
              `${c.title} ${c.description}`.toLowerCase().includes(term)
          );
          return (
            <>
              <div className="in-filters">
                <input type="search" aria-label="Search courses" placeholder="Search courses" value={query} onChange={(e) => setQuery(e.target.value)} />
                <select aria-label="Filter by status" value={status} onChange={(e) => setStatus(e.target.value)}>
                  <option value="all">All statuses</option>
                  <option value="published">Published</option>
                  <option value="draft">Draft</option>
                </select>
              </div>
              {shown.length === 0 ? (
                <EmptyState
                  title={courses.length ? "No matching courses" : "No courses yet"}
                  description={courses.length ? "Try a different search or filter." : "Create your first course to get started."}
                />
              ) : (
                <ul className="in-list">
                  {shown.map((course) => (
                    <li className="in-panel in-row" key={course._id}>
                      <div className="in-grow">
                        <a href={`#instructor/courses/${course._id}`}>{course.title}</a>
                        <p className="in-clamp">{course.description}</p>
                        <div className="in-meta">
                          <Badge variant={course.isPublished ? "success" : "warning"}>
                            {course.isPublished ? "Published" : "Draft"}
                          </Badge>
                          <span>{formatPrice(course.price)}</span>
                        </div>
                      </div>
                      <div className="in-actions">
                        <a className="lh-btn lh-btn--soft lh-btn--sm" href={`#instructor/courses/${course._id}`}>View</a>
                        <a className="lh-btn lh-btn--secondary lh-btn--sm" href={`#instructor/courses/${course._id}/edit`}>Edit</a>
                        <button type="button" className="lh-btn lh-btn--danger-outline lh-btn--sm" onClick={() => setTarget(course)}>Delete</button>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </>
          );
        }}
      </Loaded>
      {target && (
        <ConfirmDialog
          title="Delete course?"
          message={`"${target.title}" and all of its lessons will be permanently deleted.`}
          busy={busy}
          onConfirm={confirmDelete}
          onCancel={() => setTarget(null)}
        />
      )}
    </>
  );
}

export default Courses;
