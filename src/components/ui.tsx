"use client";

import { useEffect, type ReactNode } from "react";
import { Check, X } from "lucide-react";
import type { Priority } from "@/lib/types";

export function MomentumMark({ size = 28 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" fill="none" aria-hidden="true">
      <path d="M16 1.5 19.1 10.3 27.4 6.6 23.7 14.9 32.5 18 23.7 21.1 27.4 29.4 19.1 25.7 16 34.5 12.9 25.7 4.6 29.4 8.3 21.1 -.5 18 8.3 14.9 4.6 6.6 12.9 10.3 16 1.5Z" transform="translate(1 0) scale(.9)" fill="currentColor" />
    </svg>
  );
}

export function Logo({ compact = false }: { compact?: boolean }) {
  return (
    <div className="brand">
      <span className="brand-mark"><MomentumMark size={23} /></span>
      {!compact && <span>momentum<span className="brand-dot">.</span></span>}
    </div>
  );
}

export function ProgressRing({ value, size = 144, stroke = 10, children, color = "var(--lime)" }: { value: number; size?: number; stroke?: number; children?: ReactNode; color?: string }) {
  const radius = (size - stroke) / 2;
  const circumference = radius * 2 * Math.PI;
  const clamped = Math.min(100, Math.max(0, value));
  return (
    <div className="progress-ring" style={{ width: size, height: size }}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} aria-hidden="true">
        <circle cx={size / 2} cy={size / 2} r={radius} fill="none" stroke="rgba(255,255,255,.075)" strokeWidth={stroke} />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={color}
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={circumference - (clamped / 100) * circumference}
          transform={`rotate(-90 ${size / 2} ${size / 2})`}
          className="ring-value"
        />
      </svg>
      <div className="progress-ring-content">{children}</div>
    </div>
  );
}

export function PriorityBadge({ priority }: { priority: Priority }) {
  return <span className={`priority-badge priority-${priority}`}><span />{priority}</span>;
}

export function Toggle({ checked, onChange, label }: { checked: boolean; onChange: (checked: boolean) => void; label: string }) {
  return (
    <button type="button" role="switch" aria-checked={checked} aria-label={label} className={`toggle ${checked ? "is-on" : ""}`} onClick={() => onChange(!checked)}>
      <span>{checked && <Check size={10} strokeWidth={3} />}</span>
    </button>
  );
}

export function Modal({ children, onClose, title, wide = false, className = "" }: { children: ReactNode; onClose: () => void; title: string; wide?: boolean; className?: string }) {
  useEffect(() => {
    const handler = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    document.addEventListener("keydown", handler);
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", handler);
      document.body.style.overflow = previous;
    };
  }, [onClose]);

  return (
    <div className="modal-backdrop" onMouseDown={(event) => event.target === event.currentTarget && onClose()}>
      <section className={`modal ${wide ? "modal-wide" : ""} ${className}`} role="dialog" aria-modal="true" aria-label={title}>
        <div className="modal-header">
          <h2>{title}</h2>
          <button className="icon-button" onClick={onClose} aria-label="Close"><X size={18} /></button>
        </div>
        {children}
      </section>
    </div>
  );
}

export function EmptyState({ icon, title, description, action }: { icon: ReactNode; title: string; description: string; action?: ReactNode }) {
  return (
    <div className="empty-state">
      <div className="empty-icon">{icon}</div>
      <h3>{title}</h3>
      <p>{description}</p>
      {action}
    </div>
  );
}

export function MiniBars({ values, labels }: { values: number[]; labels: string[] }) {
  const max = Math.max(...values, 1);
  return (
    <div className="mini-bars">
      {values.map((value, index) => (
        <div className="mini-bar-column" key={`${labels[index]}-${index}`}>
          <div className="mini-bar-track"><div className={`mini-bar ${index === values.length - 2 ? "is-today" : ""}`} style={{ height: `${Math.max(8, (value / max) * 100)}%` }} /></div>
          <span>{labels[index]}</span>
        </div>
      ))}
    </div>
  );
}
