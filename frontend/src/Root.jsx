import { useEffect, useState } from "react";
import App from "./App.jsx";
import { StudentProvider } from "./context/StudentContext";
import InstructorApp from "./pages/instructor/InstructorApp";

const isInstructorHash = () => /^#instructor(\/|$)/.test(window.location.hash);

/** Picks the portal from the URL hash. Student routes behave as before. */
function Root() {
  const [instructor, setInstructor] = useState(isInstructorHash);

  useEffect(() => {
    const update = () => setInstructor(isInstructorHash());
    window.addEventListener("hashchange", update);
    return () => window.removeEventListener("hashchange", update);
  }, []);

  return instructor ? (
    <InstructorApp />
  ) : (
    <StudentProvider>
      <App />
    </StudentProvider>
  );
}

export default Root;
