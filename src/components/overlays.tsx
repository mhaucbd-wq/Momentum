"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import {
  ArrowRight,
  ArrowUpRight,
  Bell,
  BookOpen,
  Bot,
  CalendarDays,
  Check,
  CheckCircle2,
  ChevronRight,
  Clock3,
  Cloud,
  Command,
  File,
  Flame,
  Folder,
  Headphones,
  Link2,
  Mail,
  MessageCircle,
  Mic,
  Moon,
  Paperclip,
  Plus,
  Search,
  Send,
  Settings2,
  ShieldCheck,
  Sparkles,
  Sun,
  Target,
  Unplug,
  UploadCloud,
  WandSparkles,
  X,
  Zap,
} from "lucide-react";
import type { CaptureKind } from "@/components/dashboard";
import { dateKey } from "@/lib/date";
import type { Provider, View, WorkspaceData } from "@/lib/types";
import { Modal, MomentumMark, ProgressRing, Toggle } from "@/components/ui";

type Mutate = (action: string, payload?: Record<string, unknown>) => Promise<boolean>;

const captureTitles: Record<CaptureKind, { title: string; subtitle: string }> = {
  task: { title: "Capture a task", subtitle: "Get it out of your head and into your day." },
  note: { title: "Capture a note", subtitle: "A small space for a thought worth keeping." },
  event: { title: "Add to your schedule", subtitle: "Protect time for something that matters." },
  project: { title: "Start a project", subtitle: "Turn a big idea into a clear direction." },
  goal: { title: "Set a meaningful goal", subtitle: "Make progress visible, one step at a time." },
  file: { title: "Add to your file vault", subtitle: "Upload now, find it later—even offline." },
  routine: { title: "Build a routine", subtitle: "Make consistency feel a little more natural." },
};

