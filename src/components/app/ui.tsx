import type { UseQueryResult } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import type { ReactNode } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { Skeleton } from "@/components/ui/skeleton";
import { useLang } from "@/lib/i18n";
import { cn } from "@/lib/utils";

export function LangToggle({ className }: { className?: string }) {
  const { lang, setLang } = useLang();
  return (
    <Button
      variant="outline"
      className={cn(
        "h-11 rounded-full border-input bg-card px-4 text-base font-semibold",
        className,
      )}
      onClick={() => setLang(lang === "en" ? "hi" : "en")}
      aria-label={lang === "en" ? "हिंदी में बदलें" : "Switch to English"}
    >
      {lang === "en" ? "हिंदी" : "English"}
    </Button>
  );
}

export function PageHeader({ title, action }: { title: string; action?: ReactNode }) {
  return (
    <header className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 pt-5 pb-4">
      <h1 className="truncate text-2xl font-bold tracking-tight">{title}</h1>
      <div className="shrink-0">{action ?? <LangToggle />}</div>
    </header>
  );
}

export function Panel({ className, children }: { className?: string; children: ReactNode }) {
  return (
    <section className={cn("rounded-2xl border bg-card p-4 shadow-card", className)}>
      {children}
    </section>
  );
}

export function SectionTitle({ children, action }: { children: ReactNode; action?: ReactNode }) {
  return (
    <div className="mb-3 grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2">
      <h2 className="text-lg font-bold">{children}</h2>
      {action}
    </div>
  );
}

export function EmptyState({
  icon,
  title,
  text,
  action,
}: {
  icon: ReactNode;
  title?: string;
  text: string;
  action?: ReactNode;
}) {
  return (
    <div className="flex flex-col items-center gap-2 rounded-xl bg-muted px-4 py-6 text-center">
      <div className="flex size-12 items-center justify-center rounded-full bg-secondary text-secondary-foreground [&_svg]:size-6">
        {icon}
      </div>
      {title && <p className="text-lg font-semibold">{title}</p>}
      <p className="max-w-xs text-muted-foreground">{text}</p>
      {action && <div className="mt-2">{action}</div>}
    </div>
  );
}

export function Field({
  label,
  hint,
  children,
}: {
  label: string;
  hint?: string;
  children: ReactNode;
}) {
  return (
    <div className="grid gap-1.5">
      <Label className="text-base font-semibold">{label}</Label>
      {children}
      {hint && <p className="text-sm text-muted-foreground">{hint}</p>}
    </div>
  );
}

export function BigInput({ className, ...props }: React.ComponentProps<typeof Input>) {
  return (
    <Input
      className={cn("h-12 rounded-xl bg-card px-4 text-lg md:text-lg", className)}
      {...props}
    />
  );
}

export type ChipOption = { value: string; label: string; icon?: string };

export function Chips({
  options,
  value,
  onChange,
  label,
}: {
  options: ChipOption[];
  value: string;
  onChange: (v: string) => void;
  label: string;
}) {
  return (
    <div role="radiogroup" aria-label={label} className="flex flex-wrap gap-2">
      {options.map((o) => {
        const active = o.value === value;
        return (
          <button
            key={o.value}
            type="button"
            role="radio"
            aria-checked={active}
            onClick={() => onChange(o.value)}
            className={cn(
              "min-h-12 rounded-xl border-2 px-3.5 py-2 text-base font-medium transition-colors focus-visible:outline-hidden focus-visible:ring-3 focus-visible:ring-ring/60",
              active
                ? "border-primary bg-primary text-primary-foreground"
                : "border-border bg-card text-foreground hover:bg-accent",
            )}
          >
            {o.icon && <span className="mr-1.5">{o.icon}</span>}
            {o.label}
          </button>
        );
      })}
    </div>
  );
}

export function FormSheet({
  open,
  onOpenChange,
  title,
  description,
  children,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description?: string;
  children: ReactNode;
}) {
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side="bottom"
        className="mx-auto max-h-[92dvh] max-w-lg overflow-y-auto rounded-t-3xl px-4 pb-6"
      >
        <SheetHeader className="text-left">
          <SheetTitle className="text-xl">{title}</SheetTitle>
          <SheetDescription className={description ? "text-base" : "sr-only"}>
            {description ?? title}
          </SheetDescription>
        </SheetHeader>
        <div className="mt-4 grid gap-4">{children}</div>
      </SheetContent>
    </Sheet>
  );
}

function isSecondStepError(error: unknown): boolean {
  return error instanceof Error && error.message.includes("SECOND_STEP_REQUIRED");
}

export function ErrorNote({ error, onRetry }: { error: unknown; onRetry?: () => void }) {
  const { t } = useLang();
  const needsCode = isSecondStepError(error);
  return (
    <div role="alert" className="grid gap-3 rounded-xl border-2 border-destructive/40 bg-card p-4">
      <p className="font-medium">{needsCode ? t("errorVerify") : t("errorGeneric")}</p>
      {needsCode ? (
        <Button asChild size="touch">
          <Link to="/verify">{t("verifyAgain")}</Link>
        </Button>
      ) : (
        onRetry && (
          <Button size="touch" variant="outline" onClick={onRetry}>
            {t("retry")}
          </Button>
        )
      )}
    </div>
  );
}

/** Shows a private query where its data appears: loading, a readable error, or the content. */
export function Load<TData>({
  query,
  children,
  rows = 3,
}: {
  query: UseQueryResult<TData>;
  children: (data: TData) => ReactNode;
  rows?: number;
}) {
  const { t } = useLang();
  if (query.data !== undefined) return <>{children(query.data)}</>;
  if (query.isError) return <ErrorNote error={query.error} onRetry={() => void query.refetch()} />;
  return (
    <div className="grid gap-3" aria-busy="true" aria-label={t("loading")}>
      {Array.from({ length: rows }, (_, i) => (
        <Skeleton key={i} className="h-16 rounded-xl" />
      ))}
    </div>
  );
}

export function ProgressBar({
  value,
  tone = "primary",
}: {
  value: number;
  tone?: "primary" | "success";
}) {
  const pct = Math.max(0, Math.min(100, Math.round(value)));
  return (
    <div
      role="progressbar"
      aria-valuenow={pct}
      aria-valuemin={0}
      aria-valuemax={100}
      className="h-3 w-full overflow-hidden rounded-full bg-muted"
    >
      <div
        className={cn("h-full rounded-full", tone === "success" ? "bg-success" : "bg-primary")}
        style={{ width: `${pct}%` }}
      />
    </div>
  );
}
