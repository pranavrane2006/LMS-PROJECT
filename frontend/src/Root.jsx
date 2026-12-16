
import { useEffect, useState } from "react";
import App from "./App.jsx";
import { StudentProvider } from "./context/StudentContext";
import InstructorApp from "./pages/instructor/InstructorApp";
import Login from "./pages/auth/Login";
import { getCurrentUser, getToken } from "./services/authService";

function Root() {
  const [user, setUser] = useState(getCurrentUser);

  useEffect(() => {
    const updateUser = () => {
      setUser(getToken() ? getCurrentUser() : null);
    };

    window.addEventListener("hashchange", updateUser);
    window.addEventListener("storage", updateUser);

    return () => {
      window.removeEventListener("hashchange", updateUser);
      window.removeEventListener("storage", updateUser);
    };
  }, []);

  const route = window.location.hash;

  if (!user) {
    return <Login />;
  }

  if (user.role === "instructor") {
    if (!route.startsWith("#instructor")) {
      window.location.hash = "#instructor";
      return null;
    }

    return <InstructorApp />;
  }

  if (user.role === "student") {
    if (route.startsWith("#instructor") || route === "#login") {
      window.location.hash = "#dashboard";
      return null;
    }

    return (
      <StudentProvider>
        <App />
      </StudentProvider>
    );
  }

  return <Login />;
}

export default Root;