export function CaptureModal({ kind, initial, data, onClose, onMutate, onUpload, onSaved }: { kind: CaptureKind; initial?: Record<string, unknown>; data: WorkspaceData; onClose: () => void; onMutate: Mutate; onUpload: (file: File) => Promise<boolean>; onSaved: (message: string) => void }) {
  const [saving, setSaving] = useState(false);
  const [file, setFile] = useState<File | null>(null);
  const [dragging, setDragging] = useState(false);
  const [priority, setPriority] = useState(String(initial?.priority ?? "medium"));
  const [days, setDays] = useState<number[]>(Array.isArray(initial?.days) ? initial.days as number[] : [1, 2, 3, 4, 5]);
  const [color, setColor] = useState(String(initial?.color ?? "#c8f65a"));
  const [noteColor, setNoteColor] = useState(String(initial?.color ?? "lime"));
  const fileInput = useRef<HTMLInputElement>(null);
  const isEdit = kind === "note" && Boolean(initial?.id);
  const copy = captureTitles[kind];

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSaving(true);
    const form = new FormData(event.currentTarget);
    const value = (key: string, fallback: string | number = "") => String(form.get(key) ?? fallback);
    let action = `${kind}.create`;
    let success = false;
    if (kind === "task") success = await onMutate(action, { title: value("title"), projectId: value("projectId") || null, priority, dueDate: value("dueDate", dateKey()), dueTime: value("dueTime") || null, duration: Number(value("duration", 30)) });
    if (kind === "note") {
      action = isEdit ? "note.update" : "note.create";
      success = await onMutate(action, { id: initial?.id, title: value("title"), content: value("content"), color: noteColor, pinned: form.get("pinned") === "on" });
    }
    if (kind === "event") success = await onMutate(action, { title: value("title"), date: value("date", dateKey()), startTime: value("startTime", "09:00"), endTime: value("endTime", "09:30"), location: value("location"), type: value("type", "focus"), color });
    if (kind === "project") success = await onMutate(action, { name: value("name"), description: value("description"), dueDate: value("dueDate") || null, color });
    if (kind === "goal") success = await onMutate(action, { title: value("title"), description: value("description"), target: Number(value("target", 100)), unit: value("unit", "%"), deadline: value("deadline") || null, color });
    if (kind === "routine") success = await onMutate(action, { title: value("title"), time: value("time", "07:00"), icon: value("icon", "sparkles"), days });
    if (kind === "file") success = file ? await onUpload(file) : false;
    setSaving(false);
    if (success) {
      onSaved(kind === "file" ? "File uploaded and cached for offline access." : isEdit ? "Note updated." : `${copy.title.replace("Capture a ", "").replace("Add to your ", "").replace("Start a ", "").replace("Set a meaningful ", "").replace("Build a ", "")} saved.`);
      onClose();
    }
  };

  return (
    <Modal title={isEdit ? "Edit note" : copy.title} onClose={onClose} wide={kind === "note"}>
      <p className="modal-subtitle">{copy.subtitle}</p>
      <form onSubmit={submit} className="capture-form">
        {kind === "task" && <>
          <label className="field"><span>What needs doing?</span><input name="title" required autoFocus maxLength={240} placeholder="e.g. Finish the homepage draft" defaultValue={String(initial?.title ?? "")} /></label>
          <div className="field"><span>Priority</span><div className="priority-picker">{(["low", "medium", "high"] as const).map((item) => <button type="button" key={item} className={`${priority === item ? "is-active" : ""} picker-${item}`} onClick={() => setPriority(item)}><i />{item}</button>)}</div></div>
          <div className="form-grid"><label className="field"><span>Project</span><select name="projectId" defaultValue={String(initial?.projectId ?? "")}><option value="">Personal</option>{data.projects.map((project) => <option key={project.id} value={project.id}>{project.name}</option>)}</select></label><label className="field"><span>Due date</span><input type="date" name="dueDate" defaultValue={String(initial?.dueDate ?? dateKey())} /></label><label className="field"><span>Time</span><input type="time" name="dueTime" defaultValue={String(initial?.dueTime ?? "")} /></label><label className="field"><span>Duration (min)</span><input type="number" name="duration" min="5" max="480" step="5" defaultValue={Number(initial?.duration ?? 30)} /></label></div>
        </>}
        {kind === "note" && <><label className="field"><span>Title</span><input name="title" required autoFocus maxLength={180} placeholder="Give this thought a name" defaultValue={String(initial?.title ?? "")} /></label><label className="field"><span>Note</span><textarea name="content" rows={9} placeholder="Write freely. This is your space…" defaultValue={String(initial?.content ?? "")} /></label><div className="form-grid note-options"><div className="field"><span>Color</span><div className="color-picker">{["lime", "purple", "neutral", "orange"].map((item) => <button type="button" key={item} className={`color-swatch swatch-${item} ${noteColor === item ? "is-active" : ""}`} onClick={() => setNoteColor(item)} aria-label={`${item} note`}>{noteColor === item && <Check size={13} />}</button>)}</div></div><label className="checkbox-field"><input type="checkbox" name="pinned" defaultChecked={Boolean(initial?.pinned)} /><span>Pin to the top</span></label></div></>}
        {kind === "event" && <><label className="field"><span>Event name</span><input name="title" required autoFocus placeholder="What are you making time for?" defaultValue={String(initial?.title ?? "")} /></label><div className="form-grid"><label className="field"><span>Date</span><input type="date" name="date" defaultValue={String(initial?.date ?? dateKey())} /></label><label className="field"><span>Type</span><select name="type" defaultValue={String(initial?.type ?? "focus")}><option value="focus">Focus time</option><option value="meeting">Meeting</option><option value="personal">Personal</option><option value="planning">Planning</option></select></label><label className="field"><span>Starts</span><input type="time" name="startTime" defaultValue={String(initial?.startTime ?? "09:00")} /></label><label className="field"><span>Ends</span><input type="time" name="endTime" defaultValue={String(initial?.endTime ?? "10:00")} /></label></div><label className="field"><span>Location or context</span><input name="location" placeholder="Google Meet, studio, or a quiet corner" /></label><div className="field"><span>Color</span><div className="color-picker">{["#c8f65a", "#a99cff", "#ffb86b", "#7fd8c4"].map((item) => <button type="button" key={item} className="color-swatch" style={{ background: item }} onClick={() => setColor(item)}>{color === item && <Check size={13} />}</button>)}</div></div></>}
        {kind === "project" && <><label className="field"><span>Project name</span><input name="name" required autoFocus placeholder="Something worth building" /></label><label className="field"><span>Description</span><textarea name="description" rows={3} placeholder="What would success look like?" /></label><div className="form-grid"><label className="field"><span>Target date</span><input type="date" name="dueDate" /></label><div className="field"><span>Color</span><div className="color-picker">{["#c8f65a", "#a99cff", "#ffb86b", "#7fd8c4"].map((item) => <button type="button" key={item} className="color-swatch" style={{ background: item }} onClick={() => setColor(item)}>{color === item && <Check size={13} />}</button>)}</div></div></div></>}
        {kind === "goal" && <><label className="field"><span>Goal</span><input name="title" required autoFocus placeholder="What do you want to move toward?" /></label><label className="field"><span>Why it matters</span><textarea name="description" rows={3} placeholder="A little context for your future self." /></label><div className="form-grid three"><label className="field"><span>Target</span><input type="number" name="target" min="1" defaultValue="100" /></label><label className="field"><span>Unit</span><input name="unit" placeholder="%, books, sessions…" defaultValue="%" /></label><label className="field"><span>Deadline</span><input type="date" name="deadline" /></label></div></>}
        {kind === "routine" && <><label className="field"><span>Routine name</span><input name="title" required autoFocus placeholder="e.g. Read 20 pages" /></label><div className="form-grid"><label className="field"><span>Time</span><input type="time" name="time" defaultValue="07:00" /></label><label className="field"><span>Icon</span><select name="icon" defaultValue="sparkles"><option value="sparkles">Sparkles</option><option value="sun">Sun</option><option value="book">Book</option><option value="moon">Moon</option><option value="phone">Phone</option></select></label></div><div className="field"><span>Repeat on</span><div className="day-picker">{["S", "M", "T", "W", "T", "F", "S"].map((label, index) => <button type="button" key={index} className={days.includes(index) ? "is-active" : ""} onClick={() => setDays((current) => current.includes(index) ? current.filter((day) => day !== index) : [...current, index])}>{label}</button>)}</div></div></>}
        {kind === "file" && <><input ref={fileInput} type="file" className="sr-only" onChange={(event) => setFile(event.target.files?.[0] ?? null)} /><button type="button" className={`upload-dropzone ${dragging ? "is-dragging" : ""} ${file ? "has-file" : ""}`} onClick={() => fileInput.current?.click()} onDragOver={(event) => { event.preventDefault(); setDragging(true); }} onDragLeave={() => setDragging(false)} onDrop={(event) => { event.preventDefault(); setDragging(false); setFile(event.dataTransfer.files?.[0] ?? null); }}><span className="upload-icon">{file ? <File size={26} /> : <UploadCloud size={28} />}</span><strong>{file ? file.name : "Drop a file here, or browse"}</strong><p>{file ? `${(file.size / 1024 / 1024).toFixed(2)} MB · ready to upload` : "PDFs, images, documents, audio, and more · up to 8 MB"}</p>{file && <span className="offline-badge"><Cloud size={11} />Will be available offline</span>}</button><div className="upload-note"><ShieldCheck size={15} /><span>Files are stored in your private workspace and cached on this device after upload.</span></div></>}
        <div className="modal-actions"><button type="button" className="button button-ghost" onClick={onClose}>Cancel</button><button className="button button-primary" disabled={saving || (kind === "file" && !file)}>{saving ? <><span className="spinner" />Saving…</> : <>{kind === "file" ? <><UploadCloud size={16} />Upload file</> : <><Check size={16} />{isEdit ? "Save changes" : "Save"}</>}</>}</button></div>
      </form>
    </Modal>
  );
}

