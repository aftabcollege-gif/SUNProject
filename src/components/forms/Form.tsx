"use client";

import { useId, useState, type ReactNode } from "react";
import { FormProvider, useFormContext } from "react-hook-form";
import { cn } from "@/utils/cn";

export { FormProvider };

/* ------------------------------------------------------------------ */
/* Inline SVG icons (no emojis — per SUN Design System)               */
/* ------------------------------------------------------------------ */

function EyeIcon({ open }: { open: boolean }) {
  return open ? (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7Z" />
      <circle cx="12" cy="12" r="3" />
    </svg>
  ) : (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d="M9.9 4.24A9.1 9.1 0 0 1 12 4c6.5 0 10 7 10 7a13.4 13.4 0 0 1-2.16 2.94" />
      <path d="M6.6 6.6A13.4 13.4 0 0 0 2 11s3.5 7 10 7a9.1 9.1 0 0 0 4.34-1.1" />
      <path d="m2 2 20 20" />
      <path d="M9.9 9.9a3 3 0 0 0 4.2 4.2" />
    </svg>
  );
}

function AlertIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <circle cx="12" cy="12" r="10" />
      <line x1="12" y1="8" x2="12" y2="12" />
      <line x1="12" y1="16" x2="12.01" y2="16" />
    </svg>
  );
}

function CheckIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <polyline points="20 6 9 17 4 12" />
    </svg>
  );
}

/* ------------------------------------------------------------------ */
/* Shared helpers                                                      */
/* ------------------------------------------------------------------ */

function useFieldError(name: string): string | undefined {
  const { formState } = useFormContext();
  const err = formState.errors[name];
  return typeof err?.message === "string" ? (err.message as string) : undefined;
}

function Label({ htmlFor, children, required }: { htmlFor: string; children: ReactNode; required?: boolean }) {
  if (!children) return null;
  return (
    <label htmlFor={htmlFor} className="field-label">
      {children}
      {required ? <span className="field-req" aria-hidden="true"> *</span> : null}
    </label>
  );
}

function FieldMessages({ id, hint, error }: { id: string; hint?: string; error?: string }) {
  if (error) {
    return (
      <span id={`${id}-err`} className="field-error" role="alert">
        <AlertIcon />
        {error}
      </span>
    );
  }
  if (hint) {
    return (
      <span id={`${id}-hint`} className="field-hint">
        {hint}
      </span>
    );
  }
  return null;
}

/* ------------------------------------------------------------------ */
/* Text / email / tel / number field                                   */
/* ------------------------------------------------------------------ */

type BaseFieldProps = {
  name: string;
  label?: string;
  hint?: string;
  required?: boolean;
  className?: string;
};

