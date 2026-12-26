import type { ReactNode } from "react";

type SetupShellProps = {
  children: ReactNode;
  footer?: ReactNode;
};

export function SetupShell({ children, footer }: SetupShellProps) {
  return (
    <div className="flex min-h-dvh flex-col bg-background">
      <div className="mx-auto flex w-full max-w-lg flex-1 flex-col">{children}</div>
      {footer ? (
        <div className="border-t border-border bg-background/95 px-4 py-3 backdrop-blur supports-backdrop-filter:bg-background/80">
          <div className="mx-auto flex w-full max-w-lg flex-col gap-2">{footer}</div>
        </div>
      ) : null}
    </div>
  );
}