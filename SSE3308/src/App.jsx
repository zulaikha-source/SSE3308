
import { useEffect, useState } from "react";
import { Flower2 } from "lucide-react";

import { supabase } from "./supabase";
import Login from "./pages/Login";
import Dashboard from "./pages/Dashboard";

import "./index.css";

export default function App() {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Listen for authentication changes
    const {
      data: { subscription }
    } = supabase.auth.onAuthStateChange(
      (event, session) => {
        setUser(session?.user ?? null);
        setLoading(false);
      }
    );

    // Clean up authentication listener
    return () => {
      subscription.unsubscribe();
    };
  }, []);

  if (loading) {
    return (
      <div className="app-loading">
        <Flower2 size={48} />
        <h1>studyspace.</h1>
        <p>Preparing your little happy place ♡</p>

        <div className="loading-dots">
          <span />
          <span />
          <span />
        </div>
      </div>
    );
  }

  return user ? (
    <Dashboard key={user.id} user={user} />
  ) : (
    <Login />
  );
}
