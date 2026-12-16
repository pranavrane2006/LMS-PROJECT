const isWebUrl = (value) => {
  try {
    return ["http:", "https:"].includes(new URL(value).protocol);
  } catch {
    return false;
  }
};

export { isWebUrl };

export function validateCourse(v) {
  const errors = {};
  if (!v.title.trim()) errors.title = "Title is required.";
  if (!v.description.trim()) errors.description = "Description is required.";
  if (v.price !== "" && !(Number(v.price) >= 0)) errors.price = "Price must be 0 or more.";
  if (v.thumbnail.trim() && !isWebUrl(v.thumbnail.trim())) {
    errors.thumbnail = "Enter a full http:// or https:// address.";
  }
  return errors;
}

export function validateLesson(v) {
  const errors = {};
  if (!v.title.trim()) errors.title = "Title is required.";
  if (!(Number.isInteger(Number(v.order)) && Number(v.order) >= 1)) {
    errors.order = "Order must be a whole number from 1.";
  }
  if (v.duration !== "" && !(Number(v.duration) >= 0)) {
    errors.duration = "Duration must be 0 or more.";
  }
  if (v.videoUrl.trim() && !isWebUrl(v.videoUrl.trim())) {
    errors.videoUrl = "Enter a full http:// or https:// address.";
  }
  return errors;
}
