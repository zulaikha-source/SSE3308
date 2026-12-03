
import { useState } from "react";

import {
  Flower2,
  Mail,
  LockKeyhole,
  User,
  Eye,
  EyeOff,
  ArrowRight,
  Sparkles,
  CheckCircle2,
  BookOpen,
  Heart
} from "lucide-react";

import { supabase } from "../supabase";

export default function Login() {
  const [isRegister, setIsRegister] = useState(false);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setMessage("");

    if (isRegister && !name.trim()) {
      setError("Please enter your name.");
      return;
    }

    if (!email.trim() || !password) {
      setError("Please fill in all fields.");
      return;
    }

    if (isRegister && password.length < 6) {
      setError("Password must contain at least 6 characters.");
      return;
    }

    setLoading(true);

    try {
      if (isRegister) {
        const { data, error: authError } =
          await supabase.auth.signUp({
            email: email.trim(),
            password: password,
            options: {
              data: {
                name: name.trim()
              }
            }
          });

        if (authError) throw authError;

        if (!data.session) {
          setMessage(
            "Please check your email to confirm your account before signing in."
          );
          setIsRegister(false);
          setPassword("");
        }

      } else {
        const { error: authError } =
          await supabase.auth.signInWithPassword({
            email: email.trim(),
            password: password
          });

        if (authError) throw authError;
      }

    } catch (err) {
      switch (err.code) {
        case "user_already_exists":
        case "email_exists":
          setError("This email is already registered.");
          break;

        case "email_address_invalid":
        case "validation_failed":
          setError("Please check your email address and password.");
          break;

        case "weak_password":
          setError("Please choose a stronger password.");
          break;

        case "invalid_credentials":
          setError("Incorrect email or password.");
          break;

        case "email_not_confirmed":
          setError("Please confirm your email before signing in.");
          break;

        case "over_request_rate_limit":
        case "over_email_send_rate_limit":
          setError("Too many attempts. Please try again later.");
          break;

        default:
          if (err.name === "AuthRetryableFetchError") {
            setError("Connection failed. Please try again.");
          } else {
            setError(err.message || "Something went wrong.");
          }
      }

    } finally {
      setLoading(false);
    }
  };

  const switchMode = () => {
    setIsRegister(!isRegister);
    setError("");
    setMessage("");
    setPassword("");
    setShowPassword(false);
  };

  return (
    <div className="auth-layout">

      {/* LEFT SIDE — DECORATION */}

      <section className="auth-visual">

        <div className="brand light-brand">
          <div className="brand-icon">
            <Flower2 size={26} />
          </div>

          <span>studyspace.</span>
        </div>

        <div className="auth-visual-content">

          <div className="visual-tag">
            <Sparkles size={15} />
            Your little productivity corner
          </div>

          <h1>
            Little steps,
            <br />
            big dreams.
            <br />
            ♡
          </h1>

          <p>
            A little space for your goals, thoughts
            and everyday achievements. Make every
            study day a little more meaningful.
          </p>

          <div className="floating-task">
            <CheckCircle2 size={25} />

            <div>
              <strong>Finish my assignment</strong>
              <small>One little win today!</small>
            </div>
          </div>

          <div className="floating-task second-task">
            <BookOpen size={25} />

            <div>
              <strong>Make time to study</strong>
              <small>Progress, not perfection.</small>
            </div>
          </div>

        </div>

        <div className="visual-footer">
          Made for little wins and big dreams ♡
        </div>

      </section>

      {/* RIGHT SIDE — LOGIN & REGISTER */}

      <section className="auth-form-section">

        <div className="auth-form-container">

          <div className="mobile-brand brand">
            <div className="brand-icon">
              <Flower2 size={26} />
            </div>

            <span>studyspace.</span>
          </div>

          <p className="eyebrow">
            {isRegister
              ? "YOUR JOURNEY STARTS HERE"
              : "YOUR LITTLE HAPPY PLACE"}
          </p>

          <h1>
            {isRegister
              ? "Let's get started! ♡"
              : "Welcome back! ♡"}
          </h1>

          <p className="muted">
            {isRegister
              ? "Create your account and start collecting little wins."
              : "A fresh page awaits. Sign in to your study journal."}
          </p>

          {error && (
            <div
              className="error-message"
              role="alert"
            >
              {error}
            </div>
          )}

          {message && (
            <p className="muted" role="status">
              {message}
            </p>
          )}

          <form
            className="auth-form"
            onSubmit={handleSubmit}
          >

            {/* NAME — REGISTER ONLY */}

            {isRegister && (
              <label>
                Your name

                <div className="input-wrapper">
                  <User size={19} />

                  <input
                    type="text"
                    placeholder="What should we call you?"
                    value={name}
                    onChange={(e) =>
                      setName(e.target.value)
                    }
                    autoComplete="name"
                    maxLength={50}
                    required
                  />
                </div>
              </label>
            )}

            {/* EMAIL */}

            <label>
              Email address

              <div className="input-wrapper">
                <Mail size={19} />

                <input
                  type="email"
                  placeholder="you@example.com"
                  value={email}
                  onChange={(e) =>
                    setEmail(e.target.value)
                  }
                  autoComplete="email"
                  required
                />
              </div>
            </label>

            {/* PASSWORD */}

            <label>
              Password

              <div className="input-wrapper">
                <LockKeyhole size={19} />

                <input
                  type={showPassword ? "text" : "password"}
                  placeholder={
                    isRegister
                      ? "At least 6 characters"
                      : "Enter your password"
                  }
                  value={password}
                  onChange={(e) =>
                    setPassword(e.target.value)
                  }
                  autoComplete={
                    isRegister
                      ? "new-password"
                      : "current-password"
                  }
                  required
                />

                <button
                  type="button"
                  className="icon-button"
                  aria-label={
                    showPassword
                      ? "Hide password"
                      : "Show password"
                  }
                  onClick={() =>
                    setShowPassword(!showPassword)
                  }
                >
                  {showPassword
                    ? <EyeOff size={18} />
                    : <Eye size={18} />}
                </button>

              </div>
            </label>

            {/* SUBMIT BUTTON */}

            <button
              type="submit"
              className="primary-button auth-submit"
              disabled={loading}
            >
              {loading
                ? "Just a little moment..."
                : isRegister
                ? "Create my account"
                : "Sign in"}

              {!loading && <ArrowRight size={18} />}
            </button>

          </form>

          {/* SWITCH LOGIN / REGISTER */}

          <div className="auth-switch">

            {isRegister
              ? "Already have an account?"
              : "New to StudySpace?"}

            <button
              type="button"
              disabled={loading}
              onClick={switchMode}
            >
              {isRegister
                ? "Sign in"
                : "Create an account"}
            </button>

          </div>

          <div className="auth-copyright">
            <Heart size={12} />
            {" "} StudySpace — Your little happy place.
          </div>

        </div>

      </section>

    </div>
  );
}
