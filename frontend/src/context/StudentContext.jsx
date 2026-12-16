import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import mockCourses from "../data/courses";
import { getCurrentUser } from "../services/authService";
import {
  getLessonsByCourse,
  getPublishedCourses,
} from "../services/courseService";
import {
  enrollInCourse,
  getMyEnrolledCourses,
} from "../services/enrollmentService";

const STORAGE_KEYS = {
  ENROLLED_COURSES: "learnhub_enrolled_course_ids",
  COMPLETED_LESSONS: "learnhub_completed_lessons_by_course",
  PROFILE: "learnhub_student_profile",
  LAST_VISITED: "learnhub_last_visited",
  LAST_LESSON_BY_COURSE: "learnhub_last_lesson_by_course",
  RECENT_ACTIVITIES: "learnhub_recent_activities",
};

const DEFAULT_PROFILE = {
  name: "Student Name",
  email: "student@example.com",
  studentId: "STU2026001",
  department: "CSE - AIML",
  year: "2nd Year",
};

const DEFAULT_LAST_VISITED = {
  courseId: null,
  lessonId: null,
  visitedAt: null,
};

const MAX_RECENT_ACTIVITIES = 20;

// eslint-disable-next-line react-refresh/only-export-components
export const StudentContext = createContext(null);

function normalizeId(itemOrId) {
  if (itemOrId === null || itemOrId === undefined) {
    return null;
  }

  if (typeof itemOrId === "object") {
    const rawId = itemOrId._id ?? itemOrId.id;
    return rawId !== undefined && rawId !== null && String(rawId).trim()
      ? String(rawId).trim()
      : null;
  }

  const normalized = String(itemOrId).trim();
  return normalized || null;
}

function readStorage(key, fallbackValue, sanitize) {
  try {
    if (typeof window === "undefined" || !window.localStorage) {
      return fallbackValue;
    }

    const raw = window.localStorage.getItem(key);
    if (!raw) {
      return fallbackValue;
    }

    const parsed = JSON.parse(raw);
    return sanitize ? sanitize(parsed) : parsed;
  } catch {
    return fallbackValue;
  }
}

function writeStorage(key, value) {
  try {
    if (typeof window === "undefined" || !window.localStorage) {
      return;
    }
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota or restricted-environment errors safely.
  }
}

function sanitizeIdArray(value) {
  if (!Array.isArray(value)) {
    return [];
  }

  const unique = new Set();
  for (const entry of value) {
    const id = normalizeId(entry);
    if (id) {
      unique.add(id);
    }
  }
  return Array.from(unique);
}

function sanitizeCompletedLessonsMap(value) {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    return {};
  }

  const cleanMap = {};
  for (const [rawCourseId, rawLessonIds] of Object.entries(value)) {
    const courseId = normalizeId(rawCourseId);
    if (!courseId) {
      continue;
    }
    const lessonIds = sanitizeIdArray(rawLessonIds);
    if (lessonIds.length > 0) {
      cleanMap[courseId] = lessonIds;
    }
  }
  return cleanMap;
}

function sanitizeProfile(value) {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    return { ...DEFAULT_PROFILE };
  }

  return {
    name:
      typeof value.name === "string" && value.name.trim()
        ? value.name.trim()
        : DEFAULT_PROFILE.name,
    email:
      typeof value.email === "string" && value.email.trim()
        ? value.email.trim()
        : DEFAULT_PROFILE.email,
    studentId:
      typeof value.studentId === "string" && value.studentId.trim()
        ? value.studentId.trim()
        : DEFAULT_PROFILE.studentId,
    department:
      typeof value.department === "string"
        ? value.department.trim()
        : DEFAULT_PROFILE.department,
    year:
      typeof value.year === "string"
        ? value.year.trim()
        : DEFAULT_PROFILE.year,
  };
}

function sanitizeLastVisited(value) {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    return { ...DEFAULT_LAST_VISITED };
  }

  return {
    courseId: normalizeId(value.courseId),
    lessonId: normalizeId(value.lessonId),
    visitedAt: typeof value.visitedAt === "string" ? value.visitedAt : null,
  };
}

