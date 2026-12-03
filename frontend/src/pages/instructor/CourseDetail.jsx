import { useCallback, useState } from "react";
import Badge from "../../components/common/Badge";
import EmptyState from "../../components/common/EmptyState";
import { ConfirmDialog, Loaded, PageHeader } from "../../components/instructor/Shared";
import useLoad from "../../components/instructor/useLoad";
import { isWebUrl } from "../../components/instructor/validation";
import {
  deleteCourseWithLessons,
  deleteLesson,
  getCourseById,
  getLessonsByCourse,
  saveLessonOrder,
} from "../../services/instructorService";
import { formatDurationMinutes, formatPrice } from "../../utils/courseHelpers";

function CourseDetail({ courseId, notify }) {
  const load = useCallback(async () => {
    const [course, lessons] = await Promise.all([
      getCourseById(courseId),
      getLessonsByCourse(courseId),
    ]);
    return { course, lessons };
  }, [courseId]);
  const state = useLoad(load);
  const [target, setTarget] = useState(null); // { type, item }
  const [busy, setBusy] = useState(false);

  async function run(action, success) {
    setBusy(true);
    let ok = false;
    try {
      await action();
      notify(success);
      ok = true;
    } catch (error) {
      notify(error.message, "warning");
    }
    setBusy(false);
    setTarget(null);
    return ok;
  }

  async function confirmDelete() {
    if (target.type === "course") {
      const ok = await run(() => deleteCourseWithLessons(courseId), "Course deleted.");
      if (ok) window.location.hash = "#instructor/courses";
      else state.reload();
    } else {
      await run(() => deleteLesson(target.item._id), "Lesson deleted.");
      state.reload();
    }
  }

  async function move(lessons, index, step) {
    const next = [...lessons];
    [next[index], next[index + step]] = [next[index + step], next[index]];
    await run(() => saveLessonOrder(next), "Lesson order saved.");
    state.reload();
  }

  return (
    <Loaded state={state}>
      {({ course, lessons }) => {
        const nextOrder = lessons.length;
        return (
          <>
            <PageHeader title={course.title}>
              <a className="lh-btn lh-btn--secondary" href={`#instructor/courses/${courseId}/edit`}>Edit course</a>
              <button type="button" className="lh-btn lh-btn--danger-outline" onClick={() => setTarget({ type: "course", item: course })}>
                Delete course
              </button>
            </PageHeader>

            <section className="in-panel">
              <div className="in-meta">
                <Badge variant={course.isPublished ? "success" : "warning"}>
                  {course.isPublished ? "Published" : "Draft"}
                </Badge>
                <span>{formatPrice(course.price)}</span>
                <span>{nextOrder} {nextOrder === 1 ? "lesson" : "lessons"}</span>
              </div>
              <p className="in-prewrap">{course.description}</p>
            </section>

            <div className="in-row in-section-title">
              <h2>Curriculum</h2>
              <a className="lh-btn lh-btn--primary" href={`#instructor/courses/${courseId}/lessons/new`}>Add lesson</a>
            </div>

            {lessons.length === 0 ? (
              <EmptyState title="No lessons yet" description="Add the first lesson to build this curriculum." />
            ) : (
              <ol className="in-list">
                {lessons.map((lesson, index) => (
                  <li className="in-panel in-row" key={lesson._id}>
                    <span className="in-number">{index + 1}</span>
                    <div className="in-grow">
                      <strong>{lesson.title}</strong>
                      {lesson.description && <p>{lesson.description}</p>}
                      <div className="in-meta">
                        {formatDurationMinutes(lesson.duration) && <span>{formatDurationMinutes(lesson.duration)}</span>}
                        {lesson.videoUrl && isWebUrl(lesson.videoUrl) && (
                          <a href={lesson.videoUrl} target="_blank" rel="noreferrer">Open video</a>
                        )}
                      </div>
                      {lesson.content && (
                        <details>
                          <summary>Lesson content</summary>
                          <p className="in-prewrap">{lesson.content}</p>
                        </details>
                      )}
                    </div>
                    <div className="in-actions">
                      <button type="button" className="lh-btn lh-btn--ghost lh-btn--sm" aria-label={`Move ${lesson.title} up`} disabled={busy || index === 0} onClick={() => move(lessons, index, -1)}>↑</button>
                      <button type="button" className="lh-btn lh-btn--ghost lh-btn--sm" aria-label={`Move ${lesson.title} down`} disabled={busy || index === lessons.length - 1} onClick={() => move(lessons, index, 1)}>↓</button>
                      <a className="lh-btn lh-btn--secondary lh-btn--sm" href={`#instructor/courses/${courseId}/lessons/${lesson._id}/edit`}>Edit</a>
                      <button type="button" className="lh-btn lh-btn--danger-outline lh-btn--sm" disabled={busy} onClick={() => setTarget({ type: "lesson", item: lesson })}>Delete</button>
                    </div>
                  </li>
                ))}
              </ol>
            )}

            {target && (
              <ConfirmDialog
                title={`Delete ${target.type}?`}
                message={
                  target.type === "course"
                    ? `"${target.item.title}" and all of its lessons will be permanently deleted.`
                    : `"${target.item.title}" will be permanently deleted.`
                }
                busy={busy}
                onConfirm={confirmDelete}
                onCancel={() => setTarget(null)}
              />
            )}
          </>
        );
      }}
    </Loaded>
  );
}

export default CourseDetail;
