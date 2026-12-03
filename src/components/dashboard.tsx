"use client";

import { useMemo, useState } from "react";
import {
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  CalendarDays,
  Check,
  CheckCircle2,
  ChevronRight,
  Circle,
  Clock3,
  Flame,
  Focus,
  ListTodo,
  Moon,
  Plus,
  Sparkles,
  Sun,
  Target,
  Zap,
} from "lucide-react";
import { dateKey, formatDay, greeting, shortDate, timeLabel } from "@/lib/date";
import type { Task, TaskStatus, View, WorkspaceData } from "@/lib/types";
import { MiniBars, PriorityBadge, ProgressRing } from "@/components/ui";

export type CaptureKind = "task" | "note" | "event" | "project" | "goal" | "file" | "routine";

interface DashboardProps {
  data: WorkspaceData;
  onNavigate: (view: View) => void;
  onCapture: (kind?: CaptureKind) => void;
  onAsk: () => void;
  onMutate: (action: string, payload?: Record<string, unknown>) => Promise<boolean>;
}

function TaskLine({ task, data, onMutate, compact = false }: { task: Task; data: WorkspaceData; onMutate: DashboardProps["onMutate"]; compact?: boolean }) {
  const project = data.projects.find((item) => item.id === task.projectId);
  const done = task.status === "done";
  return (
    <div className={`task-line ${done ? "is-done" : ""} ${compact ? "is-compact" : ""}`}>
      <button
        className={`task-check ${done ? "is-checked" : ""}`}
        aria-label={done ? `Mark ${task.title} incomplete` : `Complete ${task.title}`}
        onClick={() => void onMutate("task.update", { id: task.id, status: done ? "todo" : "done" })}
      >
        {done && <Check size={13} strokeWidth={3} />}
      </button>
      <div className="task-line-main">
        <p>{task.title}</p>
        <div className="task-meta">
          {project && <span><i style={{ background: project.color }} />{project.name}</span>}
          {task.dueTime && <span><Clock3 size={11} />{timeLabel(task.dueTime)}</span>}
        </div>
      </div>
      {!compact && <PriorityBadge priority={task.priority} />}
      {task.status === "progress" && <span className="status-chip progress">In progress</span>}
    </div>
  );
}

