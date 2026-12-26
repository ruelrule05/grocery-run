import type { ReactNode } from "react";

type PlaceholderPanelProps = {
  title: string;
  children: ReactNode;
};

export function PlaceholderPanel({ title, children }: PlaceholderPanelProps) {
  return (
    <section
      className="rounded-xl border border-dashed border-border bg-muted/40 px-4 py-6"
      aria-label={title}
    >
      <h2 className="text-sm font-medium text-foreground">{title}</h2>
      <div className="mt-3 text-sm text-muted-foreground leading-relaxed">
        {children}
      </div>
    </section>
  );
}