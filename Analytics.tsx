import React, { useState, useEffect } from "react";
import { useLocalStorage } from "usehooks-ts";
import {
  INITIAL_STATE,
  AppState,
  Task,
  Habit,
  DailyStats,
} from "./lib/store";
import { FocusArea } from "./components/FocusArea";
import { MentorChat } from "./components/MentorChat";
import { Analytics } from "./components/Analytics";
import { Journals } from "./components/Journals";
import { Onboarding } from "./components/Onboarding";
import { Mindmap } from "./components/Mindmap";
import { v4 as uuidv4 } from "uuid";
import {
  Flame,
  Target,
  Terminal,
  Shield,
  LayoutDashboard,
  Plus,
  Check,
  X,
  ShieldAlert,
  Activity,
  Settings,
  Book,
  Edit2,
  Download,
  Upload,
  GitBranch,
  Users,
  Wallet,
  GripVertical,
} from "lucide-react";
import { cn } from "./lib/utils";
import { motion, AnimatePresence } from "motion/react";
import { auth } from "./lib/firebase";
import { onAuthStateChanged, User } from "firebase/auth";
import {
  loadStateFromFirebase,
  saveStateToFirebase,
  deleteDocumentFromFirebase,
} from "./lib/sync";
import { KanbanBoard } from "./components/KanbanBoard";
import { FinanceManager } from "./components/FinanceManager";

function updateDailyStats(
  state: AppState,
  date: string,
  taskDelta: number,
  habitDelta: number,
): AppState {
  const currentStat: DailyStats = state.stats?.[date] || {
    date,
    habitsChecked: 0,
    tasksCompleted: 0,
  };
  const newStats = {
    ...state.stats,
    [date]: {
      date,
      habitsChecked: currentStat.habitsChecked + habitDelta,
      tasksCompleted: currentStat.tasksCompleted + taskDelta,
    },
  };
  return { ...state, stats: newStats };
}

const THOUGHTS = [
  "Дисциплина — это свобода.",
  "То, что стоит на пути, становится путем.",
  "Секрет успеха — в постоянстве цели.",
  "Сделай это сейчас. Иногда 'потом' становится 'никогда'.",
  "Препятствие — это лишь возможность проявить субъектность.",
  "Большинство людей переоценивают то, что они могут сделать за год, и недооценивают то, что могут сделать за десять.",
  "Субъектность начинается с управления своим вниманием.",
  "Успех — это сумма небольших усилий, повторяющихся изо дня в день.",
  "Не жди вдохновения. Приступай к работе, и оно придет.",
  "Лучшее время для старта было вчера. Следующее лучшее время — сейчас.",
];