export default function Dashboard({ data, onNavigate, onCapture, onAsk, onMutate }: DashboardProps) {
  const [taskTab, setTaskTab] = useState<"all" | TaskStatus>("all");
  const today = dateKey();
  const todayTasks = useMemo(() => data.tasks.filter((task) => task.dueDate === today), [data.tasks, today]);
  const completed = todayTasks.filter((task) => task.status === "done").length;
  const progress = todayTasks.length ? Math.round((completed / todayTasks.length) * 100) : 0;
  const openTasks = todayTasks.filter((task) => task.status !== "done");
  const todayEvents = data.events.filter((event) => event.date === today);
  const filteredTasks = (taskTab === "all" ? todayTasks : todayTasks.filter((task) => task.status === taskTab)).slice(0, 5);
  const primaryGoal = data.goals[0];
  const focusToday = data.focusSessions.filter((session) => dateKey(new Date(session.completedAt)) === today).reduce((sum, session) => sum + session.minutes, 0);
  const activeRoutines = data.routines.filter((routine) => routine.days.includes(new Date().getDay()));
  const routinesDone = activeRoutines.filter((routine) => routine.completions.includes(today)).length;

  const weekValues = useMemo(() => {
    return Array.from({ length: 7 }, (_, index) => {
      const date = new Date();
      date.setDate(date.getDate() - (6 - index));
      const key = dateKey(date);
      return data.tasks.filter((task) => task.completedAt && dateKey(new Date(task.completedAt)) === key).length;
    });
  }, [data.tasks]);
  const weekLabels = ["S", "M", "T", "W", "T", "F", "S"];

  const planDay = () => {
    onAsk();
  };

  return (
    <div className="dashboard page-enter">
      <header className="page-intro">
        <div>
          <div className="eyebrow"><span className="eyebrow-dot" />{formatDay(new Date())}</div>
          <h1>{greeting()}, {data.settings.name}<span className="title-dot">.</span></h1>
          <p>Let&apos;s build a little momentum today.</p>
        </div>
        <button className="button button-primary quick-capture-button" onClick={() => onCapture("task")}><Plus size={17} />Quick capture</button>
      </header>

      <div className="hero-grid">
        <section className="agent-hero card">
          <div className="agent-copy">
            <div className="agent-label"><Sparkles size={13} />YOUR AI AGENT<span className="live-dot" /></div>
            <h2>Less juggling.<br /><span>More momentum.</span></h2>
            <p>I&apos;ve looked at your day. You have <strong>{openTasks.length} tasks</strong> and <strong>{todayEvents.length} moments</strong> to focus on.</p>
            <div className="hero-actions">
              <button className="button button-primary" onClick={onAsk}>Ask Momentum<ArrowUpRight size={15} /></button>
              <button className="button button-ghost" onClick={planDay}><Zap size={15} />Plan my day</button>
            </div>
            <div className="agent-footnotes">
              <span><CheckCircle2 size={13} />{openTasks.filter((task) => task.priority === "high").length} priority found</span>
              <span><Focus size={13} />Focus block ready</span>
            </div>
          </div>
          <div className="orb-stage" aria-hidden="true">
            <div className="orb-halo halo-one" />
            <div className="orb-halo halo-two" />
            <div className="agent-orb"><div className="orb-shine" /><Sparkles size={38} strokeWidth={1.4} /></div>
            <span className="orb-particle particle-one" />
            <span className="orb-particle particle-two" />
            <span className="orb-particle particle-three" />
          </div>
        </section>

        <section className="card progress-card">
          <div className="card-heading">
            <div><span className="section-kicker">TODAY&apos;S PROGRESS</span><h3>Keep it going</h3></div>
            <span className="soft-icon"><Flame size={17} /></span>
          </div>
          <div className="progress-card-body">
            <ProgressRing value={progress} size={138} stroke={9}>
              <strong>{progress}<sup>%</sup></strong>
              <span>complete</span>
            </ProgressRing>
            <div className="progress-details">
              <div><span className="detail-dot lime" /><p><strong>{completed}</strong> completed</p></div>
              <div><span className="detail-dot muted" /><p><strong>{openTasks.length}</strong> remaining</p></div>
              <div><span className="detail-dot purple" /><p><strong>{focusToday || 0}m</strong> focused</p></div>
            </div>
          </div>
          <div className="progress-note"><span>{progress >= 70 ? "You're in a great rhythm." : "Small steps still move you forward."}</span><ArrowRight size={14} /></div>
        </section>
      </div>

      <div className="primary-grid">
        <section className="card tasks-card">
          <div className="card-heading">
            <div><span className="section-kicker">YOUR DAY, ORGANIZED</span><h3>Today&apos;s tasks <span className="count-pill">{todayTasks.length}</span></h3></div>
            <button className="text-button" onClick={() => onNavigate("tasks")}>View all<ArrowUpRight size={14} /></button>
          </div>
          <div className="segmented-tabs task-tabs">
            {(["all", "todo", "progress", "done"] as const).map((tab) => (
              <button key={tab} className={taskTab === tab ? "is-active" : ""} onClick={() => setTaskTab(tab)}>
                {tab === "all" ? "All tasks" : tab === "todo" ? "To do" : tab === "progress" ? "In progress" : "Done"}
                <span>{tab === "all" ? todayTasks.length : todayTasks.filter((task) => task.status === tab).length}</span>
              </button>
            ))}
          </div>
          <div className="task-list">
            {filteredTasks.length ? filteredTasks.map((task) => <TaskLine key={task.id} task={task} data={data} onMutate={onMutate} />) : (
              <div className="inline-empty"><CheckCircle2 size={22} /><span>All clear in this view. Enjoy the breathing room.</span></div>
            )}
          </div>
          <button className="add-task-line" onClick={() => onCapture("task")}><Plus size={16} />Add a task<span>⌘ N</span></button>
        </section>

        <section className="card schedule-card">
          <div className="card-heading">
            <div><span className="section-kicker">{new Date().toLocaleDateString("en-US", { weekday: "long" }).toUpperCase()}, AT A GLANCE</span><h3>Your schedule</h3></div>
            <button className="icon-button small" onClick={() => onCapture("event")} aria-label="Add event"><Plus size={16} /></button>
          </div>
          <div className="timeline">
            {todayEvents.slice(0, 4).map((event, index) => (
              <div className="timeline-item" key={event.id}>
                <div className="timeline-time">{timeLabel(event.startTime).replace(":00", "")}</div>
                <div className="timeline-rail"><span style={{ borderColor: event.color, background: index === 1 ? event.color : "transparent" }} />{index < Math.min(todayEvents.length, 4) - 1 && <i />}</div>
                <div className="timeline-event">
                  <strong>{event.title}</strong>
                  <span>{event.location ?? `${timeLabel(event.startTime)} – ${timeLabel(event.endTime)}`}</span>
                </div>
              </div>
            ))}
          </div>
          <button className="schedule-footer" onClick={() => onNavigate("schedule")}><CalendarDays size={14} />Open calendar<ChevronRight size={14} /></button>
        </section>
      </div>

      <div className="secondary-grid">
        <section className="card routines-card">
          <div className="card-heading">
            <div><span className="section-kicker">CONSISTENCY COMPOUNDS</span><h3>Daily routines</h3></div>
            <button className="text-button" onClick={() => onNavigate("routines")}>View all<ArrowUpRight size={14} /></button>
          </div>
          <div className="routine-mini-list">
            {activeRoutines.slice(0, 3).map((routine) => {
              const done = routine.completions.includes(today);
              const Icon = routine.icon === "sun" ? Sun : routine.icon === "book" ? BookOpen : routine.icon === "moon" ? Moon : Focus;
              return (
                <button key={routine.id} className={`routine-mini ${done ? "is-done" : ""}`} onClick={() => void onMutate("routine.toggle", { id: routine.id, date: today })}>
                  <span className="routine-icon"><Icon size={16} /></span>
                  <span className="routine-mini-copy"><strong>{routine.title}</strong><small>{routine.time} · {routine.streak} day streak</small></span>
                  <span className="routine-check">{done && <Check size={13} strokeWidth={3} />}</span>
                </button>
              );
            })}
          </div>
          <div className="routine-summary"><Flame size={13} /><span>{routinesDone} of {activeRoutines.length} routines complete today</span></div>
        </section>

        <section className="card goal-card">
          <div className="card-heading">
            <div><span className="section-kicker">ONE STEP CLOSER</span><h3>Goal spotlight</h3></div>
            <span className="soft-icon"><Target size={17} /></span>
          </div>
          {primaryGoal ? (
            <>
              <div className="goal-spotlight-main">
                <ProgressRing value={(primaryGoal.current / primaryGoal.target) * 100} size={100} stroke={7} color={primaryGoal.color}>
                  <strong>{Math.round((primaryGoal.current / primaryGoal.target) * 100)}<sup>%</sup></strong>
                </ProgressRing>
                <div><h4>{primaryGoal.title}</h4><p>{primaryGoal.description}</p><span className="goal-deadline"><CalendarDays size={12} />{primaryGoal.deadline ? shortDate(primaryGoal.deadline) : "No deadline"}</span></div>
              </div>
              <div className="linear-progress"><span style={{ width: `${(primaryGoal.current / primaryGoal.target) * 100}%`, background: primaryGoal.color }} /></div>
              <button className="text-button goal-link" onClick={() => onNavigate("goals")}>See all goals<ArrowRight size={14} /></button>
            </>
          ) : <p className="muted-copy">Set a goal to give your momentum a direction.</p>}
        </section>

        <section className="card rhythm-card">
          <div className="card-heading">
            <div><span className="section-kicker">YOUR RHYTHM</span><h3>This week</h3></div>
            <span className="trend-pill"><ArrowUpRight size={12} />On track</span>
          </div>
          <MiniBars values={weekValues} labels={weekLabels} />
          <div className="rhythm-footer"><span><strong>{weekValues.reduce((sum, value) => sum + value, 0)}</strong> tasks completed</span><span><strong>{data.focusSessions.reduce((sum, session) => sum + session.minutes, 0)}m</strong> focused</span></div>
        </section>
      </div>
    </div>
  );
}