interface ChatMessage { role: "assistant" | "user"; content: string; }

export function AssistantPanel({ data, onClose, onMutate, onNavigate }: { data: WorkspaceData; onClose: () => void; onMutate: Mutate; onNavigate: (view: View) => void }) {
  const [messages, setMessages] = useState<ChatMessage[]>([{ role: "assistant", content: `Hi ${data.settings.name}. I can help you plan your day, capture a task, or find the next best step. What's on your mind?` }]);
  const [input, setInput] = useState("");
  const [thinking, setThinking] = useState(false);
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => { endRef.current?.scrollIntoView({ behavior: "smooth" }); }, [messages, thinking]);

  const send = async (text: string) => {
    if (!text.trim() || thinking) return;
    const message = text.trim();
    setMessages((current) => [...current, { role: "user", content: message }]);
    setInput("");
    setThinking(true);
    const today = dateKey();
    const openTasks = data.tasks.filter((task) => task.status !== "done" && task.dueDate === today);
    const addMatch = message.match(/^(?:add|create|new)\s+(?:a\s+)?task[:\s]+(.+)$/i);
    let reply = "";
    if (addMatch) {
      const title = addMatch[1].trim();
      const success = await onMutate("task.create", { title, dueDate: today, priority: "medium" });
      reply = success ? `Captured “${title}” for today. It's now in your task list.` : "I couldn't save that task. Please try again.";
    } else if (/plan|prioriti|organize|focus/i.test(message)) {
      const top = openTasks.slice(0, 3);
      reply = top.length ? `Here's a calm plan for today:\n\n${top.map((task, index) => `${index + 1}. ${task.title}${task.dueTime ? ` · ${task.dueTime}` : ""}`).join("\n")}\n\nStart with ${top.find((task) => task.priority === "high")?.title ?? top[0].title}, then protect one 50-minute focus block. Leave a small buffer between tasks.` : "Your task list is clear. Use the open space for one meaningful thing, then take a real break.";
    } else if (/summar|notes|what.*(do|know)/i.test(message)) {
      reply = `Here's your snapshot: ${openTasks.length} open tasks today, ${data.routines.filter((routine) => routine.days.includes(new Date().getDay())).length} routines scheduled, and ${data.goals.length} active goals. Your closest goal is “${data.goals[0]?.title ?? "not set yet"}” at ${data.goals[0] ? Math.round((data.goals[0].current / data.goals[0].target) * 100) : 0}%.`;
    } else if (/focus|overwhelm|stress|tired/i.test(message)) {
      reply = "Let's make it smaller. Pick one thing, set a 25-minute timer, and give it your full attention. You don't need to solve the whole day at once. When you're done, take five minutes away from the screen.";
    } else {
      try {
        const response = await fetch("/api/assistant", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ message, workspace: data }) });
        const result = (await response.json()) as { reply?: string };
        reply = result.reply ?? "I'm here to help. Try asking me to plan your day or capture a task.";
      } catch {
        reply = "I'm offline right now, but I can still help with quick commands like “plan my day”, “add task …”, or “focus”.";
      }
    }
    setMessages((current) => [...current, { role: "assistant", content: reply }]);
    setThinking(false);
  };

  return (
    <div className="assistant-backdrop" onMouseDown={(event) => event.target === event.currentTarget && onClose()}>
      <aside className="assistant-panel" role="dialog" aria-modal="true" aria-label="Momentum AI agent">
        <header className="assistant-header"><div className="assistant-identity"><span className="mini-orb"><MomentumMark size={18} /></span><div><strong>Momentum</strong><span><i />Your personal agent</span></div></div><button className="icon-button" onClick={onClose} aria-label="Close assistant"><X size={18} /></button></header>
        <div className="assistant-messages">{messages.map((message, index) => <div key={index} className={`chat-message ${message.role}`}>{message.role === "assistant" && <span className="chat-avatar"><Sparkles size={13} /></span>}<div>{message.content}</div></div>)}{thinking && <div className="chat-message assistant"><span className="chat-avatar"><Sparkles size={13} /></span><div className="typing-dots"><i /><i /><i /></div></div>}<div ref={endRef} /></div>
        <div className="assistant-suggestions"><button onClick={() => void send("Plan my day")}><WandSparkles size={13} />Plan my day</button><button onClick={() => void send("Summarize my workspace")}><Sparkles size={13} />Summarize</button><button onClick={() => void send("I feel overwhelmed")}><Headphones size={13} />Help me focus</button></div>
        <form className="assistant-composer" onSubmit={(event) => { event.preventDefault(); void send(input); }}><input value={input} onChange={(event) => setInput(event.target.value)} placeholder="Ask anything, or say “add task…”" autoFocus /><button type="button" className="icon-button small" aria-label="Voice input" onClick={() => setInput("Add task: ")}><Mic size={16} /></button><button className="send-button" disabled={!input.trim() || thinking} aria-label="Send message"><Send size={16} /></button></form>
        <div className="assistant-disclaimer"><ShieldCheck size={11} />Private by design · AI responses can make mistakes</div>
      </aside>
    </div>
  );
}

