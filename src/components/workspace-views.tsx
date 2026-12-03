"use client";

import { useEffect, useMemo, useState, type FormEvent } from "react";
import {
  ArrowDownToLine,
  ArrowRight,
  ArrowUpRight,
  Bell,
  BookOpen,
  CalendarDays,
  Check,
  CheckCircle2,
  ChevronDown,
  Circle,
  Clock3,
  Cloud,
  Coffee,
  File,
  FileImage,
  FileText,
  Flame,
  Focus,
  Folder,
  Headphones,
  Leaf,
  ListFilter,
  ListTodo,
  Moon,
  MoreHorizontal,
  Pause,
  Pencil,
  Play,
  Plus,
  RotateCcw,
  Search,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Sun,
  Target,
  Trash2,
  UploadCloud,
  Wind,
  Zap,
} from "lucide-react";
import { addDays, dateKey, fileSize, relativeDate, shortDate, timeLabel } from "@/lib/date";
import type { Goal, Note, Priority, Task, TaskStatus, WorkspaceData } from "@/lib/types";
import type { CaptureKind } from "@/components/dashboard";
import { EmptyState, MiniBars, PriorityBadge, ProgressRing, Toggle } from "@/components/ui";

export interface ViewProps {
  data: WorkspaceData;
  onCapture: (kind: CaptureKind, initial?: Record<string, unknown>) => void;
  onMutate: (action: string, payload?: Record<string, unknown>) => Promise<boolean>;
  onDownload: (file: WorkspaceData["files"][number]) => void;
  onStartFocus: () => void;
  onNavigate: (view: "tasks" | "schedule" | "projects" | "notes" | "routines" | "focus" | "goals" | "home") => void;
}

const statusLabels: Record<TaskStatus, string> = { todo: "To do", progress: "In progress", done: "Done" };

function TaskRow({ task, data, onMutate }: { task: Task; data: WorkspaceData; onMutate: ViewProps["onMutate"] }) {
  const project = data.projects.find((item) => item.id === task.projectId);
  const done = task.status === "done";
  return (
    <div className={`full-task-row ${done ? "is-done" : ""}`}>
      <button className={`task-check ${done ? "is-checked" : ""}`} onClick={() => void onMutate("task.update", { id: task.id, status: done ? "todo" : "done" })} aria-label={done ? "Mark incomplete" : "Complete task"}>
        {done && <Check size={13} strokeWidth={3} />}
      </button>
      <div className="full-task-title"><strong>{task.title}</strong><span>{project?.name ?? "Personal"}{task.duration ? ` · ${task.duration} min` : ""}</span></div>
      <PriorityBadge priority={task.priority} />
      <span className="task-date"><CalendarDays size={13} />{relativeDate(task.dueDate)}</span>
      <label className={`status-select status-${task.status}`}>
        <span className="status-select-dot" />
        <select value={task.status} onChange={(event) => void onMutate("task.update", { id: task.id, status: event.target.value })} aria-label={`Status for ${task.title}`}>
          <option value="todo">To do</option><option value="progress">In progress</option><option value="done">Done</option>
        </select>
        <ChevronDown size={12} />
      </label>
      <button className="icon-button subtle danger-hover" onClick={() => void onMutate("task.delete", { id: task.id })} aria-label="Delete task"><Trash2 size={14} /></button>
    </div>
  );
}

