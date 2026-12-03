import { serve } from "https://deno.land/std@0.224.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });

const validDate = (value: unknown): value is string => {
  if (value === null || value === undefined || value === "") return true;
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const [year, month, day] = value.split("-").map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  return date.getUTCFullYear() === year && date.getUTCMonth() === month - 1 && date.getUTCDate() === day;
};

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return json({ success: false, error: "Method not allowed." }, 405);

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL");
    const anonKey = Deno.env.get("SUPABASE_ANON_KEY");
    const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
    if (!supabaseUrl || !anonKey || !serviceRoleKey) {
      throw new Error("Supabase environment variables are not configured.");
    }

    const authHeader = req.headers.get("Authorization");
    if (!authHeader?.startsWith("Bearer ")) return json({ success: false, error: "Missing authorization token." }, 401);

    const authClient = createClient(supabaseUrl, anonKey, {
      global: { headers: { Authorization: authHeader } },
      auth: { persistSession: false, autoRefreshToken: false },
    });
    const { data: { user }, error: authError } = await authClient.auth.getUser();
    if (authError || !user) return json({ success: false, error: "Invalid or expired session. Please sign in again." }, 401);

    const admin = createClient(supabaseUrl, serviceRoleKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    });

    const body = await req.json();
    const taskId = body.taskId;
    const title = typeof body.title === "string" ? body.title.trim() : "";
    const description = typeof body.description === "string" ? body.description.trim() : "";
    const priority = body.priority ?? "Medium";
    const category = body.category ?? "Assignment";
    const subjectId = body.subjectId || null;
    const dueDate = body.dueDate || null;
    const allowedPriorities = ["Low", "Medium", "High"];
    const allowedCategories = ["Assignment", "Revision", "Quiz", "Exam", "Project", "Others"];

    if (!taskId || typeof taskId !== "string") return json({ success: false, error: "Task ID is required." }, 400);
    if (!title) return json({ success: false, error: "Task title is required." }, 400);
    if (title.length > 100) return json({ success: false, error: "Task name must not exceed 100 characters." }, 400);
    if (description.length > 500) return json({ success: false, error: "Description must not exceed 500 characters." }, 400);
    if (!allowedPriorities.includes(priority)) return json({ success: false, error: "Invalid priority." }, 400);
    if (!allowedCategories.includes(category)) return json({ success: false, error: "Invalid category." }, 400);
    if (!validDate(dueDate)) return json({ success: false, error: "Invalid due date. Use YYYY-MM-DD." }, 400);

    if (subjectId) {
      const { data: subject, error: subjectError } = await admin
        .from("subjects").select("id").eq("id", subjectId).eq("user_id", user.id).maybeSingle();
      if (subjectError) throw subjectError;
      if (!subject) return json({ success: false, error: "Selected subject was not found." }, 400);
    }

    const { data: task, error: updateError } = await admin
      .from("tasks")
      .update({
        title,
        description,
        priority,
        subject_id: subjectId,
        category,
        due_date: dueDate,
      })
      .eq("id", taskId)
      .eq("user_id", user.id)
      .select("*")
      .maybeSingle();

    if (updateError) throw updateError;
    if (!task) return json({ success: false, error: "Task not found or you do not have permission to edit it." }, 404);
    return json({ success: true, task });
  } catch (error) {
    console.error("edit-task error:", error);
    return json({ success: false, error: error instanceof Error ? error.message : "Unexpected server error." }, 500);
  }
});
