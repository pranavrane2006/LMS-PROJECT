import { useCallback, useState } from "react";
import { Field, Loaded, PageHeader } from "../../components/instructor/Shared";
import useLoad from "../../components/instructor/useLoad";
import { validateLesson } from "../../components/instructor/validation";
import {
  createLesson,
  getLessonById,
  getLessonsByCourse,
  updateLesson,
} from "../../services/instructorService";

function Form({ lesson, nextOrder, courseId, lessonId, notify }) {
  const [values, setValues] = useState({
    title: lesson?.title ?? "",
    description: lesson?.description ?? "",
    videoUrl: lesson?.videoUrl ?? "",
    content: lesson?.content ?? "",
    order: String(lesson?.order ?? nextOrder),
    duration: String(lesson?.duration ?? 0),
  });
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const [serverError, setServerError] = useState(null);
  const back = `#instructor/courses/${courseId}`;

  const change = ({ target }) => setValues((v) => ({ ...v, [target.name]: target.value }));

  async function submit(event) {
    event.preventDefault();
    const found = validateLesson(values);
    setErrors(found);
    if (Object.keys(found).length) return;

    const body = {
      title: values.title.trim(),
      description: values.description.trim(),
      videoUrl: values.videoUrl.trim(),
      content: values.content.trim(),
      order: Number(values.order),
      duration: Number(values.duration || 0),
    };
    setSaving(true);
    setServerError(null);
    try {
      if (lessonId) await updateLesson(lessonId, body);
      else await createLesson({ ...body, course: courseId });
      notify(lessonId ? "Lesson updated." : "Lesson added.");
      window.location.hash = back;
    } catch (error) {
      setServerError(error.message);
      setSaving(false);
    }
  }

  const field = (name) => ({ name, value: values[name], onChange: change, error: errors[name] });

  return (
    <form className="in-panel in-form" onSubmit={submit} noValidate>
      {serverError && <p className="in-alert" role="alert">{serverError}</p>}
      <Field label="Title" {...field("title")} />
      <Field label="Short description (optional)" as="textarea" rows="3" {...field("description")} />
      <Field label="Video URL (optional)" type="url" {...field("videoUrl")} />
      <Field label="Lesson content (optional)" as="textarea" rows="8" {...field("content")} />
      <Field label="Order" type="number" min="1" step="1" {...field("order")} />
      <Field label="Duration in minutes" type="number" min="0" {...field("duration")} />
      <div className="in-actions">
        <button type="submit" className="lh-btn lh-btn--primary" disabled={saving}>
          {saving ? "Saving..." : lessonId ? "Save changes" : "Add lesson"}
        </button>
        <a className="lh-btn lh-btn--secondary" href={back}>Cancel</a>
      </div>
    </form>
  );
}

function LessonForm({ courseId, lessonId, notify }) {
  const load = useCallback(async () => {
    if (lessonId) {
      const lesson = await getLessonById(lessonId);
      if (lesson.course !== courseId) throw new Error("This lesson does not belong to this course.");
      return { lesson };
    }
    const lessons = await getLessonsByCourse(courseId);
    return { nextOrder: Math.max(0, ...lessons.map((l) => l.order || 0)) + 1 };
  }, [courseId, lessonId]);
  const state = useLoad(load);

  return (
    <>
      <PageHeader title={lessonId ? "Edit lesson" : "Add lesson"} />
      <Loaded state={state}>
        {(data) => <Form {...data} courseId={courseId} lessonId={lessonId} notify={notify} />}
      </Loaded>
    </>
  );
}

export default LessonForm;