export function TasksView({ data, onCapture, onMutate }: ViewProps) {
  const [filter, setFilter] = useState<"all" | "today" | "upcoming" | "done">("all");
  const [query, setQuery] = useState("");
  const today = dateKey();
  const filtered = useMemo(() => data.tasks.filter((task) => {
    const matchesQuery = task.title.toLowerCase().includes(query.toLowerCase());
    const matchesFilter = filter === "all" || (filter === "today" && task.dueDate === today) || (filter === "upcoming" && task.status !== "done" && (task.dueDate ?? today) >= today) || (filter === "done" && task.status === "done");
    return matchesQuery && matchesFilter;
  }).sort((a, b) => {
    if (a.status === "done" && b.status !== "done") return 1;
    if (a.status !== "done" && b.status === "done") return -1;
    return (a.dueDate ?? "").localeCompare(b.dueDate ?? "");
  }), [data.tasks, filter, query, today]);
  const doneCount = data.tasks.filter((task) => task.status === "done").length;
  const openCount = data.tasks.length - doneCount;
  const highCount = data.tasks.filter((task) => task.priority === "high" && task.status !== "done").length;

  return (
    <div className="view-page page-enter">
      <header className="page-intro">
        <div><div className="eyebrow"><ListTodo size={13} />MAKE ROOM FOR WHAT MATTERS</div><h1>Your tasks<span className="title-dot">.</span></h1><p>A clear view of what&apos;s now, what&apos;s next, and what&apos;s done.</p></div>
        <button className="button button-primary" onClick={() => onCapture("task")}><Plus size={17} />New task</button>
      </header>
      <div className="stat-grid">
        <div className="card stat-card"><span className="stat-icon lime"><ListTodo size={18} /></span><div><strong>{openCount}</strong><span>Open tasks</span></div><small>Across all projects</small></div>
        <div className="card stat-card"><span className="stat-icon purple"><CheckCircle2 size={18} /></span><div><strong>{doneCount}</strong><span>Completed</span></div><small>Every one counts</small></div>
        <div className="card stat-card"><span className="stat-icon orange"><Zap size={18} /></span><div><strong>{highCount}</strong><span>High priority</span></div><small>Worth your best energy</small></div>
        <div className="card stat-card"><span className="stat-icon teal"><Target size={18} /></span><div><strong>{data.tasks.length ? Math.round((doneCount / data.tasks.length) * 100) : 0}%</strong><span>Completion</span></div><small>Your overall progress</small></div>
      </div>
      <section className="card table-card">
        <div className="table-toolbar">
          <div className="segmented-tabs">
            {(["all", "today", "upcoming", "done"] as const).map((item) => <button key={item} className={filter === item ? "is-active" : ""} onClick={() => setFilter(item)}>{item === "all" ? "All tasks" : item === "today" ? "Today" : item === "upcoming" ? "Upcoming" : "Completed"}</button>)}
          </div>
          <label className="search-field"><Search size={15} /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search tasks…" /></label>
        </div>
        <div className="task-table-head"><span>TASK</span><span>PRIORITY</span><span>DUE</span><span>STATUS</span><span /></div>
        <div className="full-task-list">
          {filtered.length ? filtered.map((task) => <TaskRow key={task.id} task={task} data={data} onMutate={onMutate} />) : <EmptyState icon={<CheckCircle2 size={26} />} title="Nothing here right now" description="Try a different filter, or capture something new." action={<button className="button button-secondary" onClick={() => onCapture("task")}><Plus size={15} />Add a task</button>} />}
        </div>
      </section>
    </div>
  );
}

