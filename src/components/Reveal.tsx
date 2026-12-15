import type { ReactNode } from "react";
import { useReveal } from "../lib/hooks";

export function Reveal({
  children,
  delay = 0,
  className = "",
  as: Tag = "div",
  threshold,
}: {
  children: ReactNode;
  delay?: number;
  className?: string;
  as?: "div" | "section" | "li" | "header" | "article";
  threshold?: number;
}) {
  const { ref, shown } = useReveal<HTMLDivElement>(threshold);
  return (
    <Tag
      ref={ref as never}
      className={`rv ${shown ? "in" : ""} ${className}`}
      style={{ transitionDelay: `${delay}ms` }}
    >
      {children}
    </Tag>
  );
}
