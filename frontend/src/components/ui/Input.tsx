/* Copyright (c) 2026 Hemang Parmar */
import { forwardRef, InputHTMLAttributes, TextareaHTMLAttributes, SelectHTMLAttributes } from "react";
import { cn } from "../../lib/cn";

interface BaseProps {
  label?: string;
  hint?: string;
  error?: string;
}

type InputProps = InputHTMLAttributes<HTMLInputElement> & BaseProps;

const base =
  "w-full rounded-xl border bg-white dark:bg-navy-800 text-navy-900 dark:text-white placeholder:text-navy-400 dark:placeholder:text-navy-500 focus-ring transition-colors";
const ok = "border-navy-200 dark:border-navy-700 focus:border-accent-500";
const bad = "border-danger focus:border-danger";

function Field({
  label,
  hint,
  error,
  children
}: BaseProps & { children: React.ReactNode }) {
  return (
    <div className="space-y-1.5">
      {label && (
        <label className="text-xs font-semibold text-navy-700 dark:text-navy-200">{label}</label>
      )}
      {children}
      {error ? (
        <p className="text-xs text-danger">{error}</p>
      ) : hint ? (
        <p className="text-xs text-navy-400 dark:text-navy-500">{hint}</p>
      ) : null}
    </div>
  );
}

export const Input = forwardRef<HTMLInputElement, InputProps>(
  ({ label, hint, error, className, ...rest }, ref) => (
    <Field label={label} hint={hint} error={error}>
      <input
        ref={ref}
        className={cn(base, error ? bad : ok, "h-10 px-3 text-sm", className)}
        {...rest}
      />
    </Field>
  )
);
Input.displayName = "Input";

type TextAreaProps = TextareaHTMLAttributes<HTMLTextAreaElement> & BaseProps;
export const TextArea = forwardRef<HTMLTextAreaElement, TextAreaProps>(
  ({ label, hint, error, className, rows = 4, ...rest }, ref) => (
    <Field label={label} hint={hint} error={error}>
      <textarea
        ref={ref}
        rows={rows}
        className={cn(base, error ? bad : ok, "px-3 py-2 text-sm resize-y", className)}
        {...rest}
      />
    </Field>
  )
);
TextArea.displayName = "TextArea";

type SelectProps = SelectHTMLAttributes<HTMLSelectElement> & BaseProps;
export const Select = forwardRef<HTMLSelectElement, SelectProps>(
  ({ label, hint, error, className, children, ...rest }, ref) => (
    <Field label={label} hint={hint} error={error}>
      <select
        ref={ref}
        className={cn(base, error ? bad : ok, "h-10 px-3 text-sm", className)}
        {...rest}
      >
        {children}
      </select>
    </Field>
  )
);
Select.displayName = "Select";