export function ScheduleView({ data, onCapture, onMutate }: ViewProps) {
  const [selectedDate, setSelectedDate] = useState(dateKey());
  const [weekOffset, setWeekOffset] = useState(0);
  const base = addDays(new Date(), weekOffset * 7);
  const start = new Date(base);
  start.setDate(base.getDate() - base.getDay());
  const week = Array.from({ length: 7 }, (_, index) => addDays(start, index));
  const dayEvents = data.events.filter((event) => event.date === selectedDate).sort((a, b) => a.startTime.localeCompare(b.startTime));
  const dayTasks = data.tasks.filter((task) => task.dueDate === selectedDate).sort((a, b) => (a.dueTime ?? "23:59").localeCompare(b.dueTime ?? "23:59"));
  const selected = new Date(`${selectedDate}T12:00:00`);
  const focusMinutes = dayEvents.filter((event) => event.type === "focus").reduce((sum, event) => {
    const [sh, sm] = event.startTime.split(":").map(Number);
    const [eh, em] = event.endTime.split(":").map(Number);
    return sum + Math.max(0, eh * 60 + em - sh * 60 - sm);
  }, 0);

  return (
    <div className="view-page page-enter">
      <header className="page-intro"><div><div className="eyebrow"><CalendarDays size={13} />MAKE TIME FOR WHAT MATTERS</div><h1>Your schedule<span className="title-dot">.</span></h1><p>A calmer view of your commitments, focus blocks, and open space.</p></div><button className="button button-primary" onClick={() => onCapture("event", { date: selectedDate })}><Plus size={17} />Add event</button></header>
      <section className="card calendar-card">
        <div className="calendar-toolbar"><div><button className="icon-button small" onClick={() => setWeekOffset((current) => current - 1)} aria-label="Previous week"><ChevronDown size={15} style={{ transform: "rotate(90deg)" }} /></button><button className="calendar-today" onClick={() => { setWeekOffset(0); setSelectedDate(dateKey()); }}>Today</button><button className="icon-button small" onClick={() => setWeekOffset((current) => current + 1)} aria-label="Next week"><ChevronDown size={15} style={{ transform: "rotate(-90deg)" }} /></button></div><h3>{start.toLocaleDateString("en-US", { month: "long", year: "numeric" })}</h3><span>{dayEvents.length} events · {Math.round(focusMinutes / 60 * 10) / 10}h planned</span></div>
        <div className="week-strip">{week.map((date) => {
          const key = dateKey(date); const isSelected = key === selectedDate; const isToday = key === dateKey(); const count = data.events.filter((event) => event.date === key).length;
          return <button key={key} className={`${isSelected ? "is-selected" : ""} ${isToday ? "is-today" : ""}`} onClick={() => setSelectedDate(key)}><span>{date.toLocaleDateString("en-US", { weekday: "short" })}</span><strong>{date.getDate()}</strong><i>{count ? `${count} event${count > 1 ? "s" : ""}` : "Open"}</i></button>;
        })}</div>
      </section>
      <div className="schedule-layout">
        <section className="card day-agenda"><div className="card-heading"><div><span className="section-kicker">YOUR AGENDA</span><h3>{selected.toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric" })}</h3></div><span className="trend-pill"><Clock3 size={12} />{focusMinutes ? `${focusMinutes}m focus` : "Room to breathe"}</span></div><div className="agenda-list">{dayEvents.length ? dayEvents.map((event) => <div className="agenda-item" key={event.id}><div className="agenda-time"><strong>{timeLabel(event.startTime)}</strong><span>{timeLabel(event.endTime)}</span></div><span className="agenda-line" style={{ background: event.color }} /><div className="agenda-event"><span className="agenda-type" style={{ color: event.color }}>{event.type}</span><h4>{event.title}</h4><p>{event.location ?? "No location added"}</p></div><button className="icon-button small danger-hover" onClick={() => void onMutate("event.delete", { id: event.id })} aria-label="Delete event"><Trash2 size={13} /></button></div>) : <EmptyState icon={<CalendarDays size={25} />} title="A wide-open day" description="Nothing scheduled yet. Protect some focus time or leave space to recharge." action={<button className="button button-secondary" onClick={() => onCapture("event", { date: selectedDate })}><Plus size={14} />Add an event</button>} />}</div></section>
        <section className="card day-tasks-card"><div className="card-heading"><div><span className="section-kicker">DUE THIS DAY</span><h3>Tasks <span className="count-pill">{dayTasks.length}</span></h3></div><ListTodo size={18} className="lime-text" /></div><div className="day-task-list">{dayTasks.length ? dayTasks.map((task) => <div className={`day-task ${task.status === "done" ? "is-done" : ""}`} key={task.id}><button className={`task-check ${task.status === "done" ? "is-checked" : ""}`} onClick={() => void onMutate("task.update", { id: task.id, status: task.status === "done" ? "todo" : "done" })}>{task.status === "done" && <Check size={12} strokeWidth={3} />}</button><div><strong>{task.title}</strong><span>{task.dueTime ? timeLabel(task.dueTime) : "Anytime"} · {task.duration} min</span></div></div>) : <div className="agenda-empty"><CheckCircle2 size={23} /><span>No tasks due. Enjoy the space.</span></div>}</div><button className="add-task-line" onClick={() => onCapture("task", { dueDate: selectedDate })}><Plus size={15} />Add a task for this day</button></section>
      </div>
    </div>
  );
}

export function ProjectsView({ data, onCapture, onNavigate }: ViewProps) {
  return (
    <div className="view-page page-enter">
      <header className="page-intro"><div><div className="eyebrow"><Folder size={13} />BIG PICTURE, SMALL STEPS</div><h1>Projects<span className="title-dot">.</span></h1><p>Give every ambition a home and watch it take shape.</p></div><button className="button button-primary" onClick={() => onCapture("project")}><Plus size={17} />New project</button></header>
      <div className="project-grid">
        {data.projects.map((project) => {
          const projectTasks = data.tasks.filter((task) => task.projectId === project.id);
          const done = projectTasks.filter((task) => task.status === "done").length;
          const progress = projectTasks.length ? Math.round((done / projectTasks.length) * 100) : 0;
          return (
            <article className="card project-card" key={project.id} style={{ "--project-color": project.color } as React.CSSProperties}>
              <div className="project-top"><span className="project-icon"><Folder size={19} /></span><span className="status-chip">{project.status}</span></div>
              <h3>{project.name}</h3><p>{project.description}</p>
              <div className="project-progress-label"><span>{done} of {projectTasks.length} tasks</span><strong>{progress}%</strong></div>
              <div className="linear-progress"><span style={{ width: `${progress}%`, background: project.color }} /></div>
              <div className="project-footer"><span><CalendarDays size={13} />{project.dueDate ? shortDate(project.dueDate) : "No due date"}</span><button className="text-button" onClick={() => onNavigate("tasks")}>Open project<ArrowUpRight size={14} /></button></div>
            </article>
          );
        })}
        <button className="new-project-card" onClick={() => onCapture("project")}><span><Plus size={24} /></span><strong>Start something new</strong><p>A project, a plan, or a possibility.</p></button>
      </div>
      <section className="card project-insight"><span className="insight-orb"><Sparkles size={22} /></span><div><span className="section-kicker">MOMENTUM INSIGHT</span><h3>{data.projects.length ? `${data.projects[0].name} is closest to the finish line.` : "Your next big idea starts here."}</h3><p>{data.projects.length ? "Protect a 50-minute block this week to move your most important project forward." : "Create a project and break it into a few small, doable tasks."}</p></div><button className="button button-secondary" onClick={() => onNavigate("tasks")}>Review tasks<ArrowRight size={15} /></button></section>
    </div>
  );
}

const noteColors: Record<string, string> = { lime: "note-lime", purple: "note-purple", neutral: "note-neutral", orange: "note-orange" };

export function NotesView({ data, onCapture, onMutate, onDownload }: ViewProps) {
  const [query, setQuery] = useState("");
  const [pinnedOnly, setPinnedOnly] = useState(false);
  const notes = data.notes.filter((note) => (!pinnedOnly || note.pinned) && `${note.title} ${note.content}`.toLowerCase().includes(query.toLowerCase()));
  return (
    <div className="view-page page-enter">
      <header className="page-intro"><div><div className="eyebrow"><BookOpen size={13} />A PLACE FOR YOUR THOUGHTS</div><h1>Notes & files<span className="title-dot">.</span></h1><p>Capture the spark. Keep the details. Find it when you need it.</p></div><button className="button button-primary" onClick={() => onCapture("note")}><Plus size={17} />New note</button></header>
      <div className="notes-toolbar"><div className="segmented-tabs"><button className={!pinnedOnly ? "is-active" : ""} onClick={() => setPinnedOnly(false)}>All notes <span>{data.notes.length}</span></button><button className={pinnedOnly ? "is-active" : ""} onClick={() => setPinnedOnly(true)}>Pinned <span>{data.notes.filter((note) => note.pinned).length}</span></button></div><label className="search-field"><Search size={15} /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search your notes…" /></label></div>
      <div className="notes-grid">
        {notes.map((note) => (
          <article className={`note-card ${noteColors[note.color] ?? "note-neutral"}`} key={note.id}>
            <div className="note-top"><span>{note.pinned ? "PINNED NOTE" : "NOTE"}</span><button className={`icon-button small ${note.pinned ? "is-pinned" : ""}`} onClick={() => void onMutate("note.update", { id: note.id, pinned: !note.pinned })} aria-label={note.pinned ? "Unpin note" : "Pin note"}><Sparkles size={14} /></button></div>
            <h3>{note.title}</h3><p>{note.content}</p>
            <div className="note-footer"><span>{new Date(note.updatedAt).toLocaleDateString("en-US", { month: "short", day: "numeric" })}</span><div><button className="icon-button small" onClick={() => onCapture("note", { ...note })} aria-label="Edit note"><Pencil size={13} /></button><button className="icon-button small danger-hover" onClick={() => void onMutate("note.delete", { id: note.id })} aria-label="Delete note"><Trash2 size={13} /></button></div></div>
          </article>
        ))}
        <button className="new-note-card" onClick={() => onCapture("note")}><Plus size={24} /><strong>Capture a thought</strong><span>No thought is too small.</span></button>
      </div>
      <section className="card file-vault">
        <div className="card-heading"><div><span className="section-kicker">YOUR OFFLINE LIBRARY</span><h3>File vault <span className="count-pill">{data.files.length}</span></h3><p>Uploaded files are cached on this device for offline viewing.</p></div><button className="button button-secondary" onClick={() => onCapture("file")}><UploadCloud size={16} />Upload file</button></div>
        {data.files.length ? <div className="file-list">{data.files.map((file) => {
          const Icon = file.mimeType.startsWith("image/") ? FileImage : file.mimeType.includes("pdf") || file.mimeType.startsWith("text/") ? FileText : File;
          return <div className="file-row" key={file.id}><span className="file-icon"><Icon size={19} /></span><div><strong>{file.name}</strong><span>{fileSize(file.size)} · {new Date(file.createdAt).toLocaleDateString("en-US", { month: "short", day: "numeric" })}</span></div><span className="offline-badge"><Cloud size={11} />Offline ready</span><button className="icon-button" onClick={() => onDownload(file)} aria-label={`Download ${file.name}`}><ArrowDownToLine size={16} /></button></div>;
        })}</div> : <div className="file-empty"><UploadCloud size={25} /><div><strong>Your vault is ready</strong><p>Add PDFs, images, documents, or anything else you want close by.</p></div></div>}
      </section>
    </div>
  );
}

export function RoutinesView({ data, onMutate, onCapture }: ViewProps) {
  const today = dateKey();
  const day = new Date().getDay();
  const labels = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
  const active = data.routines.filter((routine) => routine.days.includes(day));
  const completed = active.filter((routine) => routine.completions.includes(today)).length;
  return (
    <div className="view-page page-enter">
      <header className="page-intro"><div><div className="eyebrow"><Flame size={13} />SMALL HABITS, LASTING CHANGE</div><h1>Routines<span className="title-dot">.</span></h1><p>Design days that feel good, then let consistency do its thing.</p></div><button className="button button-primary" onClick={() => onCapture("task", { title: "Build a new routine: " })}><Plus size={17} />Add routine</button></header>
      <div className="routine-overview">
        <section className="card routine-today-card"><div className="card-heading"><div><span className="section-kicker">TODAY&apos;S ROUTINE</span><h3>{completed === active.length && active.length ? "Beautifully done." : "Find your rhythm."}</h3></div><ProgressRing value={active.length ? (completed / active.length) * 100 : 0} size={82} stroke={6}><strong>{completed}/{active.length}</strong></ProgressRing></div><div className="routine-today-list">{active.map((routine) => {
          const done = routine.completions.includes(today);
          const Icon = routine.icon === "sun" ? Sun : routine.icon === "book" ? BookOpen : routine.icon === "moon" ? Moon : Smartphone;
          return <button key={routine.id} className={`routine-today-item ${done ? "is-done" : ""}`} onClick={() => void onMutate("routine.toggle", { id: routine.id, date: today })}><span className="routine-icon"><Icon size={18} /></span><span><strong>{routine.title}</strong><small>{timeLabel(routine.time)} · {routine.streak} day streak</small></span><span className="routine-check">{done && <Check size={14} strokeWidth={3} />}</span></button>;
        })}</div></section>
        <section className="card streak-card"><span className="streak-flame"><Flame size={30} /></span><span className="section-kicker">YOUR LONGEST ACTIVE STREAK</span><strong>{Math.max(...data.routines.map((routine) => routine.streak), 0)}<span>days</span></strong><p>You don&apos;t have to be perfect. You just have to come back.</p><div className="streak-dots">{Array.from({ length: 14 }, (_, index) => <span key={index} className={index < 10 ? "is-filled" : ""} />)}</div></section>
      </div>
      <section className="card week-matrix-card"><div className="card-heading"><div><span className="section-kicker">THE WEEK AT A GLANCE</span><h3>Your consistency map</h3></div><span className="trend-pill"><Flame size={12} />Keep showing up</span></div><div className="week-matrix"><div className="matrix-head"><span>ROUTINE</span>{labels.map((label, index) => <span key={label} className={index === day ? "is-today" : ""}>{label}</span>)}</div>{data.routines.map((routine) => <div className="matrix-row" key={routine.id}><span>{routine.title}</span>{labels.map((label, index) => {
        const date = new Date(); date.setDate(date.getDate() - ((day - index + 7) % 7)); const key = dateKey(date); const done = routine.completions.includes(key); const scheduled = routine.days.includes(index);
        return <span key={label} className={`matrix-cell ${done ? "is-done" : ""} ${scheduled ? "is-scheduled" : ""}`}>{done ? <Check size={13} strokeWidth={3} /> : scheduled ? <Circle size={8} /> : "—"}</span>;
      })}</div>)}</div></section>
    </div>
  );
}

export function FocusView({ data, onMutate, onStartFocus, onCapture }: ViewProps) {
  const [minutes, setMinutes] = useState(25);
  const [secondsLeft, setSecondsLeft] = useState(25 * 60);
  const [running, setRunning] = useState(false);
  const [label, setLabel] = useState("Deep work");
  const [sessions, setSessions] = useState(0);
  const focusToday = data.focusSessions.filter((session) => dateKey(new Date(session.completedAt)) === dateKey()).reduce((sum, session) => sum + session.minutes, 0);
  const totalMinutes = data.focusSessions.reduce((sum, session) => sum + session.minutes, 0);

  useEffect(() => {
    if (!running) return;
    const interval = window.setInterval(() => setSecondsLeft((current) => Math.max(0, current - 1)), 1000);
    return () => window.clearInterval(interval);
  }, [running]);

  useEffect(() => {
    if (secondsLeft === 0 && running) {
      setRunning(false);
      setSessions((current) => current + 1);
      void onMutate("focus.complete", { minutes, label });
    }
  }, [secondsLeft, running, minutes, label, onMutate]);

  const choosePreset = (value: number) => { setMinutes(value); setSecondsLeft(value * 60); setRunning(false); };
  const reset = () => { setSecondsLeft(minutes * 60); setRunning(false); };
  const progress = ((minutes * 60 - secondsLeft) / (minutes * 60)) * 100;
  const time = `${String(Math.floor(secondsLeft / 60)).padStart(2, "0")}:${String(secondsLeft % 60).padStart(2, "0")}`;

  return (
    <div className="view-page page-enter">
      <header className="page-intro"><div><div className="eyebrow"><Focus size={13} />PROTECT YOUR ATTENTION</div><h1>Focus & wellbeing<span className="title-dot">.</span></h1><p>Less noise. More presence. A healthier kind of productive.</p></div><button className="button button-secondary" onClick={() => onCapture("event", { title: "Focus session", type: "focus" })}><CalendarDays size={16} />Schedule focus</button></header>
      <div className="focus-layout">
        <section className="card focus-timer-card">
          <div className="focus-card-top"><span className="section-kicker">FOCUS SESSION</span><label className="focus-label-select"><Focus size={14} /><select value={label} onChange={(event) => setLabel(event.target.value)}><option>Deep work</option><option>Reading</option><option>Planning</option><option>Creative time</option><option>Movement</option></select><ChevronDown size={13} /></label></div>
          <div className="timer-wrap"><ProgressRing value={progress} size={292} stroke={8}><span className="timer-status">{running ? "STAY WITH IT" : secondsLeft === minutes * 60 ? "READY WHEN YOU ARE" : "PAUSED"}</span><strong className="timer-digits">{time}</strong><span className="timer-caption">{running ? "One thing at a time." : "Your attention is enough."}</span></ProgressRing></div>
          <div className="timer-controls"><button className="icon-button timer-reset" onClick={reset} aria-label="Reset timer"><RotateCcw size={18} /></button><button className="button button-primary timer-start" onClick={() => setRunning(!running)}>{running ? <Pause size={18} /> : <Play size={18} fill="currentColor" />}{running ? "Pause" : secondsLeft === minutes * 60 ? "Start focus" : "Resume"}</button><button className="icon-button timer-reset" onClick={() => { setRunning(false); setSecondsLeft(5 * 60); setMinutes(5); }} aria-label="Take a break"><Coffee size={18} /></button></div>
          <div className="timer-presets">{[15, 25, 50].map((preset) => <button key={preset} className={minutes === preset ? "is-active" : ""} onClick={() => choosePreset(preset)}>{preset} min{preset === 25 && <span>Classic</span>}</button>)}</div>
          <div className="focus-session-note"><Leaf size={14} />{sessions ? `${sessions} session${sessions > 1 ? "s" : ""} completed in this visit. Nicely done.` : "Finish a session to add it to your focus history."}</div>
        </section>
        <div className="focus-side">
          <section className="card wellbeing-stats"><div className="card-heading"><div><span className="section-kicker">DIGITAL WELLBEING</span><h3>Your attention, protected</h3></div><ShieldCheck size={19} className="lime-text" /></div><div className="wellbeing-stat-grid"><div><Clock3 size={17} /><strong>{focusToday}<span>m</span></strong><small>Focused today</small></div><div><Focus size={17} /><strong>{totalMinutes}<span>m</span></strong><small>Total focus</small></div><div><Flame size={17} /><strong>{data.focusSessions.length}</strong><small>Sessions</small></div></div><div className="focus-goal"><div><span>Daily focus goal</span><strong>{focusToday} / {data.settings.focusGoal} min</strong></div><div className="linear-progress"><span style={{ width: `${Math.min(100, (focusToday / data.settings.focusGoal) * 100)}%` }} /></div></div></section>
          <section className="card wellbeing-controls"><div className="card-heading"><div><span className="section-kicker">MAKE SPACE</span><h3>Gentle guardrails</h3></div><Wind size={19} className="purple-text" /></div><div className="setting-row"><span className="setting-icon"><Bell size={16} /></span><div><strong>Break reminders</strong><small>A nudge to stretch and look away.</small></div><Toggle checked={data.settings.breakReminders} onChange={(checked) => void onMutate("settings.update", { ...data.settings, breakReminders: checked })} label="Break reminders" /></div><div className="setting-row"><span className="setting-icon"><Moon size={16} /></span><div><strong>Quiet mode</strong><small>Softer visuals, fewer distractions.</small></div><Toggle checked={data.settings.quietMode} onChange={(checked) => void onMutate("settings.update", { ...data.settings, quietMode: checked })} label="Quiet mode" /></div><div className="setting-row"><span className="setting-icon"><Smartphone size={16} /></span><div><strong>Reduce motion</strong><small>Keep transitions calm and minimal.</small></div><Toggle checked={data.settings.reducedMotion} onChange={(checked) => void onMutate("settings.update", { ...data.settings, reducedMotion: checked })} label="Reduce motion" /></div></section>
          <button className="card breathing-card" onClick={onStartFocus}><span><Headphones size={22} /></span><div><strong>Need a reset?</strong><p>Try a 5-minute breathing break.</p></div><ArrowRight size={17} /></button>
        </div>
      </div>
    </div>
  );
}

export function GoalsView({ data, onCapture, onMutate }: ViewProps) {
  const [celebrate, setCelebrate] = useState<string | null>(null);
  const updateGoal = (goal: Goal) => {
    const step = goal.unit === "%" ? 5 : 1;
    const next = Math.min(goal.target, goal.current + step);
    void onMutate("goal.update", { id: goal.id, current: next }).then((success) => { if (success) { setCelebrate(goal.id); window.setTimeout(() => setCelebrate(null), 1200); } });
  };
  return (
    <div className="view-page page-enter">
      <header className="page-intro"><div><div className="eyebrow"><Target size={13} />GIVE YOUR MOMENTUM A DIRECTION</div><h1>Goals<span className="title-dot">.</span></h1><p>Not a finish line to rush toward—a direction to grow.</p></div><button className="button button-primary" onClick={() => onCapture("goal")}><Plus size={17} />New goal</button></header>
      <div className="goals-grid">{data.goals.map((goal) => {
        const progress = Math.round((goal.current / goal.target) * 100);
        return <article className={`card goal-detail-card ${celebrate === goal.id ? "is-celebrating" : ""}`} key={goal.id} style={{ "--goal-color": goal.color } as React.CSSProperties}><div className="goal-detail-top"><span className="goal-detail-icon"><Target size={20} /></span><span className="goal-percentage">{progress}%</span></div><h3>{goal.title}</h3><p>{goal.description}</p><ProgressRing value={progress} size={154} stroke={9} color={goal.color}><strong>{goal.current}<sup>/{goal.target}</sup></strong><span>{goal.unit}</span></ProgressRing><div className="goal-detail-meta"><span><CalendarDays size={13} />{goal.deadline ? shortDate(goal.deadline) : "No deadline"}</span><span>{Math.max(0, goal.target - goal.current)} {goal.unit} to go</span></div><div className="linear-progress"><span style={{ width: `${progress}%`, background: goal.color }} /></div><button className="button button-secondary" onClick={() => updateGoal(goal)} disabled={goal.current >= goal.target}>{goal.current >= goal.target ? <><CheckCircle2 size={15} />Goal reached</> : <><Plus size={15} />Log progress</>}</button></article>;
      })}<button className="new-goal-card" onClick={() => onCapture("goal")}><span><Target size={25} /></span><strong>What matters next?</strong><p>Turn something meaningful into a measurable goal.</p><span className="button button-secondary"><Plus size={15} />Create a goal</span></button></div>
      <section className="card goals-quote"><Sparkles size={22} /><p>“You do not rise to the level of your goals. You fall to the level of your systems.”</p><span>— James Clear</span></section>
    </div>
  );
}
