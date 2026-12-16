import Badge from "../../components/common/Badge";
import EmptyState from "../../components/common/EmptyState";
import { Loaded, PageHeader } from "../../components/instructor/Shared";
import useLoad from "../../components/instructor/useLoad";
import { getAllCourses, getLessonsByCourse } from "../../services/instructorService";

async function loadDashboard() {
  const courses = await getAllCourses();
  // There is no lesson-count endpoint, so lessons are fetched per course.
  const results = await Promise.allSettled(courses.map((c) => getLessonsByCourse(c._id)));
  const failed = results.some((r) => r.status === "rejected");
  const lessonTotal = failed ? null : results.reduce((sum, r) => sum + r.value.length, 0);
  return { courses, lessonTotal };
}

function Dashboard() {
  const state = useLoad(loadDashboard);

  return (
    <>
      <PageHeader title="Dashboard" subtitle="An overview of courses and lessons.">
        <a className="lh-btn lh-btn--primary" href="#instructor/courses/new">Create course</a>
        <a className="lh-btn lh-btn--secondary" href="#instructor/courses">Manage courses</a>
      </PageHeader>
      <Loaded state={state}>
        {({ courses, lessonTotal }) => {
          const published = courses.filter((c) => c.isPublished).length;
          const stats = [
            ["Total courses", courses.length],
            ["Published", published],
            ["Drafts", courses.length - published],
            ["Total lessons", lessonTotal ?? "Unavailable"],
          ];
          const recent = [...courses]
            .sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0))
            .slice(0, 5);
          return (
            <>
              <dl className="in-stats">
                {stats.map(([label, value]) => (
                  <div className="in-panel" key={label}>
                    <dt>{label}</dt>
                    <dd>{value}</dd>
                  </div>
                ))}
              </dl>
              <h2 className="in-section-title">Recently created</h2>
              {recent.length === 0 ? (
                <EmptyState title="No courses yet" description="Create your first course to get started." actionLabel="Create course" actionHref="#instructor/courses/new" />
              ) : (
                <ul className="in-list">
                  {recent.map((course) => (
                    <li className="in-panel in-row" key={course._id}>
                      <a href={`#instructor/courses/${course._id}`}>{course.title}</a>
                      <Badge variant={course.isPublished ? "success" : "warning"}>
                        {course.isPublished ? "Published" : "Draft"}
                      </Badge>
                    </li>
                  ))}
                </ul>
              )}
            </>
          );
        }}
      </Loaded>
    </>
  );
}

export default Dashboard;