export function CommandPalette({ data, onClose, onNavigate, onCapture }: { data: WorkspaceData; onClose: () => void; onNavigate: (view: View) => void; onCapture: (kind: CaptureKind) => void }) {
  const [query, setQuery] = useState("");
  const navigation: { view: View; label: string; icon: typeof Search }[] = [
    { view: "home", label: "Go to home", icon: Command }, { view: "tasks", label: "Open tasks", icon: CheckCircle2 }, { view: "projects", label: "Open projects", icon: Folder }, { view: "notes", label: "Open notes & files", icon: BookOpen }, { view: "routines", label: "Open routines", icon: Flame }, { view: "focus", label: "Start focusing", icon: Headphones }, { view: "goals", label: "Open goals", icon: Target },
  ];
  const actions: { kind: CaptureKind; label: string; icon: typeof Plus }[] = [{ kind: "task", label: "Capture a new task", icon: Plus }, { kind: "note", label: "Write a quick note", icon: BookOpen }, { kind: "event", label: "Add a calendar event", icon: CalendarDays }, { kind: "file", label: "Upload a file", icon: UploadCloud }];
  const matchingNav = navigation.filter((item) => item.label.toLowerCase().includes(query.toLowerCase()));
  const matchingActions = actions.filter((item) => item.label.toLowerCase().includes(query.toLowerCase()));
  const matchingTasks = query ? data.tasks.filter((task) => task.title.toLowerCase().includes(query.toLowerCase())).slice(0, 4) : [];
  return (
    <Modal title="Command center" onClose={onClose} className="command-modal">
      <label className="command-search"><Search size={19} /><input autoFocus value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search tasks, pages, or actions…" /><kbd>ESC</kbd></label>
      <div className="command-results">
        {matchingNav.length > 0 && <><span className="command-section-label">NAVIGATE</span>{matchingNav.map((item) => { const Icon = item.icon; return <button key={item.view} onClick={() => { onNavigate(item.view); onClose(); }}><Icon size={16} /><span>{item.label}</span><ArrowUpRight size={13} /></button>; })}</>}
        {matchingActions.length > 0 && <><span className="command-section-label">QUICK ACTIONS</span>{matchingActions.map((item) => { const Icon = item.icon; return <button key={item.kind} onClick={() => { onCapture(item.kind); onClose(); }}><Icon size={16} /><span>{item.label}</span><Plus size={13} /></button>; })}</>}
        {matchingTasks.length > 0 && <><span className="command-section-label">TASKS</span>{matchingTasks.map((task) => <button key={task.id} onClick={() => { onNavigate("tasks"); onClose(); }}><CheckCircle2 size={16} /><span>{task.title}</span><span className="command-task-status">{task.status}</span></button>)}</>}
        {!matchingNav.length && !matchingActions.length && !matchingTasks.length && <div className="command-empty">No matches. Try “task”, “note”, or “focus”.</div>}
      </div>
      <footer className="command-footer"><span><kbd>↵</kbd> to select</span><span><kbd>esc</kbd> to close</span><span>Momentum command center</span></footer>
    </Modal>
  );
}