export function TextField({
  name,
  label,
  hint,
  required,
  type = "text",
  placeholder,
  autoComplete,
  inputMode,
  dir,
  className,
}: BaseFieldProps & {
  type?: "text" | "email" | "tel" | "number" | "url";
  placeholder?: string;
  autoComplete?: string;
  inputMode?: "text" | "tel" | "email" | "numeric" | "search" | "url";
  dir?: "rtl" | "ltr";
}) {
  const { register } = useFormContext();
  const error = useFieldError(name);
  const id = useId();
  return (
    <div className={cn("field", className)}>
      <Label htmlFor={id} required={required}>
        {label}
      </Label>
      <input
        id={id}
        type={type}
        placeholder={placeholder}
        autoComplete={autoComplete}
        inputMode={inputMode}
        dir={dir}
        aria-invalid={Boolean(error)}
        aria-describedby={error ? `${id}-err` : hint ? `${id}-hint` : undefined}
        className={cn("input-base", error && "is-invalid")}
        {...register(name)}
      />
      <FieldMessages id={id} hint={hint} error={error} />
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Password field with show/hide                                       */
/* ------------------------------------------------------------------ */

export function PasswordField({
  name,
  label,
  hint,
  required,
  autoComplete,
  placeholder,
  className,
}: BaseFieldProps & { autoComplete?: string; placeholder?: string }) {
  const { register } = useFormContext();
  const error = useFieldError(name);
  const id = useId();
  const [show, setShow] = useState(false);
  return (
    <div className={cn("field", className)}>
      <Label htmlFor={id} required={required}>
        {label}
      </Label>
      <div className="password-wrap">
        <input
          id={id}
          type={show ? "text" : "password"}
          placeholder={placeholder}
          autoComplete={autoComplete}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? `${id}-err` : hint ? `${id}-hint` : undefined}
          className={cn("input-base", error && "is-invalid")}
          {...register(name)}
        />
        <button
          type="button"
          className="password-toggle"
          onClick={() => setShow((s) => !s)}
          aria-label={show ? "پنهان کردن رمز عبور" : "نمایش رمز عبور"}
          aria-pressed={show}
        >
          <EyeIcon open={show} />
        </button>
      </div>
      <FieldMessages id={id} hint={hint} error={error} />
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Textarea                                                            */
/* ------------------------------------------------------------------ */

export function TextAreaField({
  name,
  label,
  hint,
  required,
  placeholder,
  rows = 4,
  className,
}: BaseFieldProps & { placeholder?: string; rows?: number }) {
  const { register } = useFormContext();
  const error = useFieldError(name);
  const id = useId();
  return (
    <div className={cn("field", className)}>
      <Label htmlFor={id} required={required}>
        {label}
      </Label>
      <textarea
        id={id}
        rows={rows}
        placeholder={placeholder}
        aria-invalid={Boolean(error)}
        aria-describedby={error ? `${id}-err` : hint ? `${id}-hint` : undefined}
        className={cn("input-base", "resize-y", error && "is-invalid")}
        {...register(name)}
      />
      <FieldMessages id={id} hint={hint} error={error} />
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Select                                                              */
/* ------------------------------------------------------------------ */

export function SelectField({
  name,
  label,
  hint,
  required,
  options,
  placeholder,
  className,
}: BaseFieldProps & {
  options: Array<{ value: string; label: string }>;
  placeholder?: string;
}) {
  const { register } = useFormContext();
  const error = useFieldError(name);
  const id = useId();
  return (
    <div className={cn("field", className)}>
      <Label htmlFor={id} required={required}>
        {label}
      </Label>
      <select
        id={id}
        aria-invalid={Boolean(error)}
        aria-describedby={error ? `${id}-err` : hint ? `${id}-hint` : undefined}
        className={cn("input-base", error && "is-invalid")}
        defaultValue=""
        {...register(name)}
      >
        {placeholder ? <option value="" disabled>{placeholder}</option> : null}
        {options.map((opt) => (
          <option key={opt.value} value={opt.value}>
            {opt.label}
          </option>
        ))}
      </select>
      <FieldMessages id={id} hint={hint} error={error} />
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Checkbox                                                            */
/* ------------------------------------------------------------------ */

export function CheckboxField({
  name,
  label,
  hint,
  className,
}: BaseFieldProps & { label: string }) {
  const { register } = useFormContext();
  const error = useFieldError(name);
  const id = useId();
  return (
    <div className={cn("field field-inline", className)}>
      <label htmlFor={id} className="checkbox-row">
        <input
          id={id}
          type="checkbox"
          className="checkbox-base"
          aria-invalid={Boolean(error)}
          {...register(name)}
        />
        <span className="checkbox-label">{label}</span>
      </label>
      <FieldMessages id={id} hint={hint} error={error} />
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Submit button with loading state                                    */
/* ------------------------------------------------------------------ */

export function SubmitButton({
  children,
  loading = false,
  className,
  variant = "primary",
}: {
  children: ReactNode;
  loading?: boolean;
  className?: string;
  variant?: "primary" | "secondary" | "ghost";
}) {
  const variantClass =
    variant === "secondary" ? "btn-secondary" : variant === "ghost" ? "btn-ghost" : "btn-primary";
  return (
    <button
      type="submit"
      className={cn(variantClass, "cursor-pointer", className)}
      disabled={loading}
      aria-busy={loading}
    >
      {loading ? <span className="spinner" aria-hidden="true" /> : null}
      <span>{children}</span>
    </button>
  );
}

/* ------------------------------------------------------------------ */
/* Banners                                                             */
/* ------------------------------------------------------------------ */

export function FormError({ message }: { message: string | null }) {
  if (!message) return null;
  return (
    <div className="form-banner form-banner--error" role="alert" aria-live="assertive">
      <AlertIcon />
      <span>{message}</span>
    </div>
  );
}

export function FormSuccess({ message }: { message: string | null }) {
  if (!message) return null;
  return (
    <div className="form-banner form-banner--success" role="status" aria-live="polite">
      <CheckIcon />
      <span>{message}</span>
    </div>
  );
}