function App() {
  const [state, setState] = useLocalStorage<AppState>(
    "architect-state",
    INITIAL_STATE,
  );
  const [activeTab, setActiveTab] = useState<
    | "dashboard"
    | "focus"
    | "mentor"
    | "stats"
    | "settings"
    | "journals"
    | "mindmaps"
    | "crm"
    | "finance"
  >("dashboard");
  const [isAddingHabit, setIsAddingHabit] = useState(false);
  const [newHabitTitle, setNewHabitTitle] = useState("");
  const [newHabitType, setNewHabitType] = useState<"good" | "bad">("good");
  const [resetConfirm, setResetConfirm] = useState("");

  const [isAddingTask, setIsAddingTask] = useState(false);
  const [newTaskTitle, setNewTaskTitle] = useState("");
  const [newTaskIsDaily, setNewTaskIsDaily] = useState(true);
  const [newTaskColor, setNewTaskColor] = useState<string | undefined>(
    undefined,
  );

  const [editingTaskId, setEditingTaskId] = useState<string | null>(null);
  const [editingTaskTitle, setEditingTaskTitle] = useState("");
  const [editingTaskIsDaily, setEditingTaskIsDaily] = useState(true);
  const [editingTaskColor, setEditingTaskColor] = useState<string | undefined>(
    undefined,
  );
  const [draggedTaskId, setDraggedTaskId] = useState<string | null>(null);

  const TASK_COLORS = [
    "#F81682",
    "#9f125a",
    "#c223c6",
    "#3b82f6",
    "#22c55e",
    "#eab308",
  ];

  const [user, setUser] = useState<User | null>(null);

  const fileInputRef = React.useRef<HTMLInputElement>(null);

  useEffect(() => {
    return onAuthStateChanged(auth, async (u) => {
      setUser(u);
      if (u) {
        const remoteState = await loadStateFromFirebase(u);
        if (remoteState) {
          setState(remoteState);
        } else {
          // If no remote state found, sync current local state up
          saveStateToFirebase(u, state);
        }
      }
    });
  }, []);

  // Sync to Firebase on changes
  useEffect(() => {
    if (user && state.userName) {
      const timeoutId = setTimeout(() => {
        saveStateToFirebase(user, state);
      }, 2000);
      return () => clearTimeout(timeoutId);
    }
  }, [state, user]);

  // Check and reset daily tracking if it's a new day
  useEffect(() => {
    const today = new Date().toISOString().split("T")[0];
    if (state.dailyTasksDate !== today) {
      setState((prev) => ({
        ...prev,
        dailyTasksDate: today,
        tasks: prev.tasks
          .filter((t) => t.isDaily || !t.completed)
          .map((t) => (t.isDaily ? { ...t, completed: false } : t)),
      }));
    }
  }, [state.dailyTasksDate, setState]);

  useEffect(() => {
    if (state.settings?.themeColor) {
      document.documentElement.setAttribute(
        "data-theme",
        state.settings.themeColor,
      );
    } else {
      document.documentElement.setAttribute("data-theme", "synthwave");
    }
    if (state.settings?.themeFont) {
      document.documentElement.setAttribute(
        "data-font",
        state.settings.themeFont,
      );
    } else {
      document.documentElement.setAttribute("data-font", "inter");
    }
  }, [state.settings?.themeColor, state.settings?.themeFont]);

  const handleTaskToggle = (id: string) => {
    const today = new Date().toISOString().split("T")[0];
    setState((prev) => {
      const task = prev.tasks.find((t) => t.id === id);
      if (!task) return prev;

      if (task.completed) {
        // Restore task
        let newState = {
          ...prev,
          tasks: prev.tasks.map((t) =>
            t.id === id ? { ...t, completed: false } : t,
          ),
        };
        newState = updateDailyStats(newState, today, -1, 0);
        return newState;
      } else {
        // Complete task
        let newState = {
          ...prev,
          tasks: prev.tasks.map((t) =>
            t.id === id ? { ...t, completed: true } : t,
          ),
        };
        newState = updateDailyStats(newState, today, 1, 0);
        return newState;
      }
    });
  };

  const handleTaskDrop = (e: React.DragEvent, targetId: string) => {
    e.preventDefault();
    const sourceId = e.dataTransfer.getData("text/plain");
    if (!sourceId || sourceId === targetId) return;

    setState((prev) => {
      const idx1 = prev.tasks.findIndex((t) => t.id === sourceId);
      const idx2 = prev.tasks.findIndex((t) => t.id === targetId);
      if (idx1 === -1 || idx2 === -1) return prev;
      
      const newTasks = [...prev.tasks];
      const [removed] = newTasks.splice(idx1, 1);
      newTasks.splice(idx2, 0, removed);
      
      return { ...prev, tasks: newTasks };
    });
    setDraggedTaskId(null);
  };

  const handleHabitCheck = (id: string, success: boolean) => {
    const today = new Date().toISOString().split("T")[0];
    setState((prev) => {
      let newState = {
        ...prev,
        habits: prev.habits.map((h) => {
          if (h.id !== id) return h;
          if (success) {
            return {
              ...h,
              streakCount: h.streakCount + 1,
              lastCheckedDate: today,
            };
          } else {
            return { ...h, streakCount: 0, lastCheckedDate: today };
          }
        }),
      };
      
      newState = updateDailyStats(newState, today, 0, 1);
      return newState;
    });
  };

  const handleTaskDelete = (e: React.MouseEvent, id: string) => {
    e.stopPropagation();
    if (user) deleteDocumentFromFirebase(user.uid, "tasks", id);
    setState((prev) => ({
      ...prev,
      tasks: prev.tasks.filter((t) => t.id !== id),
    }));
  };

  const handleAddTask = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTaskTitle.trim()) return;

    setState((prev) => ({
      ...prev,
      tasks: [
        ...prev.tasks,
        {
          id: uuidv4(),
          title: newTaskTitle.trim(),
          category: "custom",
          completed: false,
          isCustom: true,
          color: newTaskColor,
          isDaily: newTaskIsDaily,
        },
      ],
    }));
    setNewTaskTitle("");
    setNewTaskColor(undefined);
    setNewTaskIsDaily(true);
    setIsAddingTask(false);
  };

  const handleSaveEditedTask = (id: string) => {
    if (!editingTaskTitle.trim()) return;
    setState((prev) => ({
      ...prev,
      tasks: prev.tasks.map((t) =>
        t.id === id
          ? { ...t, title: editingTaskTitle.trim(), color: editingTaskColor, isDaily: editingTaskIsDaily }
          : t,
      ),
    }));
    setEditingTaskId(null);
  };

  const handleAddHabit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newHabitTitle.trim()) return;

    setState((prev) => ({
      ...prev,
      habits: [
        ...prev.habits,
        {
          id: uuidv4(),
          title: newHabitTitle.trim(),
          type: newHabitType,
          streakCount: 0,
          lastCheckedDate: null,
          createdAt: new Date().toISOString(),
        },
      ],
    }));

    setNewHabitTitle("");
    setIsAddingHabit(false);
  };

  const handleExportState = () => {
    const blob = new Blob([JSON.stringify(state, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `architect_config_${new Date().toISOString().split("T")[0]}.json`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const handleImportState = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const importedData = JSON.parse(event.target?.result as string);
        if (importedData && typeof importedData === "object") {
          setState(importedData as AppState);
          alert("Конфигурация успешно загружена.");
        }
      } catch (err) {
        alert("Ошибка при чтении файла конфигурации.");
      }
    };
    reader.readAsText(file);
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const ALL_TABS = [
    { id: "dashboard", label: "Трекер", icon: LayoutDashboard },
    { id: "crm", label: "CRM", icon: Users },
    { id: "finance", label: "Финансы", icon: Wallet },
    { id: "mindmaps", label: "Приоритеты", icon: GitBranch },
    { id: "focus", label: "Фокус", icon: Target },
    { id: "mentor", label: "Наставник (В разработке)", icon: Terminal },
    { id: "journals", label: "Дневники и заметки", icon: Book },
    { id: "stats", label: "Данные", icon: Activity },
  ] as const;

  const handleToggleTab = (tabId: string) => {
    setState((prev) => {
      const currentTabs = prev.settings?.enabledTabs || [
        "dashboard",
        "focus",
        "mentor",
        "stats",
        "journals",
      ];
      let newTabs: string[];
      if (currentTabs.includes(tabId)) {
        if (tabId === "dashboard") return prev; // Dashboard is mandatory
        newTabs = currentTabs.filter((id) => id !== tabId);
      } else {
        newTabs = [...currentTabs, tabId];
      }
      return { ...prev, settings: { ...prev.settings, enabledTabs: newTabs } };
    });
  };

  const handleDropTab = (e: React.DragEvent, targetTabId: string) => {
    e.preventDefault();
    const draggedTabId = e.dataTransfer.getData("text/plain");
    if (!draggedTabId || draggedTabId === targetTabId) return;

    const currentOrder = state.settings?.tabOrder || ALL_TABS.map((t) => t.id);
    const newOrder = [...currentOrder];

    // Ensure all ALL_TABS are in newOrder
    ALL_TABS.forEach((t) => {
      if (!newOrder.includes(t.id)) newOrder.push(t.id);
    });

    const oldIndex = newOrder.indexOf(draggedTabId);
    const newIndex = newOrder.indexOf(targetTabId);

    if (oldIndex > -1 && newIndex > -1) {
      const [removed] = newOrder.splice(oldIndex, 1);
      newOrder.splice(newIndex, 0, removed);
      setState((prev) => ({
        ...prev,
        settings: { ...prev.settings, tabOrder: newOrder },
      }));
    }
  };

  const enabledTabsList = state.settings?.enabledTabs || [
    "dashboard",
    "focus",
    "mentor",
    "stats",
    "journals",
  ];
  const tabOrderList = state.settings?.tabOrder || ALL_TABS.map((t) => t.id);

  const sortedTabs = [...ALL_TABS].sort((a, b) => {
    const iA = tabOrderList.indexOf(a.id);
    const iB = tabOrderList.indexOf(b.id);
    return (iA === -1 ? 999 : iA) - (iB === -1 ? 999 : iB);
  });
  const visibleTabs = sortedTabs.filter((t) => enabledTabsList.includes(t.id));

  if (!state.userName) {
    return (
      <Onboarding
        onComplete={(name, u) => {
          setState((prev) => ({ ...prev, userName: name }));
          if (u) {
            // If logged in via Google here, the onAuthStateChanged will catch it, but we set local name explicitly
          }
        }}
      />
    );
  }

  return (
    <div className="flex h-screen overflow-hidden bg-[#0A050A] text-[#e0e0e0] font-sans selection:bg-primary/30">
      {/* Sidebar navigation */}
      <aside className="hidden md:flex w-64 bg-[#050005] border-r border-[#F81682]/10 flex-col py-8 z-10 relative">
        <div className="flex items-center gap-3 px-8 mb-12">
          <div className="w-8 h-8 bg-primary rounded flex items-center justify-center text-white shadow-neon font-bold">
            <Shield size={18} />
          </div>
          <div>
            <h1 className="font-bold tracking-tight text-sm uppercase text-[#e0e0e0] truncate max-w-[140px]">
              {state.userName || "Архитектор"}
            </h1>
            <p className="text-[10px] text-primary/70 font-mono tracking-widest uppercase">
              v1.3 // Субъект
            </p>
          </div>
        </div>

        <nav className="flex-1 px-4 space-y-2 overflow-y-auto scrollbar-hide">
          {visibleTabs.map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as any)}
              className={cn(
                "w-full flex items-center gap-3 p-3 rounded-lg transition-all font-medium text-xs justify-start uppercase tracking-tighter shrink-0 border border-transparent",
                activeTab === tab.id
                  ? "bg-[#0A050A] text-primary border-[#F81682]/20 shadow-neon"
                  : "text-white/40 hover:text-white/80 hover:bg-[#1a0510]/50",
              )}
            >
              <tab.icon
                size={20}
                className={cn(
                  activeTab === tab.id ? "text-primary" : "opacity-70",
                )}
              />
              <span>{tab.label}</span>
            </button>
          ))}
          <button
            onClick={() => setActiveTab("settings")}
            className={cn(
              "w-full flex items-center gap-3 p-3 rounded-lg transition-all font-medium text-xs justify-start uppercase tracking-tighter mt-auto shrink-0 border border-transparent",
              activeTab === "settings"
                ? "bg-[#0A050A] text-primary border-primary/20 shadow-neon"
                : "text-white/40 hover:text-white/80 hover:bg-[#1a0510]/50",
            )}
          >
            <Settings
              size={20}
              className={cn(
                activeTab === "settings" ? "text-primary" : "opacity-70",
              )}
            />
            <span>Настройки</span>
          </button>
        </nav>

      </aside>

      {/* Bottom navigation (Mobile) */}
      <nav className="md:hidden fixed bottom-0 left-0 right-0 max-h-24 bg-[#050505]/95 backdrop-blur-xl border-t border-white/10 z-50 flex items-end justify-between px-2 pt-2 pb-4 overflow-x-auto scrollbar-hide">
        {visibleTabs.map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id as any)}
            className={cn(
              "flex flex-col items-center justify-center gap-1 p-2 min-w-[64px] transition-colors rounded-lg",
              activeTab === tab.id
                ? "text-primary bg-white/5"
                : "text-white/40 hover:text-white/80",
            )}
          >
            <tab.icon
              size={20}
              className={cn(
                activeTab === tab.id ? "text-primary" : "opacity-70",
              )}
            />
            <span className="text-[9px] uppercase tracking-tighter truncate max-w-[56px] mt-1">
              {tab.label}
            </span>
          </button>
        ))}
        <button
          onClick={() => setActiveTab("settings")}
          className={cn(
            "flex flex-col items-center justify-center gap-1 p-2 min-w-[64px] transition-colors rounded-lg shrink-0 border-l border-white/10 ml-2",
            activeTab === "settings"
              ? "text-primary bg-white/5"
              : "text-white/40 hover:text-white/80",
          )}
        >
          <Settings
            size={20}
            className={cn(
              activeTab === "settings" ? "text-primary" : "opacity-70",
            )}
          />
          <span className="text-[9px] uppercase tracking-tighter truncate mt-1">
            Опции
          </span>
        </button>
      </nav>

      {/* Main Content Area */}
      <main className="flex-1 flex flex-col min-w-0 bg-[#070105] relative shadow-[inset_0_0_100px_rgba(248,22,130,0.03)]">
        <div className="flex-1 overflow-y-auto p-4 md:p-12 pb-[120px] md:pb-12">
          <AnimatePresence mode="wait">
            {activeTab === "dashboard" && (
              <motion.div
                key="dashboard"
                initial={{ opacity: 0, scale: 0.98, filter: "blur(5px)" }}
                animate={{ opacity: 1, scale: 1, filter: "blur(0px)" }}
                exit={{ opacity: 0, scale: 0.98, filter: "blur(5px)" }}
                transition={{ duration: 0.3 }}
                className="max-w-5xl mx-auto space-y-12"
              >
                <header className="border-b border-[#F81682]/10 pb-4 mb-6">
                  <h1 className="text-xs font-mono uppercase tracking-[0.3em] text-primary mb-1 text-neon">
                    Operational Status: Phase I
                  </h1>
                  <h2 className="text-4xl font-light tracking-tight text-white/90">
                    РЕСУРСНАЯ БАЗА:{" "}
                    <span className="font-bold text-primary text-neon">
                      ТРЕКЕР
                    </span>
                  </h2>

                  <div className="mt-4 p-4 border border-[#F81682]/10 bg-[#0C050B]/50 rounded-lg border-l-2 border-l-primary flex items-start gap-4 backdrop-blur-sm shadow-neon">
                    <span className="text-primary mt-1 font-serif text-3xl leading-none">
                      "
                    </span>
                    <div>
                      <h4 className="text-[10px] font-mono tracking-widest uppercase text-white/40 mb-1">
                        Мысль на день
                      </h4>
                      <p className="text-sm font-medium text-white/80">
                        {
                          THOUGHTS[
                            Math.floor(Date.now() / (1000 * 60 * 60 * 24)) %
                              THOUGHTS.length
                          ]
                        }
                      </p>
                    </div>
                  </div>
                </header>

                <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                  {/* Daily Quests */}
                  <div className="space-y-6">
                    <div className="flex items-center justify-between text-[#e0e0e0] mb-4 border-b border-[#F81682]/20 pb-2">
                      <div className="flex items-center gap-2">
                        <Target size={18} className="text-primary" />
                        <h3 className="font-mono text-xs font-bold tracking-widest uppercase text-white/80">
                          Задачи
                        </h3>
                      </div>
                      <button
                        onClick={() => setIsAddingTask(true)}
                        className="text-white/40 hover:text-primary transition-colors hover:shadow-neon rounded-full p-1"
                      >
                        <Plus size={16} />
                      </button>
                    </div>

                    <AnimatePresence>
                      {isAddingTask && (
                        <motion.form
                          initial={{ opacity: 0, height: 0 }}
                          animate={{ opacity: 1, height: "auto" }}
                          exit={{ opacity: 0, height: 0 }}
                          onSubmit={handleAddTask}
                          className="p-4 rounded-xl border border-primary/20 bg-[#0c050a] shadow-neon overflow-hidden mb-4"
                        >
                          <div className="flex flex-col gap-3">
                            <input
                              type="text"
                              value={newTaskTitle}
                              onChange={(e) => setNewTaskTitle(e.target.value)}
                              placeholder="Новая задача..."
                              className="bg-[#050005] border border-white/10 rounded px-3 py-2 font-mono text-sm text-[#e0e0e0] placeholder:text-white/30 focus:outline-none focus:border-primary/50 transition-colors"
                              autoFocus
                            />
                            <div className="flex items-center justify-between mb-2">
                              <div className="flex items-center gap-2">
                                <span className="text-xs text-white/40 uppercase font-mono mr-2">
                                  Приоритет:
                                </span>
                                {TASK_COLORS.map((c) => (
                                  <button
                                    key={c}
                                    type="button"
                                    onClick={() => setNewTaskColor(c)}
                                    className={cn(
                                      "w-5 h-5 rounded-full border-2 transition-all",
                                      newTaskColor === c
                                        ? "border-white scale-110 shadow-neon"
                                        : "border-transparent opacity-60 hover:opacity-100",
                                    )}
                                    style={{ backgroundColor: c }}
                                  />
                                ))}
                                <button
                                  type="button"
                                  onClick={() => setNewTaskColor(undefined)}
                                  className={cn(
                                    "w-5 h-5 rounded-full border-2 flex items-center justify-center transition-all",
                                    !newTaskColor
                                      ? "border-white scale-110"
                                      : "border-white/20 opacity-60 hover:opacity-100",
                                  )}
                                >
                                  <X size={10} />
                                </button>
                              </div>
                              <label className="flex items-center gap-2 cursor-pointer">
                                <input 
                                  type="checkbox" 
                                  checked={newTaskIsDaily} 
                                  onChange={(e) => setNewTaskIsDaily(e.target.checked)}
                                  className="w-3 h-3 accent-primary" 
                                />
                                <span className="text-[10px] uppercase font-mono text-white/50 tracking-widest">Ежедневно</span>
                              </label>
                            </div>
                            <div className="flex justify-end gap-2">
                              <button
                                type="button"
                                onClick={() => setIsAddingTask(false)}
                                className="px-3 py-1 text-xs text-white/50 hover:text-white"
                              >
                                Отмена
                              </button>
                              <button
                                type="submit"
                                disabled={!newTaskTitle.trim()}
                                className="px-4 py-1 text-xs bg-primary text-white shadow-neon font-bold uppercase rounded disabled:opacity-50"
                              >
                                Добавить
                              </button>
                            </div>
                          </div>
                        </motion.form>
                      )}
                    </AnimatePresence>

                    <div className="space-y-3">
                      {state.tasks.map((task) => {
                        const isEditing = editingTaskId === task.id;
                        return isEditing ? (
                          <div
                            key={task.id}
                            draggable
                            onDragStart={(e) => {
                              e.dataTransfer.setData("text/plain", task.id);
                              setDraggedTaskId(task.id);
                            }}
                            onDragOver={(e) => e.preventDefault()}
                            onDrop={(e) => handleTaskDrop(e, task.id)}
                            className="p-4 rounded-xl border border-primary/40 bg-[#0c050a] shadow-neon"
                          >
                            <div className="flex flex-col gap-3">
                              <input
                                type="text"
                                value={editingTaskTitle}
                                onChange={(e) =>
                                  setEditingTaskTitle(e.target.value)
                                }
                                className="bg-[#050005] border border-primary/30 rounded px-3 py-2 font-mono text-sm text-[#e0e0e0] focus:outline-none focus:border-primary/60 transition-colors"
                                autoFocus
                              />
                              <div className="flex items-center justify-between">
                                <div className="flex items-center gap-2">
                                  {TASK_COLORS.map((c) => (
                                    <button
                                      key={c}
                                      type="button"
                                      onClick={() => setEditingTaskColor(c)}
                                      className={cn(
                                        "w-5 h-5 rounded-full border-2 transition-all",
                                        editingTaskColor === c
                                          ? "border-white scale-110 shadow-neon"
                                          : "border-transparent opacity-60 hover:opacity-100",
                                      )}
                                      style={{ backgroundColor: c }}
                                    />
                                  ))}
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setEditingTaskColor(undefined)
                                    }
                                    className={cn(
                                      "w-5 h-5 rounded-full border-2 flex items-center justify-center transition-all",
                                      !editingTaskColor
                                        ? "border-white scale-110"
                                        : "border-white/20 opacity-60 hover:opacity-100",
                                    )}
                                  >
                                    <X size={10} />
                                  </button>
                                </div>
                                <label className="flex items-center gap-2 cursor-pointer">
                                  <input 
                                    type="checkbox" 
                                    checked={editingTaskIsDaily} 
                                    onChange={(e) => setEditingTaskIsDaily(e.target.checked)}
                                    className="w-3 h-3 accent-primary" 
                                  />
                                  <span className="text-[10px] uppercase font-mono text-white/50 tracking-widest">Ежедневно</span>
                                </label>
                                <div className="flex gap-2">
                                  <button
                                    onClick={() => setEditingTaskId(null)}
                                    className="px-2 py-1 text-xs text-white/50 hover:text-white"
                                  >
                                    Отмена
                                  </button>
                                  <button
                                    onClick={() =>
                                      handleSaveEditedTask(task.id)
                                    }
                                    className="px-3 py-1 text-xs bg-primary text-white font-bold rounded shadow-neon"
                                  >
                                    Сохранить
                                  </button>
                                </div>
                              </div>
                            </div>
                          </div>
                        ) : (
                          <div
                            key={task.id}
                            draggable
                            onDragStart={(e) => {
                              e.dataTransfer.setData("text/plain", task.id);
                              setDraggedTaskId(task.id);
                            }}
                            onDragOver={(e) => e.preventDefault()}
                            onDrop={(e) => handleTaskDrop(e, task.id)}
                            className={cn(
                              "group flex items-center justify-between p-4 rounded-lg shadow-2xl transition-all border",
                              task.completed
                                ? "bg-[#050005] border-white/5 opacity-40"
                                : "bg-[#0A050A] border-white/10 hover:border-primary/50 hover:shadow-neon",
                              draggedTaskId === task.id ? "opacity-20" : "",
                            )}
                            style={
                              !task.completed && task.color
                                ? {
                                    borderLeftColor: task.color,
                                    borderLeftWidth: "3px",
                                  }
                                : undefined
                            }
                          >
                            <div
                              className="flex items-center gap-4 cursor-pointer flex-1"
                              onClick={() =>
                                handleTaskToggle(task.id)
                              }
                            >
                              <div
                                className={cn(
                                  "w-6 h-6 rounded flex items-center justify-center transition-colors border shrink-0",
                                  task.completed
                                    ? "bg-primary/20 text-primary border-primary/30"
                                    : "bg-[#050005] border-white/20 text-transparent group-hover:bg-white/5",
                                )}
                              >
                                <Check size={14} />
                              </div>
                              <span
                                className={cn(
                                  "text-sm font-medium",
                                  task.completed && "line-through opacity-50",
                                )}
                              >
                                {task.title}
                              </span>
                            </div>
                            <div className="flex items-center gap-2">
                              <button
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setEditingTaskId(task.id);
                                  setEditingTaskTitle(task.title);
                                  setEditingTaskColor(task.color);
                                  setEditingTaskIsDaily(task.isDaily ?? false);
                                }}
                                className="opacity-0 group-hover:opacity-100 text-white/30 hover:text-white transition-all p-1"
                                title="Редактировать"
                              >
                                <Edit2 size={14} />
                              </button>
                              <button
                                onClick={(e) => handleTaskDelete(e, task.id)}
                                className="opacity-0 group-hover:opacity-100 text-white/30 hover:text-primary transition-all p-1"
                                title="Удалить"
                              >
                                <X size={14} />
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  {/* Habit Tracker */}
                  <div className="space-y-6">
                    <div className="flex items-center justify-between text-[#e0e0e0] mb-4 border-b border-[#F81682]/20 pb-2">
                      <div className="flex items-center gap-2">
                        <Flame size={18} className="text-primary" />
                        <h3 className="font-mono text-xs font-bold tracking-widest uppercase text-white/80">
                          Трекер Режима
                        </h3>
                      </div>
                      <button
                        onClick={() => setIsAddingHabit(true)}
                        className="text-white/40 hover:text-primary transition-colors hover:shadow-neon rounded-full p-1"
                      >
                        <Plus size={16} />
                      </button>
                    </div>

                    <AnimatePresence>
                      {isAddingHabit && (
                        <motion.form
                          initial={{ opacity: 0, height: 0 }}
                          animate={{ opacity: 1, height: "auto" }}
                          exit={{ opacity: 0, height: 0 }}
                          onSubmit={handleAddHabit}
                          className="p-5 rounded-2xl border border-primary/20 bg-[#0c050a] shadow-neon overflow-hidden relative mb-4"
                        >
                          <div className="flex flex-col gap-4">
                            <input
                              type="text"
                              value={newHabitTitle}
                              onChange={(e) => setNewHabitTitle(e.target.value)}
                              placeholder="Название трекера..."
                              className="bg-[#0a0a0a] border border-white/10 rounded px-4 py-2 font-mono text-sm text-[#e0e0e0] placeholder:text-white/30 focus:outline-none focus:border-primary/50 transition-colors"
                              autoFocus
                            />
                            <div className="flex gap-2">
                              <button
                                type="button"
                                onClick={() => setNewHabitType("good")}
                                className={cn(
                                  "flex-1 py-2 rounded text-xs font-bold uppercase tracking-widest border transition-colors",
                                  newHabitType === "good"
                                    ? "bg-blue-600/20 text-blue-400 border-blue-500/50"
                                    : "bg-[#1a1a1a] text-white/50 border-white/5 hover:bg-white/5",
                                )}
                              >
                                Сформировать привычку
                              </button>
                              <button
                                type="button"
                                onClick={() => setNewHabitType("bad")}
                                className={cn(
                                  "flex-1 py-2 rounded text-xs font-bold uppercase tracking-widest border transition-colors",
                                  newHabitType === "bad"
                                    ? "bg-primary/20 text-primary border-primary/50"
                                    : "bg-[#1a1a1a] text-white/50 border-white/5 hover:bg-white/5",
                                )}
                              >
                                Отказ от привычки
                              </button>
                            </div>
                            <div className="flex gap-2 justify-end mt-2">
                              <button
                                type="button"
                                onClick={() => setIsAddingHabit(false)}
                                className="px-4 py-2 text-xs font-mono text-white/50 hover:text-white"
                              >
                                Отмена
                              </button>
                              <button
                                type="submit"
                                disabled={!newHabitTitle.trim()}
                                className="px-6 py-2 bg-white text-black text-xs font-bold uppercase tracking-tighter rounded disabled:opacity-50 disabled:bg-white/10 disabled:text-white"
                              >
                                Добавить
                              </button>
                            </div>
                          </div>
                        </motion.form>
                      )}
                    </AnimatePresence>

                    <div className="space-y-4">
                      {state.habits.map((habit) => {
                        const today = new Date().toISOString().split("T")[0];
                        const isCheckedToday = habit.lastCheckedDate === today;

                        return (
                          <div
                            key={habit.id}
                            className="p-5 rounded-2xl border border-primary/20 bg-[#0C050B] relative overflow-hidden shadow-2xl hover:shadow-neon transition-all"
                          >
                            {habit.type === "bad" && (
                              <div className="absolute w-32 h-32 bg-primary/20 blur-[50px] -top-10 -right-10 pointer-events-none"></div>
                            )}
                            {habit.type === "good" && (
                              <div className="absolute w-32 h-32 bg-blue-600/20 blur-[50px] -top-10 -right-10 pointer-events-none"></div>
                            )}

                            <div className="flex justify-between items-start mb-4 relative z-10">
                              <div className="flex items-center gap-3">
                                {habit.type === "bad" ? (
                                  <ShieldAlert
                                    size={18}
                                    className="text-primary"
                                  />
                                ) : (
                                  <Plus size={18} className="text-blue-500" />
                                )}
                                <div>
                                  <div className="flex items-center gap-2">
                                    <h4 className="font-medium text-sm text-[#e0e0e0]">
                                      {habit.title}
                                    </h4>
                                    <button
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        if (user)
                                          deleteDocumentFromFirebase(
                                            user.uid,
                                            "habits",
                                            habit.id,
                                          );
                                        setState((prev) => ({
                                          ...prev,
                                          habits: prev.habits.filter(
                                            (h) => h.id !== habit.id,
                                          ),
                                        }));
                                      }}
                                      className="opacity-20 hover:opacity-100 hover:text-red-500 transition-opacity"
                                      title="Удалить трекер"
                                    >
                                      <X size={12} />
                                    </button>
                                  </div>
                                  <p className="text-[10px] font-mono uppercase tracking-widest opacity-50 mt-1">
                                    {habit.type === "bad"
                                      ? "Отказ от привычки"
                                      : "Сформировать привычку"}
                                  </p>
                                </div>
                              </div>
                              <div className="text-right">
                                <div className="text-3xl font-light text-[#e0e0e0]">
                                  {habit.streakCount}
                                </div>
                                <div className="text-[10px] font-mono opacity-40 uppercase tracking-widest mt-1">
                                  Дней
                                </div>
                              </div>
                            </div>

                            <div className="relative z-10 mt-4 pt-4 border-t border-white/10">
                              {!isCheckedToday ? (
                                <div className="flex gap-2">
                                  {habit.type === "bad" ? (
                                    <>
                                      <button
                                        onClick={() =>
                                          handleHabitCheck(habit.id, true)
                                        }
                                        className="flex-1 py-3 border-white/10 border bg-[#1a1a1a] hover:bg-primary hover:text-black font-bold text-xs uppercase tracking-tighter text-[#e0e0e0] transition-colors rounded items-center justify-center flex"
                                      >
                                        <Check size={14} className="mr-2" />{" "}
                                        Сдержался
                                      </button>
                                      <button
                                        onClick={() =>
                                          handleHabitCheck(habit.id, false)
                                        }
                                        className="flex-1 py-3 border-white/10 border bg-[#1a1a1a] hover:bg-red-900/50 hover:text-red-400 font-bold text-xs uppercase tracking-tighter text-white/50 transition-colors rounded items-center justify-center flex"
                                      >
                                        <X size={14} className="mr-2" />{" "}
                                        Сорвался
                                      </button>
                                    </>
                                  ) : (
                                    <>
                                      <button
                                        onClick={() =>
                                          handleHabitCheck(habit.id, true)
                                        }
                                        className="flex-1 py-3 border-white/10 border bg-[#1a1a1a] hover:bg-blue-600 hover:text-white font-bold text-xs uppercase tracking-tighter text-[#e0e0e0] transition-colors rounded items-center justify-center flex"
                                      >
                                        <Check size={14} className="mr-2" />{" "}
                                        Выполнил
                                      </button>
                                      <button
                                        onClick={() =>
                                          handleHabitCheck(habit.id, false)
                                        }
                                        className="flex-1 py-3 border-white/10 border bg-[#1a1a1a] hover:bg-white/10 hover:text-white font-bold text-xs uppercase tracking-tighter text-white/50 transition-colors rounded items-center justify-center flex"
                                      >
                                        <X size={14} className="mr-2" /> Пропуск
                                      </button>
                                    </>
                                  )}
                                </div>
                              ) : (
                                <div className="text-center text-[10px] font-mono tracking-widest uppercase opacity-40 flex items-center justify-center gap-2 py-2">
                                  <Check size={14} className="text-primary" />
                                  Отметка проставлена
                                </div>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>
              </motion.div>
            )}

            {activeTab === "focus" && (
              <motion.div
                key="focus"
                initial={{ opacity: 0, scale: 0.98, filter: "blur(5px)" }}
                animate={{ opacity: 1, scale: 1, filter: "blur(0px)" }}
                exit={{ opacity: 0, scale: 0.98, filter: "blur(5px)" }}
                transition={{ duration: 0.3 }}
                className="max-w-4xl mx-auto min-h-[60vh] flex items-center justify-center py-8"
              >
                <FocusArea onComplete={() => {
                  const t = state.tasks.find((x) => x.id === "t1");
                  if (t && !t.completed) handleTaskToggle("t1");
                }} />
              </motion.div>
            )}

            {activeTab === "mentor" && (
              <motion.div
                key="mentor"
                initial={{ opacity: 0, scale: 0.98, filter: "blur(5px)" }}
                animate={{ opacity: 1, scale: 1, filter: "blur(0px)" }}
                exit={{ opacity: 0, scale: 0.98, filter: "blur(5px)" }}
                transition={{ duration: 0.3 }}
                className="max-w-4xl mx-auto h-[50vh] flex flex-col items-center justify-center text-white/50"
              >
                <Terminal className="w-16 h-16 text-primary mb-4 animate-pulse opacity-50" />
                <h2 className="text-xl font-mono uppercase tracking-widest text-[#e0e0e0]">Раздел "Наставник"</h2>
                <div className="text-sm font-mono tracking-widest text-primary mt-2">В РАЗРАБОТКЕ</div>
              </motion.div>
            )}

            {activeTab === "journals" && (
              <motion.div
                key="journals"
                initial={{ opacity: 0, scale: 0.98, filter: "blur(5px)" }}
                animate={{ opacity: 1, scale: 1, filter: "blur(0px)" }}
                exit={{ opacity: 0, scale: 0.98, filter: "blur(5px)" }}
                transition={{ duration: 0.3 }}
                className="w-full"
              >
                <Journals state={state} setState={setState} />
              </motion.div>
            )}

            {activeTab === "crm" && (
              <motion.div
                key="crm"
                initial={{ opacity: 0, scale: 0.98, filter: "blur(5px)" }}
                animate={{ opacity: 1, scale: 1, filter: "blur(0px)" }}
                exit={{ opacity: 0, scale: 0.98, filter: "blur(5px)" }}
                transition={{ duration: 0.3 }}
                className="h-full w-full"
              >
                <KanbanBoard state={state} setState={setState} />
              </motion.div>
            )}

            {activeTab === "finance" && (
              <motion.div
                key="finance"
                initial={{ opacity: 0, scale: 0.98, filter: "blur(5px)" }}
                animate={{ opacity: 1, scale: 1, filter: "blur(0px)" }}
                exit={{ opacity: 0, scale: 0.98, filter: "blur(5px)" }}
                transition={{ duration: 0.3 }}
                className="w-full"
              >
                <FinanceManager state={state} setState={setState} />
              </motion.div>
            )}

            {activeTab === "mindmaps" && (
              <motion.div
                key="mindmaps"
                initial={{ opacity: 0, scale: 0.98, filter: "blur(5px)" }}
                animate={{ opacity: 1, scale: 1, filter: "blur(0px)" }}
                exit={{ opacity: 0, scale: 0.98, filter: "blur(5px)" }}
                transition={{ duration: 0.3 }}
                className="max-w-5xl mx-auto"
              >
                <Mindmap state={state} setState={setState} />
              </motion.div>
            )}

            {activeTab === "stats" && (
              <motion.div
                key="stats"
                initial={{ opacity: 0, scale: 0.98, filter: "blur(5px)" }}
                animate={{ opacity: 1, scale: 1, filter: "blur(0px)" }}
                exit={{ opacity: 0, scale: 0.98, filter: "blur(5px)" }}
                transition={{ duration: 0.3 }}
                className="w-full"
              >
                <Analytics state={state} setState={setState} />
              </motion.div>
            )}

            {activeTab === "settings" && (
              <motion.div
                key="settings"
                initial={{ opacity: 0, scale: 0.98, filter: "blur(5px)" }}
                animate={{ opacity: 1, scale: 1, filter: "blur(0px)" }}
                exit={{ opacity: 0, scale: 0.98, filter: "blur(5px)" }}
                transition={{ duration: 0.3 }}
                className="max-w-4xl mx-auto border border-white/5 rounded-2xl bg-[#121212] p-8 shadow-2xl relative overflow-hidden"
              >
                <div className="absolute top-0 right-0 p-12 opacity-5 pointer-events-none text-primary">
                  <Settings size={200} />
                </div>
                <h2 className="text-2xl font-light tracking-tight mb-2">
                  Настройки Системы
                </h2>
                <p className="text-sm opacity-50 mb-8 max-w-xl text-[#e0e0e0]">
                  Выбери модули, которые необходимы тебе в повседневной
                  практике. Отключи всё лишнее.
                </p>

                <div className="space-y-8 relative z-10">
                  <div>
                    <h3 className="text-[10px] font-mono tracking-widest uppercase text-white/50 mb-4 border-b border-white/5 pb-2">
                      Модули бокового меню (Порядок можно менять мышкой)
                    </h3>
                    <div className="space-y-2">
                      {sortedTabs.map((tab) => {
                        const isEnabled = enabledTabsList.includes(tab.id);
                        const isMandatory = tab.id === "dashboard";
                        return (
                          <div
                            key={tab.id}
                            draggable
                            onDragStart={(e) => {
                              e.dataTransfer.setData("text/plain", tab.id);
                              e.currentTarget.style.opacity = "0.5";
                            }}
                            onDragEnd={(e) => {
                              e.currentTarget.style.opacity = "1";
                            }}
                            onDragOver={(e) => e.preventDefault()}
                            onDrop={(e) => handleDropTab(e, tab.id)}
                            className="flex items-center justify-between p-4 bg-[#1a1a1a] rounded border border-white/5 cursor-grab active:cursor-grabbing hover:border-white/10 transition-colors"
                          >
                            <div className="flex items-center gap-3">
                              <div className="text-white/20 mr-2 opacity-50">
                                <GripVertical size={16} />
                              </div>
                              <tab.icon
                                size={18}
                                className={
                                  isEnabled ? "text-primary" : "text-white/30"
                                }
                              />
                              <span
                                className={cn(
                                  "font-medium text-sm",
                                  isEnabled
                                    ? "text-[#e0e0e0]"
                                    : "text-white/40",
                                )}
                              >
                                {tab.label}
                              </span>
                            </div>
                            <button
                              onClick={() => handleToggleTab(tab.id)}
                              disabled={isMandatory}
                              className={cn(
                                "w-12 h-6 rounded-full relative transition-colors",
                                isEnabled ? "bg-primary" : "bg-white/10",
                                isMandatory && "opacity-50 cursor-not-allowed",
                              )}
                            >
                              <div
                                className={cn(
                                  "absolute top-1/2 -translate-y-1/2 w-4 h-4 rounded-full bg-black transition-all",
                                  isEnabled
                                    ? "left-[calc(100%-1.25rem)] bg-[#1a1a1a]"
                                    : "left-1 bg-white/40",
                                )}
                              />
                            </button>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  <div>
                    <h3 className="text-[10px] font-mono tracking-widest uppercase text-white/50 mb-4 border-b border-white/5 pb-2">
                      Оформление и дизайн
                    </h3>
                    <div className="space-y-6">
                      <div>
                        <label className="block text-xs text-white/50 mb-3">
                          Цветовая схема
                        </label>
                        <div className="grid grid-cols-2 md:grid-cols-6 gap-3">
                          {[
                            {
                              id: "orange",
                              name: "Оранжевый",
                              color: "#f97316",
                            },
                            {
                              id: "cyberpunk",
                              name: "Киберпанк",
                              color: "#eab308",
                            },
                            { id: "matrix", name: "Матрица", color: "#22c55e" },
                            {
                              id: "synthwave",
                              name: "Синтвейв",
                              color: "#ec4899",
                            },
                            { id: "ocean", name: "Океан", color: "#0ea5e9" },
                            { id: "blood", name: "Кровь", color: "#ef4444" },
                          ].map((theme) => (
                            <button
                              key={theme.id}
                              onClick={() =>
                                setState((prev) => ({
                                  ...prev,
                                  settings: {
                                    ...prev.settings,
                                    themeColor: theme.id,
                                  },
                                }))
                              }
                              className={cn(
                                "flex flex-col items-center justify-center p-3 rounded border transition-colors",
                                state.settings?.themeColor === theme.id
                                  ? "bg-white/10 border-white/30"
                                  : "bg-[#1a1a1a] border-white/5 hover:border-white/20",
                              )}
                            >
                              <div
                                className="w-6 h-6 rounded-full mb-2"
                                style={{ backgroundColor: theme.color }}
                              ></div>
                              <span className="text-[10px] uppercase font-mono tracking-tighter w-full text-center truncate">
                                {theme.name}
                              </span>
                            </button>
                          ))}
                        </div>
                      </div>

                      <div>
                        <label className="block text-xs text-white/50 mb-3">
                          Шрифт интерфейса
                        </label>
                        <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-7 gap-3">
                          {[
                            {
                              id: "inter",
                              name: "Inter",
                              className: "font-sans",
                            },
                            {
                              id: "mono",
                              name: "JetBrains",
                              className: "font-mono",
                            },
                            {
                              id: "serif",
                              name: "Playfair",
                              className: "font-serif",
                            },
                            {
                              id: "space",
                              name: "Space Grotesk",
                              className: "font-sans",
                            },
                            {
                              id: "outfit",
                              name: "Outfit",
                              className: "font-sans",
                            },
                            {
                              id: "syne",
                              name: "Syne",
                              className: "font-sans",
                            },
                            {
                              id: "cinzel",
                              name: "Cinzel",
                              className: "font-serif",
                            },
                          ].map((font) => (
                            <button
                              key={font.id}
                              onClick={() =>
                                setState((prev) => ({
                                  ...prev,
                                  settings: {
                                    ...prev.settings,
                                    themeFont: font.id,
                                  },
                                }))
                              }
                              className={cn(
                                "p-3 rounded border transition-colors text-center text-sm",
                                font.className,
                                state.settings?.themeFont === font.id
                                  ? "bg-white/10 border-white/30 text-white"
                                  : "bg-[#1a1a1a] border-white/5 text-white/50 hover:border-white/20",
                              )}
                              style={
                                font.id === "serif"
                                  ? { fontFamily: '"Playfair Display", serif' }
                                  : font.id === "space"
                                    ? {
                                        fontFamily:
                                          '"Space Grotesk", sans-serif',
                                      }
                                    : font.id === "outfit"
                                      ? { fontFamily: '"Outfit", sans-serif' }
                                      : font.id === "syne"
                                        ? { fontFamily: '"Syne", sans-serif' }
                                        : font.id === "cinzel"
                                          ? { fontFamily: '"Cinzel", serif' }
                                          : undefined
                              }
                            >
                              {font.name}
                            </button>
                          ))}
                        </div>
                      </div>
                    </div>
                  </div>

                  <div>
                    <h3 className="text-[10px] font-mono tracking-widest uppercase text-white/50 mb-4 border-b border-white/5 pb-2">
                      Опасная зона
                    </h3>
                    <div className="flex flex-col gap-4 p-4 bg-red-500/5 border border-red-500/20 rounded text-sm text-white/70">
                      <div>
                        <p className="font-medium text-red-400">Сброс всех настроек и данных</p>
                        <p className="text-xs text-white/40 mt-1">
                          Это действие удалит весь ваш прогресс, задачи, финансы и дневники. Введите слово <strong>delete</strong> для подтверждения.
                        </p>
                      </div>
                      <div className="flex gap-3 items-center">
                        <input
                          type="text"
                          value={resetConfirm}
                          onChange={(e) => setResetConfirm(e.target.value)}
                          placeholder="delete"
                          className="bg-[#1a1a1a] border border-red-500/20 rounded px-3 py-2 text-white font-mono text-sm outline-none w-full max-w-[12rem] focus:border-red-500"
                        />
                        <button
                          onClick={() => {
                            if (resetConfirm.toLowerCase() === "delete") {
                              setState(INITIAL_STATE);
                              setResetConfirm("");
                              // Optionally reset other states or reload
                              window.location.reload();
                            }
                          }}
                          disabled={resetConfirm.toLowerCase() !== "delete"}
                          className="bg-red-500/20 text-red-400 px-4 py-2 rounded hover:bg-red-500/30 transition-colors disabled:opacity-50 disabled:cursor-not-allowed uppercase tracking-widest text-[10px] font-bold"
                        >
                          Сбросить всё
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </main>
    </div>
  );
}

export default App;