function sanitizeLastLessonMap(value) {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    return {};
  }

  const cleanMap = {};
  for (const [rawCourseId, rawLessonId] of Object.entries(value)) {
    const courseId = normalizeId(rawCourseId);
    const lessonId = normalizeId(rawLessonId);
    if (courseId && lessonId) {
      cleanMap[courseId] = lessonId;
    }
  }
  return cleanMap;
}

function sanitizeActivities(value) {
  if (!Array.isArray(value)) {
    return [];
  }

  return value
    .filter(
      (item) =>
        item &&
        typeof item === "object" &&
        typeof item.message === "string" &&
        item.message.trim()
    )
    .slice(0, MAX_RECENT_ACTIVITIES)
    .map((item, index) => ({
      id:
        typeof item.id === "string" && item.id
          ? item.id
          : `activity-${index}-${Date.now()}`,
      type: typeof item.type === "string" ? item.type : "info",
      message: item.message.trim(),
      courseId: normalizeId(item.courseId),
      lessonId: normalizeId(item.lessonId),
      timestamp:
        typeof item.timestamp === "string"
          ? item.timestamp
          : new Date().toISOString(),
    }));
}

function buildFallbackLessonsMap(courseList) {
  const map = {};
  if (!Array.isArray(courseList)) {
    return map;
  }

  for (const course of courseList) {
    const courseId = normalizeId(course);
    if (courseId && Array.isArray(course?.lessons)) {
      map[courseId] = [...course.lessons].sort(
        (a, b) => (a?.order ?? 0) - (b?.order ?? 0)
      );
    }
  }
  return map;
}

