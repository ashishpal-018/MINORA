import type { ReactNode } from "react";

export function Panel({
  title,
  subtitle,
  action,
  children,
  className = "",
}: {
  title: string;
  subtitle?: string;
  action?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section className={`panel ${className}`}>
      <div className="panel-heading">
        <div>
          <h2>{title}</h2>
          {subtitle && <p>{subtitle}</p>}
        </div>
        {action}
      </div>
      {children}
    </section>
  );
}

export function EmptyState({ title, message }: { title: string; message: string }) {
  return (
    <div className="empty-state">
      <span className="empty-symbol">◎</span>
      <strong>{title}</strong>
      <p>{message}</p>
    </div>
  );
}

export function ErrorNotice({ message }: { message: string }) {
  return <div className="notice error-notice" role="alert">{message}</div>;
}

export function SuccessNotice({ message }: { message: string }) {
  return <div className="notice success-notice" role="status">{message}</div>;
}

export function Loading({ label = "Loading workspace…" }: { label?: string }) {
  return <div className="loading"><span className="spinner" />{label}</div>;
}