export function SettingsModal({ data, onClose, onMutate, onIntegrations }: { data: WorkspaceData; onClose: () => void; onMutate: Mutate; onIntegrations: () => void }) {
  const [name, setName] = useState(data.settings.name);
  const [focusGoal, setFocusGoal] = useState(data.settings.focusGoal);
  const [saved, setSaved] = useState(false);
  const save = async (event: FormEvent) => { event.preventDefault(); const success = await onMutate("settings.update", { ...data.settings, name, focusGoal }); if (success) { setSaved(true); window.setTimeout(() => setSaved(false), 1600); } };
  return (
    <Modal title="Your workspace" onClose={onClose}>
      <p className="modal-subtitle">A few preferences to make Momentum feel like yours.</p>
      <form onSubmit={save} className="settings-form"><div className="settings-profile"><span className="avatar large">{name.slice(0, 1).toUpperCase()}</span><div><strong>{name || "Your name"}</strong><span>Personal workspace</span></div><span className="plan-badge">FREE PLAN</span></div><label className="field"><span>Your name</span><input value={name} onChange={(event) => setName(event.target.value)} maxLength={80} required /></label><label className="field"><span>Daily focus goal (minutes)</span><input type="number" min="15" max="720" step="15" value={focusGoal} onChange={(event) => setFocusGoal(Number(event.target.value))} /></label><div className="setting-row"><span className="setting-icon"><Bell size={16} /></span><div><strong>Device reminders</strong><small>Gentle nudges before tasks and events.</small></div><Toggle checked={data.settings.reminders} onChange={(checked) => void onMutate("settings.update", { ...data.settings, reminders: checked })} label="Device reminders" /></div><div className="settings-divider" /><button type="button" className="settings-link" onClick={onIntegrations}><span className="setting-icon"><Link2 size={17} /></span><div><strong>Connected services</strong><small>Gmail, Telegram, and your data</small></div><ChevronRight size={16} /></button><div className="settings-link static"><span className="setting-icon"><Cloud size={17} /></span><div><strong>Offline & sync</strong><small>Workspace cached on this device</small></div><span className="offline-badge"><Check size={11} />Ready</span></div><div className="settings-link static"><span className="setting-icon"><ShieldCheck size={17} /></span><div><strong>Privacy first</strong><small>Your data stays in your workspace</small></div></div><div className="modal-actions"><span className="save-confirmation">{saved && <><CheckCircle2 size={14} />Preferences saved</>}</span><button className="button button-primary" type="submit"><Check size={16} />Save preferences</button></div></form>
    </Modal>
  );
}

