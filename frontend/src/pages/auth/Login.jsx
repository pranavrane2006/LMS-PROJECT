
import { useState } from "react";
import { login, register } from "../../services/authService";

function Login() {
  const [isRegistering, setIsRegistering] = useState(false);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState("student");
  const [instructorCode, setInstructorCode] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");
    setSuccess("");

    if (role === "instructor" && instructorCode.trim().length < 6) {
      setError("Instructor code must be at least 6 characters.");
      return;
    }

    setLoading(true);

    try {
      let user;

      if (isRegistering) {
        user = await register({
          name: name.trim(),
          email: email.trim(),
          password,
          role,
          ...(role === "instructor"
            ? { instructorCode: instructorCode.trim() }
            : {}),
        });
      } else {
        user = await login(
          email.trim(),
          password,
          role === "instructor" ? instructorCode.trim() : undefined
        );
      }

      if (user.role === "instructor") {
        window.location.hash = "#instructor";
      } else if (user.role === "student") {
        window.location.hash = "#dashboard";
      } else {
        setError("Your account has an unsupported role.");
      }
    } catch (err) {
      setError(err.message || "Something went wrong. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  function switchMode() {
    setIsRegistering((current) => !current);
    setError("");
    setSuccess("");
    setInstructorCode("");
  }

  return (
    <div style={styles.page}>
      <form onSubmit={handleSubmit} style={styles.card}>
        <h1 style={styles.heading}>Welcome to LearnHub</h1>

        <p style={styles.subtitle}>
          {isRegistering
            ? "Create your account to get started."
            : "Sign in to continue your learning journey."}
        </p>

        {error && <div role="alert" style={styles.error}>{error}</div>}
        {success && <div role="status" style={styles.success}>{success}</div>}

        {isRegistering && (
          <>
            <label style={styles.label} htmlFor="name">Full Name</label>
            <input
              id="name"
              type="text"
              value={name}
              onChange={(event) => setName(event.target.value)}
              placeholder="Enter your full name"
              autoComplete="name"
              required
              maxLength={80}
              style={styles.input}
            />
          </>
        )}

        <label style={styles.label} htmlFor="role">Account Type</label>
        <select
          id="role"
          value={role}
          onChange={(event) => {
            setRole(event.target.value);
            setInstructorCode("");
          }}
          style={styles.input}
        >
          <option value="student">Student</option>
          <option value="instructor">Instructor</option>
        </select>

        {role === "instructor" && (
          <>
            <label style={styles.label} htmlFor="instructorCode">
              Instructor Code
            </label>
            <input
              id="instructorCode"
              type="password"
              value={instructorCode}
              onChange={(event) => setInstructorCode(event.target.value)}
              placeholder={
                isRegistering
                  ? "Create your instructor code"
                  : "Enter your instructor code"
              }
              minLength={6}
              maxLength={64}
              required
              autoComplete="off"
              style={styles.input}
            />
          </>
        )}

        <label style={styles.label} htmlFor="email">Email Address</label>
        <input
          id="email"
          type="email"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          placeholder="Enter your email"
          autoComplete="email"
          required
          style={styles.input}
        />

        <label style={styles.label} htmlFor="password">Password</label>
        <input
          id="password"
          type="password"
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          placeholder="Enter your password"
          autoComplete={isRegistering ? "new-password" : "current-password"}
          minLength={isRegistering ? 8 : undefined}
          required
          style={styles.input}
        />

        <button type="submit" disabled={loading} style={styles.button}>
          {loading
            ? isRegistering ? "Creating account..." : "Signing in..."
            : isRegistering ? "Create Account" : "Sign In"}
        </button>

        <p style={styles.switchText}>
          {isRegistering ? "Already have an account?" : "New to LearnHub?"}
          {" "}
          <button
            type="button"
            onClick={switchMode}
            style={styles.switchButton}
          >
            {isRegistering ? "Sign In" : "Create Account"}
          </button>
        </p>

        <p style={styles.footer}>
          Your account role determines which portal you can access.
        </p>
      </form>
    </div>
  );
}

const styles = {
  page: {
    minHeight: "100vh",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    padding: "24px",
    background: "#f3f4f6",
    fontFamily: "Arial, sans-serif",
  },
  card: {
    width: "100%",
    maxWidth: "420px",
    padding: "36px",
    borderRadius: "16px",
    background: "#ffffff",
    boxShadow: "0 8px 30px rgba(0,0,0,0.08)",
  },
  heading: {
    margin: "0 0 10px",
    color: "#172554",
    fontSize: "28px",
    textAlign: "center",
  },
  subtitle: {
    marginBottom: "28px",
    color: "#64748b",
    textAlign: "center",
  },
  label: {
    display: "block",
    marginBottom: "8px",
    color: "#334155",
    fontWeight: "600",
  },
  input: {
    width: "100%",
    boxSizing: "border-box",
    padding: "13px",
    marginBottom: "20px",
    border: "1px solid #cbd5e1",
    borderRadius: "8px",
    fontSize: "15px",
  },
  button: {
    width: "100%",
    padding: "14px",
    border: "none",
    borderRadius: "8px",
    background: "#2563eb",
    color: "#ffffff",
    fontSize: "16px",
    fontWeight: "600",
    cursor: "pointer",
  },
  error: {
    padding: "12px",
    marginBottom: "18px",
    borderRadius: "8px",
    background: "#fee2e2",
    color: "#b91c1c",
  },
  success: {
    padding: "12px",
    marginBottom: "18px",
    borderRadius: "8px",
    background: "#dcfce7",
    color: "#166534",
  },
  switchText: {
    marginTop: "22px",
    textAlign: "center",
    color: "#475569",
    fontSize: "14px",
  },
  switchButton: {
    border: "none",
    background: "none",
    color: "#2563eb",
    fontWeight: "600",
    cursor: "pointer",
    fontSize: "14px",
  },
  footer: {
    marginTop: "18px",
    color: "#64748b",
    fontSize: "13px",
    textAlign: "center",
  },
};

export default Login;
