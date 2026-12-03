import { useCallback, useState } from "react";
import { Field, Loaded, PageHeader } from "../../components/instructor/Shared";
import useLoad from "../../components/instructor/useLoad";
import { validateCourse } from "../../components/instructor/validation";
import { createCourse, getCourseById, updateCourse } from "../../services/instructorService";

function Form({ course, courseId, notify }) {
  const [values, setValues] = useState({
    title: course?.title ?? "",
    description: course?.description ?? "",
    price: String(course?.price ?? 0),
    thumbnail: course?.thumbnail ?? "",
    isPublished: Boolean(course?.isPublished),
  });
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const [serverError, setServerError] = useState(null);

  const change = ({ target }) =>
    setValues((v) => ({ ...v, [target.name]: target.type === "checkbox" ? target.checked : target.value }));

  async function submit(event) {
    event.preventDefault();
    const found = validateCourse(values);
    setErrors(found);
    if (Object.keys(found).length) return;

    const body = {
      title: values.title.trim(),
      description: values.description.trim(),
      price: Number(values.price || 0),
      thumbnail: values.thumbnail.trim(),
      isPublished: values.isPublished,
    };
    setSaving(true);
    setServerError(null);
    try {
      let savedId = courseId;
      if (courseId) {
        await updateCourse(courseId, body);
        notify("Course updated.");
      } else {
        const result = await createCourse(body);
        savedId = result.course._id;
        if (result.publishError) {
          notify(`Course saved as a draft. Publishing failed: ${result.publishError}`, "warning");
        } else {
          notify("Course created.");
        }
      }
      window.location.hash = `#instructor/courses/${savedId}`;
    } catch (error) {
      setServerError(error.message);
      setSaving(false);
    }
  }

  return (
    <form className="in-panel in-form" onSubmit={submit} noValidate>
      {serverError && <p className="in-alert" role="alert">{serverError}</p>}
      <Field label="Title" name="title" value={values.title} onChange={change} error={errors.title} />
      <Field label="Description" name="description" as="textarea" rows="5" value={values.description} onChange={change} error={errors.description} />
      <Field label="Price" name="price" type="number" min="0" step="0.01" value={values.price} onChange={change} error={errors.price} hint="Use 0 for a free course." />
      <Field label="Thumbnail URL (optional)" name="thumbnail" type="url" value={values.thumbnail} onChange={change} error={errors.thumbnail} />
      <label className="in-check">
        <input type="checkbox" name="isPublished" checked={values.isPublished} onChange={change} />
        Published (visible to students)
      </label>
      <div className="in-actions">
        <button type="submit" className="lh-btn lh-btn--primary" disabled={saving}>
          {saving ? "Saving..." : courseId ? "Save changes" : "Create course"}
        </button>
        <a className="lh-btn lh-btn--secondary" href={courseId ? `#instructor/courses/${courseId}` : "#instructor/courses"}>Cancel</a>
      </div>
    </form>
  );
}

function CourseForm({ courseId, notify }) {
  const load = useCallback(
    () => (courseId ? getCourseById(courseId) : Promise.resolve(null)),
    [courseId]
  );
  const state = useLoad(load);

  return (
    <>
      <PageHeader title={courseId ? "Edit course" : "Create course"} />
      <Loaded state={state}>
        {(course) => <Form course={course} courseId={courseId} notify={notify} />}
      </Loaded>
    </>
  );
}

export default CourseForm;