export function StudentProvider({ children }) {
  const [courses, setCourses] = useState([]);
  const [coursesLoading, setCoursesLoading] = useState(true);
  const [coursesError, setCoursesError] = useState(null);
  const [usingFallbackCourses, setUsingFallbackCourses] = useState(false);

  const [lessonsByCourse, setLessonsByCourse] = useState({});
  const [lessonErrorsByCourse, setLessonErrorsByCourse] = useState({});

  const [enrolledCourseIds, setEnrolledCourseIds] = useState(() =>
    readStorage(STORAGE_KEYS.ENROLLED_COURSES, [], sanitizeIdArray)
  );

  const [completedLessonsByCourse, setCompletedLessonsByCourse] = useState(() =>
    readStorage(
      STORAGE_KEYS.COMPLETED_LESSONS,
      {},
      sanitizeCompletedLessonsMap
    )
  );

  const [studentProfile, setStudentProfile] = useState(() => {
    const storedProfile = readStorage(
      STORAGE_KEYS.PROFILE,
      DEFAULT_PROFILE,
      sanitizeProfile
    );
    const currentUser = getCurrentUser();

    // Prefer the authenticated backend user over old demo/local profile data.
    return sanitizeProfile({
      ...storedProfile,
      name:
        currentUser?.name ||
        currentUser?.fullName ||
        storedProfile.name,
      email: currentUser?.email || storedProfile.email,
      studentId: currentUser?.studentId || storedProfile.studentId,
      department: currentUser?.department || storedProfile.department,
      year: currentUser?.year || currentUser?.academicYear || storedProfile.year,
    });
  });

  const [lastVisited, setLastVisited] = useState(() =>
    readStorage(
      STORAGE_KEYS.LAST_VISITED,
      DEFAULT_LAST_VISITED,
      sanitizeLastVisited
    )
  );

  const [lastLessonByCourse, setLastLessonByCourse] = useState(() =>
    readStorage(
      STORAGE_KEYS.LAST_LESSON_BY_COURSE,
      {},
      sanitizeLastLessonMap
    )
  );

  const [recentActivities, setRecentActivities] = useState(() =>
    readStorage(STORAGE_KEYS.RECENT_ACTIVITIES, [], sanitizeActivities)
  );

  // Load published courses via courseService on mount, falling back to mock data if backend is offline.
  useEffect(() => {
    const controller = new AbortController();

    async function fetchInitialCourses() {
      try {
        const apiCourses = await getPublishedCourses({
          signal: controller.signal,
        });

        if (!controller.signal.aborted) {
          setCourses(apiCourses);
          setCoursesError(null);
          setUsingFallbackCourses(false);
          setCoursesLoading(false);
        }
      } catch (error) {
        if (error?.name === "AbortError" || controller.signal.aborted) {
          return;
        }

        setCourses(mockCourses);
        setLessonsByCourse(buildFallbackLessonsMap(mockCourses));
        setLessonErrorsByCourse({});
        setCoursesError(error?.message || "Unable to load courses from API.");
        setUsingFallbackCourses(true);
        setCoursesLoading(false);
      }
    }

    fetchInitialCourses();

    return () => {
      controller.abort();
    };
  }, []);

  // Load MongoDB enrollments and migrate older local-only enrollments once.
  useEffect(() => {
    let cancelled = false;

    async function syncEnrollments() {
      try {
        const localIds = readStorage(
          STORAGE_KEYS.ENROLLED_COURSES,
          [],
          sanitizeIdArray
        );

        let response = await getMyEnrolledCourses();
        let enrollments = Array.isArray(response?.enrollments)
          ? response.enrollments
          : [];

        // Migrate locally stored IDs only when the server has no enrollments.
        if (enrollments.length === 0 && localIds.length > 0) {
          for (const courseId of localIds) {
            if (cancelled) return;
            try {
              await enrollInCourse(courseId);
            } catch (error) {
              // Ignore duplicates and courses that are no longer enrollable.
            }
          }

          response = await getMyEnrolledCourses();
          enrollments = Array.isArray(response?.enrollments)
            ? response.enrollments
            : [];
        }

        if (cancelled) return;

        const serverIds = sanitizeIdArray(
          enrollments.map((item) => item?.course?._id ?? item?.course)
        );
        setEnrolledCourseIds(serverIds);
      } catch (error) {
        // Keep the local state if the API is temporarily unavailable.
        console.error("Unable to synchronize enrollments:", error);
      }
    }

    syncEnrollments();

    return () => {
      cancelled = true;
    };
  }, []);

  // Persist student-owned slices in localStorage.
  useEffect(() => {
    writeStorage(STORAGE_KEYS.ENROLLED_COURSES, enrolledCourseIds);
  }, [enrolledCourseIds]);

  useEffect(() => {
    writeStorage(STORAGE_KEYS.COMPLETED_LESSONS, completedLessonsByCourse);
  }, [completedLessonsByCourse]);

  useEffect(() => {
    writeStorage(STORAGE_KEYS.PROFILE, studentProfile);
  }, [studentProfile]);

  useEffect(() => {
    writeStorage(STORAGE_KEYS.LAST_VISITED, lastVisited);
  }, [lastVisited]);

  useEffect(() => {
    writeStorage(STORAGE_KEYS.LAST_LESSON_BY_COURSE, lastLessonByCourse);
  }, [lastLessonByCourse]);

  useEffect(() => {
    writeStorage(STORAGE_KEYS.RECENT_ACTIVITIES, recentActivities);
  }, [recentActivities]);

  const addActivity = useCallback((type, message, meta = {}) => {
    if (typeof message !== "string" || !message.trim()) {
      return;
    }

    const entry = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      type: type || "info",
      message: message.trim(),
      courseId: normalizeId(meta.courseId),
      lessonId: normalizeId(meta.lessonId),
      timestamp: new Date().toISOString(),
    };

    setRecentActivities((prev) => [entry, ...prev].slice(0, MAX_RECENT_ACTIVITIES));
  }, []);

  const refreshCourses = useCallback(async () => {
    setCoursesLoading(true);
    try {
      const apiCourses = await getPublishedCourses();
      setCourses(apiCourses);
      setLessonsByCourse({});
      setLessonErrorsByCourse({});
      setCoursesError(null);
      setUsingFallbackCourses(false);
      return apiCourses;
    } catch (error) {
      setCourses(mockCourses);
      setLessonsByCourse(buildFallbackLessonsMap(mockCourses));
      setLessonErrorsByCourse({});
      setCoursesError(error?.message || "Unable to load courses from API.");
      setUsingFallbackCourses(true);
      return mockCourses;
    } finally {
      setCoursesLoading(false);
    }
  }, []);

  const loadLessonsForCourse = useCallback(
    async (courseOrId, { force = false } = {}) => {
      const courseId = normalizeId(courseOrId);
      if (!courseId) {
        return [];
      }

      if (!force && Array.isArray(lessonsByCourse[courseId])) {
        return lessonsByCourse[courseId];
      }

      if (usingFallbackCourses) {
        const fallbackCourse = mockCourses.find(
          (item) => normalizeId(item) === courseId
        );
        const fallbackLessons = Array.isArray(fallbackCourse?.lessons)
          ? [...fallbackCourse.lessons].sort(
              (a, b) => (a?.order ?? 0) - (b?.order ?? 0)
            )
          : [];

        setLessonsByCourse((prev) => ({
          ...prev,
          [courseId]: fallbackLessons,
        }));
        setLessonErrorsByCourse((prev) => {
          if (!prev[courseId]) {
            return prev;
          }
          const next = { ...prev };
          delete next[courseId];
          return next;
        });
        return fallbackLessons;
      }

      try {
        const lessons = await getLessonsByCourse(courseId);
        setLessonsByCourse((prev) => ({
          ...prev,
          [courseId]: lessons,
        }));
        setLessonErrorsByCourse((prev) => {
          if (!prev[courseId]) {
            return prev;
          }
          const next = { ...prev };
          delete next[courseId];
          return next;
        });
        return lessons;
      } catch (error) {
        setLessonErrorsByCourse((prev) => ({
          ...prev,
          [courseId]: error?.message || "Unable to load course lessons.",
        }));
        return lessonsByCourse[courseId] || [];
      }
    },
    [lessonsByCourse, usingFallbackCourses]
  );

  const isEnrolled = useCallback(
    (courseOrId) => {
      const courseId = normalizeId(courseOrId);
      return Boolean(courseId && enrolledCourseIds.includes(courseId));
    },
    [enrolledCourseIds]
  );

  const enrollCourse = useCallback(
    async (courseOrId) => {
      const courseId = normalizeId(courseOrId);
      if (!courseId) {
        return { enrolled: false, message: "Invalid course selected." };
      }

      const matchedCourse =
        typeof courseOrId === "object" && courseOrId !== null
          ? courseOrId
          : courses.find((item) => normalizeId(item) === courseId);
      const courseTitle = matchedCourse?.title || "Course";

      try {
        await enrollInCourse(courseId);

        setEnrolledCourseIds((prev) =>
          prev.includes(courseId) ? prev : [...prev, courseId]
        );
        addActivity("enroll", `Enrolled in ${courseTitle}`, { courseId });

        return {
          enrolled: true,
          message: `${courseTitle} enrolled successfully!`,
        };
      } catch (error) {
        const message = error?.message || "Unable to enroll in this course.";
        if (message.toLowerCase().includes("already enrolled")) {
          // Refresh local state because the server confirms this enrollment exists.
          setEnrolledCourseIds((prev) =>
            prev.includes(courseId) ? prev : [...prev, courseId]
          );
          return { enrolled: false, message: "You are already enrolled in this course!" };
        }

        return { enrolled: false, message };
      }
    },
    [courses, addActivity]
  );

  const unenrollCourse = useCallback(
    (courseOrId) => {
      const courseId = normalizeId(courseOrId);
      if (!courseId) {
        return { removed: false, message: "Invalid course selected." };
      }

      const matchedCourse =
        typeof courseOrId === "object" && courseOrId !== null
          ? courseOrId
          : courses.find((item) => normalizeId(item) === courseId);
      const courseTitle = matchedCourse?.title || "Course";

      setEnrolledCourseIds((prev) => prev.filter((id) => id !== courseId));
      setLastVisited((prev) =>
        prev.courseId === courseId ? { ...DEFAULT_LAST_VISITED } : prev
      );
      addActivity("unenroll", `Unenrolled from ${courseTitle}`, { courseId });

      return {
        removed: true,
        message: "Course removed successfully!",
      };
    },
    [courses, addActivity]
  );

  const isLessonCompleted = useCallback(
    (courseOrId, lessonOrId) => {
      const courseId = normalizeId(courseOrId);
      const lessonId = normalizeId(lessonOrId);
      if (!courseId || !lessonId) {
        return false;
      }

      const completed = completedLessonsByCourse[courseId] || [];
      return completed.includes(lessonId);
    },
    [completedLessonsByCourse]
  );

  const markLessonComplete = useCallback(
    (courseOrId, lessonOrId, lessonTitle) => {
      const courseId = normalizeId(courseOrId);
      const lessonId = normalizeId(lessonOrId);
      if (!courseId || !lessonId) {
        return false;
      }

      const existing = completedLessonsByCourse[courseId] || [];
      if (existing.includes(lessonId)) {
        return false;
      }

      setCompletedLessonsByCourse((prev) => {
        const current = prev[courseId] || [];
        if (current.includes(lessonId)) {
          return prev;
        }
        return {
          ...prev,
          [courseId]: [...current, lessonId],
        };
      });

      const resolvedTitle =
        lessonTitle ||
        (typeof lessonOrId === "object" ? lessonOrId?.title : null) ||
        lessonsByCourse[courseId]?.find(
          (lesson) => normalizeId(lesson) === lessonId
        )?.title ||
        "Lesson";

      addActivity("lesson_completed", `Completed ${resolvedTitle}`, {
        courseId,
        lessonId,
      });

      return true;
    },
    [completedLessonsByCourse, lessonsByCourse, addActivity]
  );

  const toggleLessonComplete = useCallback(
    (courseOrId, lessonOrId, lessonTitle) => {
      const courseId = normalizeId(courseOrId);
      const lessonId = normalizeId(lessonOrId);
      if (!courseId || !lessonId) {
        return false;
      }

      const existing = completedLessonsByCourse[courseId] || [];
      if (existing.includes(lessonId)) {
        setCompletedLessonsByCourse((prev) => {
          const filtered = (prev[courseId] || []).filter(
            (id) => id !== lessonId
          );
          if (filtered.length === 0) {
            const next = { ...prev };
            delete next[courseId];
            return next;
          }
          return {
            ...prev,
            [courseId]: filtered,
          };
        });
        return false;
      }

      return markLessonComplete(courseId, lessonOrId, lessonTitle);
    },
    [completedLessonsByCourse, markLessonComplete]
  );

  const updateProfile = useCallback(
    (updates) => {
      if (!updates || typeof updates !== "object") {
        return;
      }

      setStudentProfile((prev) => sanitizeProfile({ ...prev, ...updates }));
      addActivity("profile_updated", "Updated student profile");
    },
    [addActivity]
  );

  const trackLastVisited = useCallback(
    (courseOrId, lessonOrId = null) => {
      const courseId = normalizeId(courseOrId);
      const explicitLessonId = normalizeId(lessonOrId);

      if (!courseId) {
        return;
      }

      const resolvedLessonId =
        explicitLessonId ?? lastLessonByCourse[courseId] ?? null;

      if (explicitLessonId) {
        setLastLessonByCourse((prev) => {
          if (prev[courseId] === explicitLessonId) {
            return prev;
          }
          return {
            ...prev,
            [courseId]: explicitLessonId,
          };
        });
      }

      setLastVisited({
        courseId,
        lessonId: resolvedLessonId,
        visitedAt: new Date().toISOString(),
      });
    },
    [lastLessonByCourse]
  );

  const getCourseProgress = useCallback(
    (courseOrId, totalLessonsOverride) => {
      const courseId = normalizeId(courseOrId);
      if (!courseId) {
        return { completedCount: 0, totalLessons: 0, percentage: 0 };
      }

      const completedIds = completedLessonsByCourse[courseId] || [];
      const cachedLessons = lessonsByCourse[courseId];

      let totalLessons = 0;
      if (
        typeof totalLessonsOverride === "number" &&
        totalLessonsOverride > 0
      ) {
        totalLessons = totalLessonsOverride;
      } else if (Array.isArray(cachedLessons)) {
        totalLessons = cachedLessons.length;
      } else if (
        typeof courseOrId === "object" &&
        Array.isArray(courseOrId?.lessons)
      ) {
        totalLessons = courseOrId.lessons.length;
      } else {
        const matchedCourse = courses.find(
          (item) => normalizeId(item) === courseId
        );
        if (Array.isArray(matchedCourse?.lessons)) {
          totalLessons = matchedCourse.lessons.length;
        }
      }

      const completedCount =
        totalLessons > 0
          ? Math.min(completedIds.length, totalLessons)
          : completedIds.length;
      const percentage =
        totalLessons > 0
          ? Math.min(100, Math.round((completedCount / totalLessons) * 100))
          : 0;

      return {
        completedCount,
        totalLessons,
        percentage,
      };
    },
    [completedLessonsByCourse, lessonsByCourse, courses]
  );

  const enrolledCourses = useMemo(
    () =>
      courses.filter((course) => {
        const id = normalizeId(course);
        return Boolean(id && enrolledCourseIds.includes(id));
      }),
    [courses, enrolledCourseIds]
  );

  const learningStats = useMemo(() => {
    const progressList = enrolledCourses.map((course) =>
      getCourseProgress(course)
    );

    const completedLessonsCount = progressList.reduce(
      (sum, item) => sum + item.completedCount,
      0
    );

    const totalLessonsCount = progressList.reduce(
      (sum, item) => sum + item.totalLessons,
      0
    );

    const coursesWithTotals = progressList.filter(
      (item) => item.totalLessons > 0
    );

    const averageProgress =
      coursesWithTotals.length > 0
        ? Math.round(
            coursesWithTotals.reduce((sum, item) => sum + item.percentage, 0) /
              coursesWithTotals.length
          )
        : 0;

    const completedCoursesCount = coursesWithTotals.filter(
      (item) => item.percentage === 100
    ).length;

    return {
      enrolledCount: enrolledCourses.length,
      completedLessonsCount,
      totalLessonsCount,
      averageProgress,
      completedCoursesCount,
    };
  }, [enrolledCourses, getCourseProgress]);

  const value = useMemo(
    () => ({
      courses,
      coursesLoading,
      coursesError,
      usingFallbackCourses,
      lessonsByCourse,
      lessonErrorsByCourse,
      enrolledCourseIds,
      enrolledCourses,
      learningStats,
      completedLessonsByCourse,
      studentProfile,
      lastVisited,
      lastLessonByCourse,
      recentActivities,
      refreshCourses,
      loadLessonsForCourse,
      isEnrolled,
      enrollCourse,
      unenrollCourse,
      isLessonCompleted,
      markLessonComplete,
      toggleLessonComplete,
      updateProfile,
      trackLastVisited,
      getCourseProgress,
      addActivity,
    }),
    [
      courses,
      coursesLoading,
      coursesError,
      usingFallbackCourses,
      lessonsByCourse,
      lessonErrorsByCourse,
      enrolledCourseIds,
      enrolledCourses,
      learningStats,
      completedLessonsByCourse,
      studentProfile,
      lastVisited,
      lastLessonByCourse,
      recentActivities,
      refreshCourses,
      loadLessonsForCourse,
      isEnrolled,
      enrollCourse,
      unenrollCourse,
      isLessonCompleted,
      markLessonComplete,
      toggleLessonComplete,
      updateProfile,
      trackLastVisited,
      getCourseProgress,
      addActivity,
    ]
  );

  return (
    <StudentContext.Provider value={value}>{children}</StudentContext.Provider>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export function useStudent() {
  const context = useContext(StudentContext);
  if (!context) {
    throw new Error("useStudent must be used within a StudentProvider.");
  }
  return context;
}