export function IntegrationsModal({ data, onClose, onMutate, onSaved }: { data: WorkspaceData; onClose: () => void; onMutate: Mutate; onSaved: (message: string) => void }) {
  const [selected, setSelected] = useState<Provider>("gmail");
  const [account, setAccount] = useState("");
  const [saving, setSaving] = useState(false);
  const [providerConfig, setProviderConfig] = useState({ gmail: false, telegram: false });
  const integration = data.integrations.find((item) => item.provider === selected);
  useEffect(() => {
    void fetch("/api/integrations/config").then((response) => response.json()).then((value: { gmail: boolean; telegram: boolean }) => setProviderConfig(value)).catch(() => undefined);
  }, []);
  const connect = async (event: FormEvent) => {
    event.preventDefault();
    if (selected === "gmail" && providerConfig.gmail) {
      window.location.href = `/api/integrations/gmail?account=${encodeURIComponent(account)}`;
      return;
    }
    setSaving(true);
    const success = await onMutate("integration.connect", { provider: selected, account });
    setSaving(false);
    if (success) { onSaved("Connection preferences saved."); setAccount(""); }
  };
  return (
    <Modal title="Connect your world" onClose={onClose} wide>
      <p className="modal-subtitle">Bring useful context into Momentum without adding more noise.</p>
      <div className="integration-grid">
        <button className={`integration-option ${selected === "gmail" ? "is-active" : ""}`} onClick={() => setSelected("gmail")}><span className="integration-logo gmail-logo"><Mail size={22} /></span><div><strong>Gmail</strong><span>Turn priority emails into tasks.</span></div><span className={`connection-state ${integration?.provider === "gmail" ? integration.status : ""}`}>{data.integrations.find((item) => item.provider === "gmail")?.status === "connected" ? "Connected" : data.integrations.find((item) => item.provider === "gmail")?.status === "pending" ? "Pending" : "Connect"}</span></button>
        <button className={`integration-option ${selected === "telegram" ? "is-active" : ""}`} onClick={() => setSelected("telegram")}><span className="integration-logo telegram-logo"><Send size={21} /></span><div><strong>Telegram</strong><span>Capture thoughts from any chat.</span></div><span className={`connection-state ${data.integrations.find((item) => item.provider === "telegram")?.status ?? ""}`}>{data.integrations.find((item) => item.provider === "telegram")?.status === "connected" ? "Connected" : data.integrations.find((item) => item.provider === "telegram")?.status === "pending" ? "Pending" : "Connect"}</span></button>
      </div>
      {integration && integration.status !== "disconnected" && <div className={`integration-status-banner ${integration.status}`}><span>{integration.status === "connected" ? <CheckCircle2 size={18} /> : <Clock3 size={18} />}</span><div><strong>{integration.status === "connected" ? "You're connected" : "One step away"}</strong><p>{integration.detail}</p>{integration.account && <small>{integration.account}</small>}</div>{integration.status === "connected" && <div className="connection-actions">{selected === "gmail" && <button className="text-button" onClick={() => void onMutate("gmail.sync").then((success) => { if (success) onSaved("Priority emails checked. New messages were added as tasks."); })}><Sparkles size={14} />Sync now</button>}{selected === "telegram" && <button className="text-button" onClick={() => void onMutate("telegram.summary").then((success) => { if (success) onSaved("Today's summary sent to Telegram."); })}><Send size={14} />Send today</button>}<button className="text-button danger-text" onClick={() => void onMutate("integration.disconnect", { provider: selected })}><Unplug size={14} />Disconnect</button></div>}</div>}
      {selected === "gmail" ? <div className="integration-setup"><div className="setup-heading"><Mail size={20} /><div><h3>Connect Gmail</h3><p>Read-only access keeps your mailbox safe. Momentum will only use message headers to suggest tasks.</p></div></div><form onSubmit={connect}><label className="field"><span>Google account email</span><input type="email" required value={account} onChange={(event) => setAccount(event.target.value)} placeholder="you@gmail.com" /></label><div className="permission-list"><span><Check size={13} />Read message subjects and senders</span><span><Check size={13} />Create tasks from priority emails</span><span><ShieldCheck size={13} />Never send or delete email</span></div><div className="setup-note"><ShieldCheck size={15} /><p>{providerConfig.gmail ? "You'll continue to Google's secure consent screen. Momentum only requests read-only message metadata and never sends or deletes email." : <>Live Gmail sync requires <code>GOOGLE_CLIENT_ID</code> and <code>GOOGLE_CLIENT_SECRET</code> on the server. Saving your email prepares the connection without exposing credentials.</>}</p></div><button className="button button-primary" disabled={saving || !account}>{saving ? <><span className="spinner" />Saving…</> : <><Link2 size={16} />{providerConfig.gmail ? "Continue with Google" : "Save Gmail connection"}</>}</button></form></div> : <div className="integration-setup"><div className="setup-heading telegram-heading"><MessageCircle size={21} /><div><h3>Connect Telegram</h3><p>Send a message to your Momentum bot to capture a task or ask for a reminder.</p></div></div><form onSubmit={connect}><label className="field"><span>Chat ID or public channel</span><input required value={account} onChange={(event) => setAccount(event.target.value)} placeholder="123456789 or @yourchannel" /></label><ol className="setup-steps"><li><span>1</span>Create a bot with <strong>@BotFather</strong> and copy its token.</li><li><span>2</span>Add <code>TELEGRAM_BOT_TOKEN</code> to your server environment.</li><li><span>3</span>Start a chat with your bot, then save your chat ID here.</li></ol><button className="button button-primary" disabled={saving || !account}>{saving ? <><span className="spinner" />Verifying…</> : <><Send size={16} />Connect Telegram</>}</button></form></div>}
    </Modal>
  );
}
