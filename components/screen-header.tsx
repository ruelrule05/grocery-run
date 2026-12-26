type ScreenHeaderProps = {
  title: string;
  description: string;
};

export function ScreenHeader({ title, description }: ScreenHeaderProps) {
  return (
    <header className="space-y-1 border-b border-border px-4 py-4">
      <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
      <p className="text-sm text-muted-foreground leading-relaxed">
        {description}
      </p>
    </header>
  );
}