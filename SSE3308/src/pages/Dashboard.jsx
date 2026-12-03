import { useEffect, useState, useCallback, useRef } from "react";
import {
  LayoutDashboard, ClipboardList, CircleCheck, Clock3,
  Plus, Search, Trash2, Pencil, LogOut, Sparkles,
  CalendarDays, Check, X, Menu, Heart, Flower2,
  BookOpen, ShieldCheck, Timer, Play, Pause, RotateCcw, Coffee, Target, Flame, TrendingUp
} from "lucide-react";
import { supabase } from "../supabase";

export default function Dashboard({ user }) {
  const [tasks, setTasks] = useState([]);
  const [subjects, setSubjects] = useState([]);

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [priority, setPriority] = useState("Medium");
  const [subjectId, setSubjectId] = useState("");
  const [category, setCategory] = useState("Assignment");
  const [dueDate, setDueDate] = useState("");
  const [deadlineFilter, setDeadlineFilter] = useState("All deadlines");
  const [categoryFilter, setCategoryFilter] = useState("All categories");

  const [editTarget, setEditTarget] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);

  const [filter, setFilter] = useState("All");
  const [search, setSearch] = useState("");

  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [subjectBusy, setSubjectBusy] = useState(false);

  const [message, setMessage] = useState(null);
  const [showAdd, setShowAdd] = useState(false);
  const [showSubjects, setShowSubjects] = useState(false);
  const [subjectName, setSubjectName] = useState("");
  const [editingSubject, setEditingSubject] = useState(null);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [calendarView, setCalendarView] = useState(false);
  const [tasksView, setTasksView] = useState(false);
  const [subjectsView, setSubjectsView] = useState(false);
  const [pomodoroView, setPomodoroView] = useState(false);
  const [goalsView, setGoalsView] = useState(false);
  const [dailyGoal, setDailyGoal] = useState(3);
  const [todayCompleted, setTodayCompleted] = useState(0);
  const [weeklyRecords, setWeeklyRecords] = useState([]);
  const [goalLoading, setGoalLoading] = useState(true);
  const [goalSaving, setGoalSaving] = useState(false);
  const [pomodoroMode, setPomodoroMode] = useState("focus");
  const [timerType, setTimerType] = useState("fixed");
  const [customDurations, setCustomDurations] = useState({ focus: 25, shortBreak: 5, longBreak: 15 });
  const [secondsLeft, setSecondsLeft] = useState(25 * 60);
  const [timerRunning, setTimerRunning] = useState(false);
  const [focusSessions, setFocusSessions] = useState(0);
  const [sessionComplete, setSessionComplete] = useState(false);
  const [completionMessage, setCompletionMessage] = useState("");
  const [calendarMonth, setCalendarMonth] = useState(() => new Date(new Date().getFullYear(), new Date().getMonth(), 1));
  const [selectedCalendarDate, setSelectedCalendarDate] = useState(() => {
    const now = new Date();
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
  });

  const requestId = useRef(0);
  const mounted = useRef(false);

  const name =
    user.user_metadata?.name ||
    user.email?.split("@")[0] ||
    "Student";

  // FETCH TASKS
  const fetchTasks = useCallback(async () => {
    if (!mounted.current) return;

    const currentRequest = ++requestId.current;

    try {
      const { data, error } = await supabase
        .from("tasks")
        .select("*, subjects(name)")
        .eq("user_id", user.id)
        .order("created_at", { ascending: false });

      if (
        !mounted.current ||
        currentRequest !== requestId.current
      ) return;

      if (error) throw error;

      setTasks(data || []);
    } catch (error) {
      if (
        mounted.current &&
        currentRequest === requestId.current
      ) {
        setMessage({ type: "error", text: error.message });
      }
    } finally {
      if (
        mounted.current &&
        currentRequest === requestId.current
      ) {
        setLoading(false);
      }
    }
  }, [user.id]);

  // FETCH SUBJECTS
  const fetchSubjects = useCallback(async () => {
    const { data, error } = await supabase
      .from("subjects")
      .select("id, name, created_at")
      .eq("user_id", user.id)
      .order("name", { ascending: true });

    if (error) throw error;

    setSubjects(data || []);
  }, [user.id]);

  // INITIAL LOAD AND REALTIME
  useEffect(() => {
    mounted.current = true;

    fetchTasks();

    fetchSubjects().catch((error) => {
      setMessage({ type: "error", text: error.message });
    });

    const channel = supabase
      .channel(`tasks-${user.id}`)
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "tasks",
          filter: `user_id=eq.${user.id}`
        },
        () => fetchTasks()
      )
      .subscribe();

    return () => {
      mounted.current = false;
      requestId.current++;
      supabase.removeChannel(channel);
    };
  }, [user.id, fetchTasks, fetchSubjects]);

  // POMODORO COUNTDOWN
  useEffect(() => {
    if (!timerRunning) return undefined;

    const interval = setInterval(() => {
      setSecondsLeft((current) => Math.max(0, current - 1));
    }, 1000);

    return () => clearInterval(interval);
  }, [timerRunning]);

  useEffect(() => {
    if (secondsLeft !== 0 || !timerRunning) return;

    setTimerRunning(false);
    setSessionComplete(true);

    if (pomodoroMode === "focus") {
      const completedSessions = focusSessions + 1;
      const nextMode = completedSessions % 4 === 0 ? "longBreak" : "shortBreak";
      setFocusSessions(completedSessions);
      setPomodoroMode(nextMode);
      const nextMinutes = timerType === "fixed"
        ? (nextMode === "longBreak" ? 15 : 5)
        : customDurations[nextMode];
      setSecondsLeft(nextMinutes * 60);
      setCompletionMessage("Focus session complete! Time for a little break ♡");
    } else {
      setPomodoroMode("focus");
      setSecondsLeft((timerType === "fixed" ? 25 : customDurations.focus) * 60);
      setCompletionMessage("Break complete! Ready for another focus session? ♡");
    }
  }, [secondsLeft, timerRunning, pomodoroMode, focusSessions, timerType, customDurations]);

  // TOAST TIMER
  useEffect(() => {
    if (!message) return;

    const timer = setTimeout(() => setMessage(null), 4000);
    return () => clearTimeout(timer);
  }, [message]);

  // SUBJECT MANAGEMENT
  const saveSubject = async (e) => {
    e.preventDefault();
    if (subjectBusy) return;

    const cleanName = subjectName.trim();

    if (!cleanName) return;

    if (cleanName.length > 100) {
      setMessage({
        type: "error",
        text: "Subject name must not exceed 100 characters."
      });
      return;
    }

    const duplicate = subjects.some(
      (subject) =>
        subject.name.toLowerCase() === cleanName.toLowerCase() &&
        subject.id !== editingSubject?.id
    );

    if (duplicate) {
      setMessage({
        type: "error",
        text: "You already have this subject."
      });
      return;
    }

    setSubjectBusy(true);

    try {
      let result;

      if (editingSubject) {
        result = await supabase
          .from("subjects")
          .update({ name: cleanName })
          .eq("id", editingSubject.id)
          .eq("user_id", user.id);
      } else {
        result = await supabase
          .from("subjects")
          .insert({
            name: cleanName,
            user_id: user.id
          });
      }

      if (result.error) throw result.error;

      await fetchSubjects();
      await fetchTasks();

      setSubjectName("");
      setEditingSubject(null);
      setShowSubjects(false);

      setMessage({
        type: "success",
        text: editingSubject
          ? "Subject updated successfully! ♡"
          : "New subject added! ♡"
      });
    } catch (error) {
      setMessage({ type: "error", text: error.message });
    } finally {
      setSubjectBusy(false);
    }
  };

  const deleteSubject = async (subject) => {
    const confirmed = window.confirm(
      `Delete "${subject.name}"? Linked tasks will be kept without a subject.`
    );

    if (!confirmed || subjectBusy) return;

    setSubjectBusy(true);

    try {
      const { error } = await supabase
        .from("subjects")
        .delete()
        .eq("id", subject.id)
        .eq("user_id", user.id);

      if (error) throw error;

      await fetchSubjects();
      await fetchTasks();

      setMessage({
        type: "success",
        text: "Subject deleted. Your tasks are safe! ♡"
      });
    } catch (error) {
      setMessage({ type: "error", text: error.message });
    } finally {
      setSubjectBusy(false);
    }
  };

  // TASK STATISTICS
  const total = tasks.length;
  const completed = tasks.filter((task) => task.completed).length;
  const pending = total - completed;

  const progress = total
    ? Math.round((completed / total) * 100)
    : 0;

  // DEADLINE HELPERS (use local calendar date, avoiding timezone shifts)
  const getLocalDateString = () => {
    const now = new Date();
    const year = now.getFullYear();
    const month = String(now.getMonth() + 1).padStart(2, "0");
    const day = String(now.getDate()).padStart(2, "0");
    return `${year}-${month}-${day}`;
  };

  const getDeadlineStatus = (dateString, isCompleted = false) => {
    if (!dateString || isCompleted) return "";
    // Supabase DATE values are YYYY-MM-DD; trim any time/whitespace defensively.
    const due = String(dateString).trim().slice(0, 10);
    const today = getLocalDateString();
    if (due < today) return "Overdue";
    if (due === today) return "Due Today";
    return "Upcoming";
  };

  const formatDueDate = (dateString) => {
    if (!dateString) return "";
    const [year, month, day] = String(dateString).trim().slice(0, 10).split("-").map(Number);
    return new Date(year, month - 1, day).toLocaleDateString("en-GB", {
      day: "numeric", month: "short", year: "numeric"
    });
  };

  // TASK SEARCH AND FILTER
  const filteredTasks = tasks.filter((task) => {
    const matchesSearch =
      `${task.title} ${task.description || ""} ${task.subjects?.name || ""} ${task.category || "Uncategorised"}`
        .toLowerCase()
        .includes(search.toLowerCase());

    const matchesFilter =
      filter === "All" ||
      (filter === "Completed" && task.completed) ||
      (filter === "Pending" && !task.completed);

    const matchesCategory =
      categoryFilter === "All categories" ||
      (categoryFilter === "Uncategorised" && !task.category) ||
      task.category === categoryFilter;

    const dueDateValue = task.due_date ? String(task.due_date).trim().slice(0, 10) : "";
    const deadlineStatus = getDeadlineStatus(dueDateValue, task.completed);
    let matchesDeadline = true;

    if (deadlineFilter === "No deadline") {
      matchesDeadline = !dueDateValue;
    } else if (deadlineFilter === "Upcoming") {
      matchesDeadline = Boolean(dueDateValue) && !task.completed && deadlineStatus === "Upcoming";
    } else if (deadlineFilter === "Overdue" || deadlineFilter === "Due Today") {
      matchesDeadline = !task.completed && deadlineStatus === deadlineFilter;
    }

    return matchesSearch && matchesFilter && matchesCategory && matchesDeadline;
  });

  // EDGE FUNCTION CALL
  const invokeTaskFunction = async (functionName, body) => {
    const {
      data: { session },
      error: sessionError
    } = await supabase.auth.getSession();

    if (sessionError) throw sessionError;

    if (!session?.access_token) {
      throw new Error("Please sign in again.");
    }

    const { data, error } = await supabase.functions.invoke(
      functionName,
      {
        body,
        headers: {
          Authorization: `Bearer ${session.access_token}`
        }
      }
    );

    if (error) {
      let errorMessage = error.message;

      if (error.context instanceof Response) {
        try {
          const details = await error.context.json();
          errorMessage = details.error || errorMessage;
        } catch {
          // Keep original error
        }
      }

      throw new Error(errorMessage);
    }

    if (!data?.success) {
      throw new Error(data?.error || "Something went wrong.");
    }

    return data;
  };

  // OPEN ADD TASK
  const openAdd = () => {
    setEditTarget(null);
    setTitle("");
    setDescription("");
    setPriority("Medium");
    setSubjectId("");
    setCategory("Assignment");
    setDueDate("");
    setShowAdd(true);
  };

  // OPEN EDIT TASK
  const openEdit = (task) => {
    setEditTarget(task);
    setTitle(task.title);
    setDescription(task.description || "");
    setPriority(task.priority || "Medium");
    setSubjectId(task.subject_id || "");
    setCategory(task.category || "Assignment");
    setDueDate(task.due_date || "");
    setShowAdd(true);
  };

  // CREATE OR EDIT TASK
  const addTask = async (e) => {
    e.preventDefault();

    if (busy) return;

    if (!title.trim()) {
      setMessage({
        type: "error",
        text: "Please enter a task name."
      });
      return;
    }

    if (title.trim().length > 100) {
      setMessage({
        type: "error",
        text: "Task name must not exceed 100 characters."
      });
      return;
    }

    if (description.trim().length > 500) {
      setMessage({
        type: "error",
        text: "Description must not exceed 500 characters."
      });
      return;
    }

    setBusy(true);

    try {
      await invokeTaskFunction(
        editTarget ? "edit-task" : "create-task",
        {
          ...(editTarget ? { taskId: editTarget.id } : {}),
          title: title.trim(),
          description: description.trim(),
          priority,
          subjectId: subjectId || null,
          category,
          dueDate: dueDate || null
        }
      );

      setTitle("");
      setDescription("");
      setPriority("Medium");
      setSubjectId("");
      setCategory("Assignment");
      setDueDate("");
      setEditTarget(null);
      setShowAdd(false);
      setFilter("All");
      setSearch("");

      setMessage({
        type: "success",
        text: editTarget
          ? "Your little goal has been updated! ♡"
          : "A little goal has been added! ♡"
      });

      await fetchTasks();
    } catch (error) {
      setMessage({ type: "error", text: error.message });
    } finally {
      setBusy(false);
    }
  };

  // TOGGLE TASK
  const toggleTask = async (taskId) => {
    if (busy) return;

    setBusy(true);

    try {
      const result = await invokeTaskFunction(
        "toggle-task",
        { taskId }
      );

      const nextCompleted = Math.max(0, todayCompleted + (result.completed ? 1 : -1));
      const { error: progressError } = await supabase
        .from("study_daily_progress")
        .upsert({
          user_id: user.id,
          activity_date: getLocalDateString(),
          daily_goal: dailyGoal,
          completed_tasks: nextCompleted,
        }, { onConflict: "user_id,activity_date" });
      if (progressError) throw progressError;
      setTodayCompleted(nextCompleted);
      await refreshStudyProgress();

      setMessage({
        type: "success",
        text: result.completed
          ? "One step closer! Proud of you ♡"
          : "Task moved back to your to-do list."
      });

      await fetchTasks();
    } catch (error) {
      setMessage({ type: "error", text: error.message });
    } finally {
      setBusy(false);
    }
  };

  // DELETE TASK
  const deleteTask = async () => {
    if (!deleteTarget || busy) return;

    setBusy(true);

    try {
      await invokeTaskFunction("delete-task", {
        taskId: deleteTarget.id
      });

      setDeleteTarget(null);

      setMessage({
        type: "success",
        text: "Task removed from your journal."
      });

      await fetchTasks();
    } catch (error) {
      setMessage({ type: "error", text: error.message });
    } finally {
      setBusy(false);
    }
  };

  // LOGOUT
  const logout = async () => {
    try {
      const { error } = await supabase.auth.signOut();
      if (error) throw error;
    } catch (error) {
      setMessage({ type: "error", text: error.message });
    }
  };

  const date = new Date().toLocaleDateString("en-GB", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric"
  });

  const hour = new Date().getHours();

  // CALENDAR VIEW HELPERS
  const calendarYear = calendarMonth.getFullYear();
  const calendarMonthIndex = calendarMonth.getMonth();
  const calendarMonthLabel = calendarMonth.toLocaleDateString("en-GB", {
    month: "long",
    year: "numeric",
  });
  const calendarFirstDay = new Date(calendarYear, calendarMonthIndex, 1).getDay();
  const calendarDaysInMonth = new Date(calendarYear, calendarMonthIndex + 1, 0).getDate();
  const calendarCellCount = Math.ceil((calendarFirstDay + calendarDaysInMonth) / 7) * 7;
  const calendarCells = Array.from({ length: calendarCellCount }, (_, index) => {
    const cellDate = new Date(calendarYear, calendarMonthIndex, index - calendarFirstDay + 1);
    const key = `${cellDate.getFullYear()}-${String(cellDate.getMonth() + 1).padStart(2, "0")}-${String(cellDate.getDate()).padStart(2, "0")}`;
    return {
      date: cellDate,
      key,
      inCurrentMonth: cellDate.getMonth() === calendarMonthIndex,
      tasks: tasks.filter((task) => task.due_date && String(task.due_date).trim().slice(0, 10) === key),
    };
  });
  const selectedDateTasks = tasks.filter(
    (task) => task.due_date && String(task.due_date).trim().slice(0, 10) === selectedCalendarDate
  );
  const selectedDateLabel = selectedCalendarDate
    ? new Date(`${selectedCalendarDate}T00:00:00`).toLocaleDateString("en-GB", {
        weekday: "long", day: "numeric", month: "long", year: "numeric",
      })
    : "Selected date";

  // DAILY STUDY GOALS AND STREAK DATA
  const refreshStudyProgress = useCallback(async () => {
    const today = getLocalDateString();
    const fromDate = new Date();
    fromDate.setDate(fromDate.getDate() - 59);
    const fromKey = `${fromDate.getFullYear()}-${String(fromDate.getMonth() + 1).padStart(2, "0")}-${String(fromDate.getDate()).padStart(2, "0")}`;

    const { data, error } = await supabase
      .from("study_daily_progress")
      .select("activity_date, daily_goal, completed_tasks")
      .eq("user_id", user.id)
      .gte("activity_date", fromKey)
      .order("activity_date", { ascending: true });

    if (error) throw error;
    const records = data || [];
    const todayRecord = records.find((item) => String(item.activity_date).slice(0, 10) === today);
    setWeeklyRecords(records);
    setDailyGoal(todayRecord?.daily_goal || 3);
    setTodayCompleted(todayRecord?.completed_tasks || 0);
    setGoalLoading(false);
  }, [user.id]);

  useEffect(() => {
    refreshStudyProgress().catch((error) => {
      setGoalLoading(false);
      setMessage({ type: "error", text: `Study goals: ${error.message}` });
    });
  }, [refreshStudyProgress]);

  const saveDailyGoal = async () => {
    if (goalSaving) return;
    setGoalSaving(true);
    try {
      const { error } = await supabase
        .from("study_daily_progress")
        .upsert({
          user_id: user.id,
          activity_date: getLocalDateString(),
          daily_goal: dailyGoal,
          completed_tasks: todayCompleted,
        }, { onConflict: "user_id,activity_date" });
      if (error) throw error;
      await refreshStudyProgress();
      setMessage({ type: "success", text: "Your daily study goal has been saved! ♡" });
    } catch (error) {
      setMessage({ type: "error", text: error.message });
    } finally {
      setGoalSaving(false);
    }
  };

  const todayProgress = Math.min(100, Math.round((todayCompleted / Math.max(1, dailyGoal)) * 100));
  const weeklyDays = Array.from({ length: 7 }, (_, index) => {
    const dateValue = new Date();
    dateValue.setDate(dateValue.getDate() - (6 - index));
    const key = `${dateValue.getFullYear()}-${String(dateValue.getMonth() + 1).padStart(2, "0")}-${String(dateValue.getDate()).padStart(2, "0")}`;
    const record = weeklyRecords.find((item) => String(item.activity_date).slice(0, 10) === key);
    return { key, label: dateValue.toLocaleDateString("en", { weekday: "short" }), completed: record?.completed_tasks || 0, goal: record?.daily_goal || dailyGoal };
  });
  const progressByDate = new Map(weeklyRecords.map((item) => [String(item.activity_date).slice(0, 10), item]));
  let streak = 0;
  const streakCursor = new Date();
  const todayRecordForStreak = progressByDate.get(getLocalDateString());
  if (!todayRecordForStreak || todayRecordForStreak.completed_tasks < todayRecordForStreak.daily_goal) streakCursor.setDate(streakCursor.getDate() - 1);
  for (let i = 0; i < 60; i++) {
    const key = `${streakCursor.getFullYear()}-${String(streakCursor.getMonth() + 1).padStart(2, "0")}-${String(streakCursor.getDate()).padStart(2, "0")}`;
    const record = progressByDate.get(key);
    if (!record || record.completed_tasks < record.daily_goal) break;
    streak += 1;
    streakCursor.setDate(streakCursor.getDate() - 1);
  }

  const greeting =
    hour < 12
      ? "Good morning"
      : hour < 18
      ? "Good afternoon"
      : "Good evening";

  const stats = [
    {
      label: "All tasks",
      value: total,
      icon: ClipboardList,
      color: "lilac"
    },
    {
      label: "Completed",
      value: completed,
      icon: CircleCheck,
      color: "matcha"
    },
        {
      label: "Still to do",
      value: pending,
      icon: Clock3,
      color: "peach"
    }
  ];

  const navigation = [
    { label: "My dashboard", value: "All", icon: LayoutDashboard }
  ];

  return (
    <div className="journal-layout">

      {sidebarOpen && (
        <div
          className="sidebar-overlay"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* SIDEBAR */}
      <aside className={`journal-sidebar ${sidebarOpen ? "open" : ""}`}>
        <div className="journal-brand">
          <Flower2 size={27} />
          <h2>studyspace.</h2>
        </div>

        <p className="brand-tagline">
          your little happy place ♡
        </p>

        <span className="sidebar-label">MY SPACE</span>

        <nav className="journal-nav">
          {navigation.map((item) => (
            <button
              key={item.value}
              className={`journal-nav-item ${!tasksView && !calendarView && !subjectsView && !pomodoroView && !goalsView && filter === item.value ? "active" : ""}`}
              onClick={() => {
                setFilter(item.value);
                setCalendarView(false);
                setTasksView(false);
                setSubjectsView(false);
                setPomodoroView(false);
                setGoalsView(false);
                setSidebarOpen(false);
              }}
            >
              <item.icon size={19} />
              {item.label}
            </button>
          ))}

          <button
            className={`journal-nav-item ${tasksView ? "active" : ""}`}
            type="button"
            onClick={() => {
              setTasksView(true);
              setCalendarView(false);
              setSubjectsView(false);
              setPomodoroView(false);
                setGoalsView(false);
              setFilter("All");
              setSidebarOpen(false);
            }}
          >
            <ClipboardList size={19} />
            My Tasks
          </button>

          <button
            className={`journal-nav-item ${calendarView ? "active" : ""}`}
            onClick={() => {
              setCalendarView(true);
              setTasksView(false);
              setSubjectsView(false);
              setPomodoroView(false);
                setGoalsView(false);
              setSidebarOpen(false);
            }}
          >
            <CalendarDays size={19} />
            Calendar
          </button>

          <button
            className={`journal-nav-item ${subjectsView ? "active" : ""}`}
            type="button"
            onClick={() => {
              setSubjectsView(true);
              setCalendarView(false);
              setTasksView(false);
              setPomodoroView(false);
                setGoalsView(false);
              setSidebarOpen(false);
            }}
          >
            <BookOpen size={19} />
            My Subjects ({subjects.length})
          </button>

          <button
            className={`journal-nav-item ${pomodoroView ? "active" : ""}`}
            type="button"
            onClick={() => {
              setPomodoroView(true);
              setGoalsView(false);
              setCalendarView(false);
              setTasksView(false);
              setSubjectsView(false);
              setSidebarOpen(false);
            }}
          >
            <Timer size={19} />
            Focus Timer
          </button>

          <button
            className={`journal-nav-item ${goalsView ? "active" : ""}`}
            type="button"
            onClick={() => {
              setGoalsView(true);
              setPomodoroView(false);
              setCalendarView(false);
              setTasksView(false);
              setSubjectsView(false);
              setSidebarOpen(false);
            }}
          >
            <Target size={19} />
            Study Goals
          </button>
        </nav>

        <div className="sidebar-bottom">
          <div className="sticky-note">
            <div className="sticky-tape" />
            <h3>a little reminder</h3>
            <p>
              You are doing
              <br />
              better than
              <br />
              you think.
            </p>
            <Heart size={19} />
          </div>

          <div className="student-profile">
            <div className="student-avatar">
              {name.charAt(0).toUpperCase()}
            </div>
            <div className="student-info">
              <strong>{name}</strong>
              <small>My student account</small>
            </div>
          </div>

          <button className="logout-button" onClick={logout}>
            <LogOut size={17} />
            Sign out
          </button>
        </div>
      </aside>

      {/* MAIN CONTENT */}
      <main className="journal-main">
        <header className="journal-header">
          <div className="header-left">
            <button
              className="mobile-menu icon-button"
              aria-label="Open menu"
              onClick={() => setSidebarOpen(true)}
            >
              <Menu />
            </button>

            {!calendarView && !tasksView && !subjectsView && !pomodoroView && !goalsView && (
              <span>MY STUDY JOURNAL / OVERVIEW</span>
            )}
          </div>

          {!calendarView && !tasksView && !subjectsView && !pomodoroView && !goalsView && (
            <div className="journal-date">
              <CalendarDays size={16} />
              {date}
            </div>
          )}
        </header>

        {!calendarView && !tasksView && !subjectsView && !pomodoroView && !goalsView && <>
        {/* WELCOME BANNER */}
        <section className="welcome-banner">
          <div className="welcome-content">
            <span className="welcome-label">
              <Sparkles size={15} />
              A fresh start awaits
            </span>

            <h1>{greeting}, {name}!</h1>

            <p>
              Let's make today a little more productive.
            </p>

            <span className="welcome-pill">
              One step at a time ♡
            </span>
          </div>

          <div className="welcome-art">
            <svg viewBox="0 0 240 180" aria-hidden="true">
              <ellipse cx="125" cy="159" rx="92" ry="10" fill="#d8c9e5" />

              <g transform="rotate(-5 120 145)">
                <rect x="42" y="132" width="165" height="24" rx="6" fill="#aa9bc6" />
                <rect x="52" y="137" width="149" height="14" rx="3" fill="#fffaf1" />
              </g>

              <g transform="rotate(4 120 122)">
                <rect x="54" y="110" width="147" height="24" rx="6" fill="#9fb79c" />
                <rect x="63" y="115" width="132" height="14" rx="3" fill="#fffaf1" />
              </g>

              <path
                d="M88 55 H157 V88 Q157 111 122 111 Q88 111 88 88 Z"
                fill="#fff8ed"
                stroke="#b7a4c8"
                strokeWidth="2"
              />

              <path
                d="M157 65 Q190 59 182 84 Q177 96 157 90"
                fill="none"
                stroke="#fff8ed"
                strokeWidth="9"
              />

              <ellipse cx="122" cy="55" rx="34" ry="8" fill="#c49f88" />

              <path
                d="M110 41 Q98 28 110 15 M130 41 Q118 28 130 15"
                fill="none"
                stroke="#ffffff"
                strokeWidth="3"
                strokeLinecap="round"
              />

              <text x="122" y="90" textAnchor="middle" fontSize="27" fill="#d3a1b0">♡</text>
              <text x="35" y="65" fontSize="29" fill="#ffffff">✧</text>
              <text x="192" y="35" fontSize="30" fill="#ffffff">✧</text>
              <text x="201" y="107" fontSize="19" fill="#ffffff">✿</text>
            </svg>
          </div>
        </section>

        {/* STATISTICS */}
        <section className="journal-stats">
          {stats.map((stat) => (
            <article key={stat.label} className={`stat-card ${stat.color}`}>
              <div>
                <p>{stat.label}</p>
                <h2>{stat.value}</h2>
              </div>
              <div className="stat-icon">
                <stat.icon size={29} />
              </div>
            </article>
          ))}
        </section>
        </>}

        {/* TOP PROGRESS OVERVIEW */}
        {!calendarView && !tasksView && !subjectsView && !pomodoroView && !goalsView && (
          <section className="journal-card" style={{ marginTop: 20, padding: "18px 22px", display: "flex", alignItems: "center", gap: 20, flexWrap: "wrap" }}>
            <div style={{ flex: 1, minWidth: 180 }}>
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12, marginBottom: 9 }}>
                <div>
                  <h2 style={{ margin: 0, fontSize: "1.15rem" }}>Your study progress</h2>
                  <p style={{ margin: "4px 0 0", fontSize: "0.88rem" }}>Every little win matters ♡</p>
                </div>
                <strong style={{ color: "#806b9b", fontSize: "1.7rem" }}>{progress}%</strong>
              </div>
              <div style={{ height: 10, borderRadius: 20, background: "#eee8f2", overflow: "hidden" }}>
                <div style={{ width: `${progress}%`, height: "100%", borderRadius: 20, background: "linear-gradient(90deg, #b19acb, #9fb79c)", transition: "width 250ms ease" }} />
              </div>
              <small style={{ display: "block", marginTop: 7, color: "#927da9" }}>{completed} of {total} tasks completed</small>
            </div>
            <div style={{ display: "flex", alignItems: "center", gap: 10, padding: "10px 15px", borderRadius: 14, background: "#f5f0fa", color: "#806b9b" }}>
              <CircleCheck size={22} />
              <div><strong style={{ display: "block", fontSize: "1.1rem" }}>{pending}</strong><small>tasks remaining</small></div>
            </div>
          </section>
        )}

        {!calendarView && !tasksView && !subjectsView && !pomodoroView && !goalsView && (
          <section className="journal-card" style={{ marginTop: 18, padding: "18px 22px", display: "flex", alignItems: "center", justifyContent: "space-between", gap: 18, flexWrap: "wrap" }}>
            <div style={{ flex: 1, minWidth: 180 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 8, color: "#806b9b" }}><Target size={18} /><strong>Today's study goal</strong></div>
              <p style={{ margin: "5px 0 10px", fontSize: ".88rem" }}>{todayCompleted} of {dailyGoal} tasks completed · {streak} day streak <Flame size={13} style={{ display: "inline", verticalAlign: "middle" }} /></p>
              <div style={{ height: 8, borderRadius: 20, background: "#eee8f2", overflow: "hidden" }}><div style={{ width: `${todayProgress}%`, height: "100%", background: "linear-gradient(90deg, #b19acb, #9fb79c)" }} /></div>
            </div>
            <button className="secondary-button" type="button" onClick={() => { setGoalsView(true); setCalendarView(false); setTasksView(false); setSubjectsView(false); setPomodoroView(false); }}>View study goals <TrendingUp size={16} /></button>
          </section>
        )}

        {!calendarView && !tasksView && !subjectsView && !pomodoroView && !goalsView && (
          <section className="journal-card" style={{ marginTop: 24, padding: 22 }}>
            <div className="section-heading" style={{ alignItems: "center", flexWrap: "wrap" }}>
              <div>
                <h2>My calendar</h2>
                <p>Your deadlines at a glance ♡</p>
              </div>
              <button
                type="button"
                className="secondary-button"
                onClick={() => setCalendarView(true)}
              >
                Open full calendar <CalendarDays size={16} />
              </button>
            </div>

            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12, margin: "16px 0" }}>
              <button
                type="button"
                className="icon-button"
                aria-label="Previous month"
                onClick={() => setCalendarMonth(new Date(calendarYear, calendarMonthIndex - 1, 1))}
              >
                ‹
              </button>
              <h3 style={{ margin: 0, color: "#806b9b" }}>{calendarMonthLabel}</h3>
              <button
                type="button"
                className="icon-button"
                aria-label="Next month"
                onClick={() => setCalendarMonth(new Date(calendarYear, calendarMonthIndex + 1, 1))}
              >
                ›
              </button>
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "repeat(7, minmax(0, 1fr))", gap: 6 }}>
              {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((day) => (
                <div key={day} style={{ textAlign: "center", padding: "5px 1px", fontSize: "0.75rem", fontWeight: 700, color: "#927da9" }}>
                  {day}
                </div>
              ))}
              {calendarCells.map((cell) => {
                const isSelected = cell.key === selectedCalendarDate;
                const isToday = cell.key === getLocalDateString();
                return (
                  <button
                    key={cell.key}
                    type="button"
                    onClick={() => setSelectedCalendarDate(cell.key)}
                    aria-label={`${cell.key}, ${cell.tasks.length} tasks`}
                    style={{
                      minHeight: 58,
                      minWidth: 0,
                      padding: "5px 2px",
                      display: "flex",
                      flexDirection: "column",
                      alignItems: "center",
                      justifyContent: "center",
                      gap: 4,
                      borderRadius: 10,
                      border: isSelected ? "2px solid #9b83b5" : "1px solid #eee8f2",
                      background: isSelected ? "#f1eafa" : cell.inCurrentMonth ? "#fffdf9" : "#faf8fb",
                      color: cell.inCurrentMonth ? "#51465d" : "#b9b0c0",
                      opacity: cell.inCurrentMonth ? 1 : 0.55,
                      cursor: "pointer",
                    }}
                  >
                    <span style={{ display: "inline-flex", alignItems: "center", justifyContent: "center", width: 25, height: 25, borderRadius: 20, background: isToday ? "#dce9d8" : "transparent", fontWeight: 700, fontSize: "0.85rem" }}>
                      {cell.date.getDate()}
                    </span>
                    {cell.tasks.length > 0 && (
                      <span style={{ width: 6, height: 6, borderRadius: "50%", background: cell.tasks.some((task) => !task.completed) ? "#a58bbf" : "#91aa8b" }} />
                    )}
                  </button>
                );
              })}
            </div>

            <div style={{ marginTop: 18, paddingTop: 16, borderTop: "1px solid #eee8f2" }}>
              <div className="section-heading" style={{ alignItems: "center", flexWrap: "wrap" }}>
                <div>
                  <h3 style={{ margin: 0, color: "#806b9b", fontSize: "1rem" }}>{selectedDateLabel}</h3>
                  <p>{selectedDateTasks.length} {selectedDateTasks.length === 1 ? "deadline" : "deadlines"}</p>
                </div>
                <button
                  type="button"
                  className="secondary-button"
                  onClick={() => setCalendarView(true)}
                >
                  View details
                </button>
              </div>
              {selectedDateTasks.length === 0 ? (
                <p style={{ margin: "12px 0 0", color: "#927da9", fontSize: "0.9rem" }}>No deadlines on this date. Enjoy the breathing space! ♡</p>
              ) : (
                <div style={{ display: "grid", gap: 8, marginTop: 12 }}>
                  {selectedDateTasks.slice(0, 3).map((task) => (
                    <div key={task.id} style={{ display: "flex", alignItems: "center", gap: 9, padding: "9px 11px", borderRadius: 10, background: "#faf7fc" }}>
                      <span style={{ width: 7, height: 7, flexShrink: 0, borderRadius: "50%", background: task.completed ? "#91aa8b" : "#a58bbf" }} />
                      <span style={{ flex: 1, minWidth: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", fontSize: "0.9rem", color: "#51465d" }}>{task.title}</span>
                      <small style={{ color: task.completed ? "#688064" : "#927da9" }}>{task.completed ? "Done" : "To do"}</small>
                    </div>
                  ))}
                  {selectedDateTasks.length > 3 && <small style={{ color: "#927da9" }}>+{selectedDateTasks.length - 3} more deadlines</small>}
                </div>
              )}
            </div>
          </section>
        )}

        {calendarView ? (
          <section className="journal-card" style={{ marginTop: 24, padding: 24 }}>
            <div className="section-heading" style={{ alignItems: "center", flexWrap: "wrap" }}>
              <div>
                <h2>My study calendar</h2>
                <p>Keep track of your little deadlines, one day at a time.</p>
              </div>
              <button
                className="secondary-button"
                type="button"
                onClick={() => {
                  const now = new Date();
                  setCalendarMonth(new Date(now.getFullYear(), now.getMonth(), 1));
                  setSelectedCalendarDate(getLocalDateString());
                }}
              >
                Today
              </button>
            </div>

            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12, margin: "20px 0" }}>
              <button
                type="button"
                className="icon-button"
                aria-label="Previous month"
                onClick={() => setCalendarMonth(new Date(calendarYear, calendarMonthIndex - 1, 1))}
              >
                ‹
              </button>
              <h3 style={{ margin: 0, color: "#806b9b" }}>{calendarMonthLabel}</h3>
              <button
                type="button"
                className="icon-button"
                aria-label="Next month"
                onClick={() => setCalendarMonth(new Date(calendarYear, calendarMonthIndex + 1, 1))}
              >
                ›
              </button>
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "repeat(7, minmax(0, 1fr))", gap: 7 }}>
              {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((day) => (
                <div key={day} style={{ textAlign: "center", padding: "8px 2px", fontSize: "0.78rem", fontWeight: 700, color: "#927da9" }}>
                  {day}
                </div>
              ))}
              {calendarCells.map((cell) => {
                const isSelected = cell.key === selectedCalendarDate;
                const isToday = cell.key === getLocalDateString();
                return (
                  <button
                    key={cell.key}
                    type="button"
                    onClick={() => setSelectedCalendarDate(cell.key)}
                    aria-label={`${cell.key}, ${cell.tasks.length} tasks`}
                    style={{
                      minHeight: 94,
                      minWidth: 0,
                      padding: 7,
                      textAlign: "left",
                      borderRadius: 12,
                      border: isSelected ? "2px solid #9b83b5" : "1px solid #eee8f2",
                      background: isSelected ? "#f1eafa" : cell.inCurrentMonth ? "#fffdf9" : "#faf8fb",
                      color: cell.inCurrentMonth ? "#51465d" : "#b9b0c0",
                      opacity: cell.inCurrentMonth ? 1 : 0.65,
                      cursor: "pointer",
                      overflow: "hidden",
                    }}
                  >
                    <span style={{ display: "inline-flex", alignItems: "center", justifyContent: "center", width: 25, height: 25, borderRadius: 20, background: isToday ? "#dce9d8" : "transparent", fontWeight: 700, fontSize: "0.85rem" }}>
                      {cell.date.getDate()}
                    </span>
                    {cell.tasks.slice(0, 2).map((task) => (
                      <span key={task.id} style={{ display: "block", marginTop: 4, padding: "3px 5px", borderRadius: 6, background: task.completed ? "#e6eee3" : "#eee8f8", color: task.completed ? "#688064" : "#806b9b", fontSize: "0.68rem", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                        {task.title}
                      </span>
                    ))}
                    {cell.tasks.length > 2 && <small style={{ display: "block", marginTop: 3 }}>+{cell.tasks.length - 2} more</small>}
                  </button>
                );
              })}
            </div>

            <div style={{ marginTop: 26, paddingTop: 20, borderTop: "1px solid #eee8f2" }}>
              <div className="section-heading" style={{ alignItems: "center", flexWrap: "wrap" }}>
                <div>
                  <h2 style={{ fontSize: "1.15rem" }}>{selectedDateLabel}</h2>
                  <p>{selectedDateTasks.length} {selectedDateTasks.length === 1 ? "task" : "tasks"} scheduled</p>
                </div>
                <button
                  type="button"
                  className="primary-button"
                  onClick={() => {
                    openAdd();
                    setDueDate(selectedCalendarDate);
                  }}
                  disabled={busy}
                >
                  <Plus size={17} /> Add task on this date
                </button>
              </div>
              {selectedDateTasks.length === 0 ? (
                <div className="empty-state" style={{ marginTop: 12 }}>
                  <CalendarDays size={34} />
                  <h3>A clear little day</h3>
                  <p>No deadlines on this date. Enjoy the breathing space!</p>
                </div>
              ) : (
                <div className="task-list" style={{ marginTop: 12 }}>
                  {selectedDateTasks.map((task) => (
                    <article key={task.id} className={`journal-task ${task.completed ? "completed" : ""}`}>
                      <button
                        className={`task-checkbox ${task.completed ? "checked" : ""}`}
                        aria-label={task.completed ? "Mark as pending" : "Mark as completed"}
                        aria-pressed={task.completed}
                        disabled={busy}
                        onClick={() => toggleTask(task.id)}
                      >
                        {task.completed && <Check size={16} />}
                      </button>
                      <div className="task-details" style={{ flex: 1, minWidth: 0 }}>
                        <span className="task-title">{task.title}</span>
                        <div className="task-meta-badges">
                          <small className={`category-tag category-${(task.category || "uncategorised").toLowerCase()}`}>{task.category || "Uncategorised"}</small>
                          <small className={`priority-tag ${(task.priority || "Medium").toLowerCase()}`}>{task.priority || "Medium"}</small>
                        </div>
                        {task.subjects?.name && <small style={{ color: "#806b9b" }}>{task.subjects.name}</small>}
                      </div>
                      <button type="button" className="delete-button edit-button" aria-label="Edit task" disabled={busy} onClick={() => openEdit(task)}>
                        <Pencil size={17} />
                      </button>
                    </article>
                  ))}
                </div>
              )}
            </div>
          </section>
        ) : tasksView ? (
        <div className="journal-content-grid" style={{ gridTemplateColumns: "minmax(0, 1fr)" }}>
          {/* TASK LIST */}
          <section className="journal-card tasks-card">
            <div className="section-heading">
              <div>
                <h2>My Tasks</h2>
                <p>Organise your goals and keep track of every little step.</p>
              </div>
              <button
                className="primary-button add-task-button"
                type="button"
                onClick={openAdd}
                disabled={busy}
              >
                <Plus size={18} /> Add task
              </button>
            </div>

            <div className="task-search">
              <Search size={18} />
              <input
                type="search"
                placeholder="Find a task..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>

            <div className="task-filters">
              {["All", "Pending", "Completed"].map((item) => (
                <button
                  key={item}
                  className={filter === item ? "active" : ""}
                  onClick={() => setFilter(item)}
                >
                  {item}
                </button>
              ))}
            </div>

            <div className="category-filter-row">
              <label htmlFor="category-filter">Category</label>
              <select
                id="category-filter"
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value)}
                aria-label="Filter tasks by category"
              >
                <option>All categories</option>
                <option>Uncategorised</option>
                <option>Assignment</option>
                <option>Revision</option>
                <option>Quiz</option>
                <option>Exam</option>
                <option>Project</option>
                <option>Others</option>
              </select>
            </div>

            <div className="deadline-filter-row">
              <label htmlFor="deadline-filter">Deadline</label>
              <select
                id="deadline-filter"
                value={deadlineFilter}
                onChange={(e) => setDeadlineFilter(e.target.value)}
              >
                <option>All deadlines</option>
                <option>Overdue</option>
                <option>Due Today</option>
                <option>Upcoming</option>
                <option>No deadline</option>
              </select>
            </div>

            <div className="task-list">
              {loading ? (
                <div className="empty-state">
                  <p>Loading your little goals...</p>
                </div>
                              ) : filteredTasks.length === 0 ? (
                <div className="empty-state">
                  <BookOpen size={42} />
                  <h3>
                    {tasks.length === 0
                      ? "A fresh little page"
                      : "No matching tasks"}
                  </h3>
                  <p>
                    {tasks.length === 0
                      ? "Add your first goal and begin your journey."
                      : "Try another search or filter."}
                  </p>
                </div>
              ) : (
                filteredTasks.map((task) => (
                  <article
                    key={task.id}
                    className={`journal-task ${task.completed ? "completed" : ""}`}
                  >
                    <button
                      className={`task-checkbox ${task.completed ? "checked" : ""}`}
                      aria-label={task.completed ? "Mark as pending" : "Mark as completed"}
                      aria-pressed={task.completed}
                      disabled={busy}
                      onClick={() => toggleTask(task.id)}
                    >
                      {task.completed && <Check size={16} />}
                    </button>

                    <div
                      className="task-details"
                      style={{
                        flex: 1,
                        minWidth: 0,
                        overflowWrap: "anywhere"
                      }}
                    >
                      <span className="task-title">{task.title}</span>

                      {task.description && (
                        <p
                          className="task-description"
                          style={{
                            fontSize: "0.85rem",
                            margin: "5px 0",
                            whiteSpace: "pre-wrap",
                            opacity: 0.8
                          }}
                        >
                          {task.description}
                        </p>
                      )}

                      <div className="task-meta-badges">
                        <small className={`category-tag category-${(task.category || "uncategorised").toLowerCase()}`}>
                          {task.category || "Uncategorised"}
                        </small>
                        {task.due_date && (
                          <small className={`deadline-tag deadline-${getDeadlineStatus(task.due_date, task.completed).toLowerCase().replace(/\s+/g, "-")}`}>
                            <CalendarDays size={12} />
                            {task.completed ? "Due" : getDeadlineStatus(task.due_date, task.completed)}: {formatDueDate(task.due_date)}
                          </small>
                        )}
                      </div>

                      {task.subjects?.name && (
                        <small
                          style={{
                            display: "inline-flex",
                            alignItems: "center",
                            gap: 5,
                            marginTop: 5,
                            padding: "4px 9px",
                            borderRadius: 20,
                            background: "#eee8f8",
                            color: "#806b9b"
                          }}
                        >
                          <BookOpen size={12} />
                          {task.subjects.name}
                        </small>
                      )}

                      {task.created_at && (
                        <small
                          className="task-created"
                          style={{
                            display: "flex",
                            alignItems: "center",
                            gap: 5,
                            marginTop: 5,
                            opacity: 0.7
                          }}
                        >
                          <CalendarDays size={13} />
                          Created:{" "}
                          {new Date(task.created_at).toLocaleDateString("en-GB", {
                            day: "numeric",
                            month: "short",
                            year: "numeric"
                          })}
                        </small>
                      )}
                    </div>

                    <span className={`priority-tag ${(task.priority || "Medium").toLowerCase()}`}>
                      {task.priority || "Medium"}
                    </span>

                    <button
                      type="button"
                      className="delete-button edit-button"
                      aria-label="Edit task"
                      title="Edit task"
                      disabled={busy}
                      onClick={() => openEdit(task)}
                      style={{ color: "#927da9" }}
                    >
                      <Pencil size={17} />
                    </button>

                    <button
                      className="delete-button"
                      aria-label="Delete task"
                      title="Delete task"
                      disabled={busy}
                      onClick={() => setDeleteTarget(task)}
                    >
                      <Trash2 size={17} />
                    </button>
                  </article>
                ))
              )}
            </div>
          </section>

        </div>
        ) : goalsView ? (
          <section className="journal-card" style={{ marginTop: 24, padding: "clamp(22px, 4vw, 34px)" }}>
            <div style={{ display: "flex", alignItems: "center", gap: 14, marginBottom: 24 }}>
              <div style={{ width: 52, height: 52, borderRadius: 17, display: "grid", placeItems: "center", background: "#eee8f8", color: "#806b9b" }}><Target size={26} /></div>
              <div><h2 style={{ margin: 0 }}>Study goals ♡</h2><p style={{ margin: "5px 0 0" }}>Small daily wins turn into big progress.</p></div>
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(190px, 1fr))", gap: 14, marginBottom: 20 }}>
              <article style={{ padding: 20, borderRadius: 18, background: "#f0eafa", color: "#725b89" }}>
                <div style={{ display: "flex", alignItems: "center", gap: 8, fontSize: ".9rem" }}><Flame size={19} /> Current streak</div>
                <div style={{ fontSize: "2.2rem", fontWeight: 750, marginTop: 9 }}>{goalLoading ? "—" : streak} <span style={{ fontSize: ".95rem", fontWeight: 550 }}>days</span></div>
                <small>Days in a row you reached your goal</small>
              </article>
              <article style={{ padding: 20, borderRadius: 18, background: "#e8f0e5", color: "#688064" }}>
                <div style={{ display: "flex", alignItems: "center", gap: 8, fontSize: ".9rem" }}><CircleCheck size={19} /> Today's progress</div>
                <div style={{ fontSize: "2.2rem", fontWeight: 750, marginTop: 9 }}>{goalLoading ? "—" : `${todayCompleted}/${dailyGoal}`}</div>
                <small>{todayProgress}% of your daily target</small>
              </article>
            </div>

            <section style={{ padding: 20, border: "1px solid #eee6f4", borderRadius: 18, background: "#fffdfb", marginBottom: 20 }}>
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 14, flexWrap: "wrap" }}>
                <div><h3 style={{ margin: 0, color: "#51465d" }}>Your daily target</h3><p style={{ margin: "5px 0 0", fontSize: ".88rem" }}>How many tasks would you like to complete today?</p></div>
                <div style={{ display: "flex", alignItems: "center", gap: 9 }}>
                  <input aria-label="Daily task goal" type="number" min="1" max="20" value={dailyGoal} onChange={(event) => setDailyGoal(Math.max(1, Math.min(20, Number(event.target.value) || 1)))} style={{ width: 76, padding: "10px 12px", border: "1px solid #ded3e8", borderRadius: 10, color: "#725b89", background: "#fff", font: "inherit" }} />
                  <button className="primary-button" type="button" onClick={saveDailyGoal} disabled={goalSaving || goalLoading}>{goalSaving ? "Saving..." : "Save goal"}</button>
                </div>
              </div>
              <div style={{ height: 12, borderRadius: 20, background: "#eee8f2", overflow: "hidden", marginTop: 18 }}><div style={{ width: `${todayProgress}%`, height: "100%", borderRadius: 20, background: "linear-gradient(90deg, #b19acb, #9fb79c)", transition: "width 250ms ease" }} /></div>
              <div style={{ display: "flex", justifyContent: "space-between", gap: 10, marginTop: 8, color: "#927da9", fontSize: ".82rem" }}><span>{todayCompleted} completed</span><span>{Math.max(0, dailyGoal - todayCompleted)} to go</span></div>
              {todayCompleted >= dailyGoal && <p style={{ margin: "14px 0 0", color: "#688064", fontWeight: 650 }}>You reached today's goal! So proud of you ♡</p>}
            </section>

            <section style={{ padding: 20, border: "1px solid #eee6f4", borderRadius: 18, background: "#fffdfb" }}>
              <div style={{ display: "flex", alignItems: "center", gap: 9, marginBottom: 18 }}><TrendingUp size={20} color="#806b9b" /><div><h3 style={{ margin: 0, color: "#51465d" }}>This week's progress</h3><p style={{ margin: "4px 0 0", fontSize: ".85rem" }}>Your completed tasks over the last 7 days</p></div></div>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(7, minmax(0, 1fr))", gap: 8, alignItems: "end", minHeight: 150 }}>
                {weeklyDays.map((day) => {
                  const height = Math.max(6, Math.min(100, Math.round((day.completed / Math.max(1, day.goal)) * 100)));
                  return <div key={day.key} style={{ display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "end", gap: 7, minWidth: 0, height: 150 }}>
                    <small style={{ color: "#806b9b", fontSize: ".72rem", fontWeight: 650 }}>{day.completed}</small>
                    <div title={`${day.completed} of ${day.goal} tasks`} style={{ width: "min(100%, 34px)", height: `${height}%`, minHeight: 6, borderRadius: "9px 9px 4px 4px", background: day.completed >= day.goal ? "#9fb79c" : "#b9a5cc", transition: "height 250ms ease" }} />
                    <small style={{ color: "#927da9", fontSize: ".72rem" }}>{day.label}</small>
                  </div>;
                })}
              </div>
            </section>
          </section>
        ) : pomodoroView ? (
          <section className="journal-card" style={{ marginTop: 24, padding: "clamp(22px, 4vw, 42px)", maxWidth: 850, marginLeft: "auto", marginRight: "auto" }}>
            <div style={{ textAlign: "center", marginBottom: 26 }}>
              <div style={{ width: 58, height: 58, margin: "0 auto 14px", borderRadius: 18, display: "grid", placeItems: "center", background: "#eee8f8", color: "#806b9b" }}>
                {pomodoroMode === "focus" ? <Timer size={29} /> : <Coffee size={29} />}
              </div>
              <h2 style={{ margin: 0 }}>A little focus time ♡</h2>
              <p style={{ marginTop: 7 }}>Small focused steps make big progress.</p>
            </div>

            <div style={{ maxWidth: 570, margin: "0 auto 24px", padding: "15px 18px", borderRadius: 18, background: "#fbf8fd", border: "1px solid #eee6f4" }}>
              <div style={{ textAlign: "center", marginBottom: 10, color: "#9a88aa", fontSize: "0.76rem", fontWeight: 700, letterSpacing: "0.09em", textTransform: "uppercase" }}>Choose timer style</div>
              <div style={{ display: "flex", justifyContent: "center", gap: 8 }}>
                <button type="button" onClick={() => {
                  setTimerRunning(false); setTimerType("fixed");
                  const minutes = pomodoroMode === "focus" ? 25 : pomodoroMode === "shortBreak" ? 5 : 15;
                  setSecondsLeft(minutes * 60); setSessionComplete(false); setCompletionMessage("");
                }} style={{ flex: 1, maxWidth: 220, padding: "11px 14px", borderRadius: 12, border: timerType === "fixed" ? "1.5px solid #9279a8" : "1px solid #e9e0ef", background: timerType === "fixed" ? "#9279a8" : "#fff", color: timerType === "fixed" ? "#fff" : "#806b9b", fontWeight: 650, cursor: "pointer", boxShadow: timerType === "fixed" ? "0 4px 12px #9279a82b" : "none" }}>
                  <span style={{ display: "block", fontSize: "0.9rem" }}>Classic Pomodoro</span>
                  <span style={{ display: "block", fontSize: "0.72rem", fontWeight: 500, opacity: 0.85, marginTop: 2 }}>25 / 5 / 15 min</span>
                </button>
                <button type="button" onClick={() => {
                  setTimerRunning(false); setTimerType("custom");
                  setSecondsLeft(customDurations[pomodoroMode] * 60); setSessionComplete(false); setCompletionMessage("");
                }} style={{ flex: 1, maxWidth: 220, padding: "11px 14px", borderRadius: 12, border: timerType === "custom" ? "1.5px solid #9279a8" : "1px solid #e9e0ef", background: timerType === "custom" ? "#9279a8" : "#fff", color: timerType === "custom" ? "#fff" : "#806b9b", fontWeight: 650, cursor: "pointer", boxShadow: timerType === "custom" ? "0 4px 12px #9279a82b" : "none" }}>
                  <span style={{ display: "block", fontSize: "0.9rem" }}>My own timer</span>
                  <span style={{ display: "block", fontSize: "0.72rem", fontWeight: 500, opacity: 0.85, marginTop: 2 }}>Set your own minutes</span>
                </button>
              </div>
            </div>

            {timerType === "custom" && (
              <div style={{ maxWidth: 520, margin: "0 auto 24px", padding: 18, borderRadius: 18, background: "#faf7fc", border: "1px solid #eee6f4" }}>
                <p style={{ margin: "0 0 14px", textAlign: "center", fontWeight: 650, color: "#806b9b" }}>Choose your timer (minutes)</p>
                <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(125px, 1fr))", gap: 12 }}>
                  {[
                    { id: "focus", label: "Focus" }, { id: "shortBreak", label: "Short break" }, { id: "longBreak", label: "Long break" },
                  ].map((item) => (
                    <label key={item.id} style={{ display: "grid", gap: 6, fontSize: "0.88rem", color: "#806b9b" }}>
                      {item.label}
                      <input type="number" min="1" max="180" value={customDurations[item.id]}
                        onChange={(event) => {
                          const value = Math.max(1, Math.min(180, Number(event.target.value) || 1));
                          setCustomDurations((current) => ({ ...current, [item.id]: value }));
                          if (!timerRunning && pomodoroMode === item.id) setSecondsLeft(value * 60);
                        }}
                        style={{ width: "100%", boxSizing: "border-box", padding: "10px 12px", borderRadius: 10, border: "1px solid #ded3e8", background: "white", color: "#725b89" }} />
                    </label>
                  ))}
                </div>
                <p style={{ margin: "12px 0 0", fontSize: "0.78rem", textAlign: "center", color: "#a091ad" }}>Set each duration from 1 to 180 minutes.</p>
              </div>
            )}

            <div style={{ maxWidth: 570, margin: "0 auto 22px" }}>
              <div style={{ textAlign: "center", marginBottom: 10, color: "#9a88aa", fontSize: "0.76rem", fontWeight: 700, letterSpacing: "0.09em", textTransform: "uppercase" }}>What are you doing now?</div>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(3, minmax(0, 1fr))", gap: 10 }}>
                {[
                  { id: "focus", label: "Focus", hint: "Deep work", icon: <Timer size={19} /> },
                  { id: "shortBreak", label: "Short break", hint: "Quick rest", icon: <Coffee size={19} /> },
                  { id: "longBreak", label: "Long break", hint: "Recharge", icon: <Coffee size={19} /> },
                ].map((mode) => {
                  const mins = timerType === "fixed" ? (mode.id === "focus" ? 25 : mode.id === "shortBreak" ? 5 : 15) : customDurations[mode.id];
                  const active = pomodoroMode === mode.id;
                  return (
                    <button key={mode.id} type="button" onClick={() => {
                      setTimerRunning(false); setPomodoroMode(mode.id); setSecondsLeft(mins * 60);
                      setSessionComplete(false); setCompletionMessage("");
                    }} style={{ minWidth: 0, padding: "13px 8px", borderRadius: 16, border: active ? "1.5px solid #9279a8" : "1px solid #eee6f4", background: active ? "linear-gradient(145deg, #f1e9f8, #f8f4fb)" : "#fff", color: active ? "#725b89" : "#927da9", cursor: "pointer", textAlign: "center", boxShadow: active ? "0 5px 14px #9279a81c" : "none" }}>
                      <span style={{ display: "flex", justifyContent: "center", marginBottom: 5, opacity: active ? 1 : 0.75 }}>{mode.icon}</span>
                      <span style={{ display: "block", fontSize: "0.88rem", fontWeight: 700 }}>{mode.label}</span>
                      <span style={{ display: "block", fontSize: "0.7rem", marginTop: 3, opacity: 0.75 }}>{mode.hint} · {mins}m</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div style={{ maxWidth: 390, margin: "0 auto", padding: "clamp(24px, 5vw, 42px)", borderRadius: 26, background: "linear-gradient(145deg, #f5effa, #f5f7f0)", textAlign: "center" }}>
              <div style={{ fontSize: "clamp(3.8rem, 12vw, 5.8rem)", lineHeight: 1.1, fontWeight: 700, letterSpacing: "-0.06em", color: "#725b89", fontVariantNumeric: "tabular-nums" }}>
                {String(Math.floor(secondsLeft / 60)).padStart(2, "0")}:{String(secondsLeft % 60).padStart(2, "0")}
              </div>
              <p style={{ margin: "10px 0 24px", color: "#927da9" }}>
                {pomodoroMode === "focus" ? "Time to focus on one little goal." : "Take a breath. You deserve a pause."}
              </p>
              <div style={{ display: "flex", justifyContent: "center", gap: 10, flexWrap: "wrap" }}>
                <button
                  type="button"
                  className="primary-button"
                  onClick={() => { setTimerRunning((running) => !running); setSessionComplete(false); setCompletionMessage(""); }}
                  style={{ minWidth: 132 }}
                >
                  {timerRunning ? <Pause size={17} /> : <Play size={17} />}
                  {timerRunning ? "Pause" : secondsLeft === 0 ? "Start again" : "Start"}
                </button>
                <button
                  type="button"
                  className="secondary-button"
                  onClick={() => {
                    setTimerRunning(false);
                    setSecondsLeft((timerType === "fixed" ? (pomodoroMode === "focus" ? 25 : pomodoroMode === "shortBreak" ? 5 : 15) : customDurations[pomodoroMode]) * 60);
                    setSessionComplete(false);
                    setCompletionMessage("");
                  }}
                >
                  <RotateCcw size={16} /> Reset
                </button>
              </div>
            </div>

            <div style={{ marginTop: 24, display: "flex", justifyContent: "center", alignItems: "center", gap: 10, color: "#806b9b" }}>
              <CircleCheck size={19} />
              <span><strong>{focusSessions}</strong> focus {focusSessions === 1 ? "session" : "sessions"} completed</span>
            </div>
            <div style={{ display: "flex", justifyContent: "center", gap: 8, marginTop: 13 }}>
              {[0, 1, 2, 3].map((item) => (
                <span key={item} aria-label={`Focus session ${item + 1} ${item < focusSessions % 4 ? "completed" : "not completed"}`} style={{ width: 11, height: 11, borderRadius: "50%", background: item < focusSessions % 4 ? "#91aa8b" : "#e9e1ef" }} />
              ))}
            </div>
            {sessionComplete && (
              <p role="status" style={{ textAlign: "center", marginTop: 18, color: "#688064", fontWeight: 600 }}>
                {completionMessage}
              </p>
            )}
            <p style={{ textAlign: "center", margin: "22px 0 0", fontSize: "0.82rem", color: "#a091ad" }}>
              {timerType === "fixed" ? "Fixed: 25 min focus · 5 min short break · 15 min long break" : `Custom: ${customDurations.focus} min focus · ${customDurations.shortBreak} min short break · ${customDurations.longBreak} min long break`} · long break after 4 focus sessions
            </p>
          </section>
        ) : subjectsView ? (
          <section className="journal-card" style={{ marginTop: 24, padding: 24 }}>
            <div className="section-heading" style={{ alignItems: "center", flexWrap: "wrap", gap: 16 }}>
              <div>
                <h2>My subjects ♡</h2>
                <p>Keep all your study subjects organised in one little space.</p>
              </div>
              <button
                className="primary-button"
                type="button"
                onClick={() => {
                  setEditingSubject(null);
                  setSubjectName("");
                  setShowSubjects(true);
                }}
                disabled={subjectBusy}
              >
                <Plus size={18} /> Add subject
              </button>
            </div>

            <div style={{ display: "flex", alignItems: "center", gap: 8, margin: "18px 0 20px", color: "#927da9", fontSize: "0.9rem" }}>
              <BookOpen size={17} />
              {subjects.length} {subjects.length === 1 ? "subject" : "subjects"} in your study space
            </div>

            {subjects.length === 0 ? (
              <div className="empty-state" style={{ padding: "42px 18px" }}>
                <BookOpen size={42} />
                <h3>Your subject space is waiting</h3>
                <p>Add your first subject to keep related tasks organised.</p>
                <button
                  className="primary-button"
                  type="button"
                  onClick={() => {
                    setEditingSubject(null);
                    setSubjectName("");
                    setShowSubjects(true);
                  }}
                  disabled={subjectBusy}
                >
                  <Plus size={18} /> Add your first subject
                </button>
              </div>
            ) : (
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(min(100%, 250px), 1fr))", gap: 16 }}>
                {subjects.map((subject, index) => {
                  const linkedTasks = tasks.filter((task) => task.subject_id === subject.id);
                  const doneTasks = linkedTasks.filter((task) => task.completed).length;
                  return (
                    <article
                      key={subject.id}
                      style={{
                        padding: 20,
                        border: "1px solid #eee5f2",
                        borderRadius: 18,
                        background: index % 2 === 0 ? "#fffdf9" : "#faf7fc",
                        boxShadow: "0 4px 16px rgba(100, 75, 120, 0.04)",
                        minWidth: 0
                      }}
                    >
                      <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: 12 }}>
                        <div style={{ display: "flex", alignItems: "center", gap: 12, minWidth: 0 }}>
                          <div style={{ width: 44, height: 44, flexShrink: 0, display: "grid", placeItems: "center", borderRadius: 13, background: "#eee8f8", color: "#806b9b" }}>
                            <BookOpen size={22} />
                          </div>
                          <div style={{ minWidth: 0 }}>
                            <h3 style={{ margin: 0, color: "#51465d", overflowWrap: "anywhere", fontSize: "1.05rem" }}>{subject.name}</h3>
                            <small style={{ color: "#927da9" }}>Study subject</small>
                          </div>
                        </div>
                        <div style={{ display: "flex", gap: 5, flexShrink: 0 }}>
                          <button
                            type="button"
                            className="delete-button edit-button"
                            aria-label={`Edit ${subject.name}`}
                            title="Edit subject"
                            disabled={subjectBusy}
                            onClick={() => {
                              setEditingSubject(subject);
                              setSubjectName(subject.name);
                              setShowSubjects(true);
                            }}
                          >
                            <Pencil size={17} />
                          </button>
                          <button
                            type="button"
                            className="delete-button"
                            aria-label={`Delete ${subject.name}`}
                            title="Delete subject"
                            disabled={subjectBusy}
                            onClick={() => deleteSubject(subject)}
                          >
                            <Trash2 size={17} />
                          </button>
                        </div>
                      </div>
                      <div style={{ display: "flex", justifyContent: "space-between", gap: 10, marginTop: 20, paddingTop: 14, borderTop: "1px solid #eee8f2", color: "#806b9b", fontSize: "0.85rem" }}>
                        <span>{linkedTasks.length} {linkedTasks.length === 1 ? "task" : "tasks"}</span>
                        <span>{doneTasks} completed</span>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </section>
        ) : null}

        <footer className="journal-footer">
          <span>Made for little wins and big dreams ♡</span>
          <span>
            <ShieldCheck size={15} />
            Private workspace
          </span>
        </footer>
      </main>

      {/* ADD AND EDIT TASK MODAL */}
      {showAdd && (
        <div className="modal-overlay">
          <section
            className="journal-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="add-heading"
          >
            <button
              className="modal-close"
              aria-label="Close"
              disabled={busy}
              onClick={() => setShowAdd(false)}
            >
              <X size={21} />
            </button>

            <Flower2 size={30} />

            <h2 id="add-heading">
              {editTarget ? "Edit your little goal" : "A new little goal"}
            </h2>

            <p>
              {editTarget
                ? "Make a little change to your goal."
                : "What would you like to achieve?"}
            </p>

            <form className="modal-form" onSubmit={addTask}>
              <label>
                Task name
                <input
                  type="text"
                  placeholder="e.g. Finish web assignment"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  maxLength={100}
                  autoFocus
                  required
                />
              </label>

              <label>
                Description (optional)
                <textarea
                  placeholder="Add a little more detail..."
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  maxLength={500}
                  rows={3}
                  style={{
                    width: "100%",
                    boxSizing: "border-box",
                    resize: "vertical",
                    padding: 12,
                    border: "1px solid #e4dce9",
                    borderRadius: 10,
                    font: "inherit",
                    color: "inherit",
                    background: "#fffdf9"
                  }}
                />
                <small style={{ textAlign: "right", opacity: 0.7 }}>
                  {description.length}/500
                </small>
              </label>

              {/* SUBJECT DROPDOWN */}
              <label>
                Subject (optional)
                <select
                  value={subjectId}
                  onChange={(e) => setSubjectId(e.target.value)}
                >
                  <option value="">No subject</option>
                  {subjects.map((subject) => (
                    <option key={subject.id} value={subject.id}>
                      {subject.name}
                    </option>
                  ))}
                </select>
              </label>
                            {/* TASK CATEGORY */}
              <label>
                Category
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                >
                  <option value="Assignment">📚 Assignment</option>
                  <option value="Revision">📝 Revision</option>
                  <option value="Quiz">🧪 Quiz</option>
                  <option value="Exam">🎓 Exam</option>
                  <option value="Project">📁 Project</option>
                  <option value="Others">📌 Others</option>
                </select>
              </label>

              <label>
                Due date (optional)
                <input
                  type="date"
                  value={dueDate}
                  onChange={(e) => setDueDate(e.target.value)}
                />
                <small style={{ opacity: 0.7 }}>
                  Leave blank if this task has no deadline.
                </small>
              </label>

              <label>
                Priority
                <select
                  value={priority}
                  onChange={(e) => setPriority(e.target.value)}
                >
                  <option value="Low">Low — take it easy</option>
                  <option value="Medium">Medium — keep going</option>
                  <option value="High">High — important</option>
                </select>
              </label>

              <button
                className="primary-button"
                type="submit"
                disabled={busy}
              >
                {editTarget ? <Check size={18} /> : <Plus size={18} />}
                {busy
                  ? "Saving..."
                  : editTarget
                  ? "Save changes"
                  : "Add my little goal"}
              </button>
            </form>
          </section>
        </div>
      )}

      {/* ADD / EDIT SUBJECT MODAL */}
      {showSubjects && (
        <div
          className="modal-overlay"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget && !subjectBusy) {
              setShowSubjects(false);
              setEditingSubject(null);
              setSubjectName("");
            }
          }}
        >
          <section
            className="journal-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="subjects-heading"
          >
            <button
              className="modal-close"
              aria-label="Close subject form"
              disabled={subjectBusy}
              onClick={() => {
                setShowSubjects(false);
                setEditingSubject(null);
                setSubjectName("");
              }}
            >
              <X size={21} />
            </button>

            <BookOpen size={30} />
            <h2 id="subjects-heading">{editingSubject ? "Edit subject" : "Add a subject"}</h2>
            <p>{editingSubject ? "Give your subject a new name." : "Create a subject to keep your study space organised."}</p>

            <form className="modal-form" onSubmit={saveSubject}>
              <label>
                Subject name
                <input
                  type="text"
                  placeholder="e.g. Data Structures"
                  value={subjectName}
                  onChange={(e) => setSubjectName(e.target.value)}
                  maxLength={100}
                  autoFocus
                  required
                />
              </label>

              <button className="primary-button" type="submit" disabled={subjectBusy}>
                {subjectBusy ? "Saving..." : editingSubject ? "Save changes" : "Add subject"}
              </button>
              <button
                className="secondary-button"
                type="button"
                disabled={subjectBusy}
                onClick={() => {
                  setShowSubjects(false);
                  setEditingSubject(null);
                  setSubjectName("");
                }}
              >
                Cancel
              </button>
            </form>
          </section>
        </div>
      )}

      {/* DELETE TASK CONFIRMATION */}
      {deleteTarget && (
        <div className="modal-overlay">
          <section
            className="journal-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="delete-heading"
          >
            <Trash2 size={28} />

            <h2 id="delete-heading">Let this task go?</h2>

            <p>
              Are you sure you want to delete "{deleteTarget.title}"?
            </p>

            <div className="modal-actions">
              <button
                className="secondary-button"
                disabled={busy}
                onClick={() => setDeleteTarget(null)}
              >
                Keep it
              </button>

              <button
                className="danger-button"
                disabled={busy}
                onClick={deleteTask}
              >
                {busy ? "Deleting..." : "Delete task"}
              </button>
            </div>
          </section>
        </div>
      )}

      {/* NOTIFICATION */}
      {message && (
        <div
          className={`journal-toast ${message.type}`}
          role={message.type === "error" ? "alert" : "status"}
        >
          {message.type === "success" ? <Heart size={19} /> : <X size={19} />}

          <span>{message.text}</span>

          <button
            aria-label="Dismiss notification"
            onClick={() => setMessage(null)}
          >
            <X size={16} />
          </button>
        </div>
      )}
    </div>
  );
}