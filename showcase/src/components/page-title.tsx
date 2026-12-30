export function PageTitle({ title, children, actions }: { title: string; children?: React.ReactNode; actions?: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-5 pt-10 pb-8 md:flex-row md:items-end md:justify-between">
      <div><h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">{title}</h1>{children ? <div className="mt-3 max-w-[68ch] text-muted-foreground">{children}</div> : null}</div>
      {actions ? <div className="flex shrink-0 flex-wrap gap-2">{actions}</div> : null}
    </div>
  );
}
