import Link from "next/link";
import type { ButtonHTMLAttributes, ReactNode } from "react";

const variants = {
  primary: "bg-accent text-white hover:bg-[#0c5c46]",
  secondary: "border border-line bg-paper text-ink hover:border-ink/20",
  ghost: "text-muted hover:bg-black/5 hover:text-ink",
  danger: "text-busy hover:bg-busy-soft",
} as const;

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  href?: string;
  variant?: keyof typeof variants;
};

export function Button({
  href,
  variant = "primary",
  className = "",
  children,
  type = "button",
  ...props
}: ButtonProps) {
  const classes = `inline-flex items-center justify-center gap-2 rounded-full px-4 py-2 text-sm font-medium transition disabled:cursor-not-allowed disabled:opacity-50 ${variants[variant]} ${className}`;
  if (href) {
    return (
      <Link href={href} className={classes}>
        {children}
      </Link>
    );
  }
  return (
    <button type={type} className={classes} {...props}>
      {children}
    </button>
  );
}

export const controlClass =
  "w-full rounded-xl border border-line bg-white px-3 py-2.5 text-ink outline-none transition placeholder:text-faint focus:border-accent";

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
    <label className="block">
      <span className="mb-1.5 block text-sm text-ink">{label}</span>
      {children}
      {hint ? <span className="mt-1.5 block text-sm leading-relaxed text-muted">{hint}</span> : null}
    </label>
  );
}

export function Badge({
  tone = "neutral",
  children,
}: {
  tone?: "ok" | "warn" | "busy" | "neutral";
  children: ReactNode;
}) {
  const tones = {
    ok: "bg-accent-soft text-accent",
    warn: "bg-warn-soft text-warn",
    busy: "bg-busy-soft text-busy",
    neutral: "bg-bg text-muted",
  };
  return (
    <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-medium ${tones[tone]}`}>
      {children}
    </span>
  );
}

export function Card({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <section className={`rounded-2xl border border-line bg-paper p-5 shadow-card ${className}`}>{children}</section>;
}
