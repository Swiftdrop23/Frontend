import { useId, useState } from "react";
import type { ChangeEvent, InputHTMLAttributes, ReactNode, SelectHTMLAttributes } from "react";

export type FieldChange = ChangeEvent<HTMLInputElement | HTMLSelectElement>;

type FieldProps = Omit<InputHTMLAttributes<HTMLInputElement>, "onChange"> & {
  label: string;
  error?: string;
  valid?: boolean;
  select?: boolean;
  children?: ReactNode;
  onChange?: (e: FieldChange) => void;
};

/* Eye icon for password fields; a line crosses it while the password is hidden */
const EyeIcon = ({ open }: { open: boolean }) => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Z" />
    <circle cx="12" cy="12" r="3" />
    {!open && <path d="M4 4l16 16" />}
  </svg>
);

export default function Field({ label, error, valid, select, children, ...props }: FieldProps) {
  const errorId = useId();
  const [visible, setVisible] = useState(false);
  const isPassword = !select && props.type === "password";
  const describedBy = [props["aria-describedby"], error ? errorId : null].filter(Boolean).join(" ") || undefined;
  const inputProps = { ...props, "aria-invalid": error ? true : props["aria-invalid"], "aria-describedby": describedBy };
  return (
    <label className={valid && !error ? "field is-valid" : "field"}>
      <span>{label}</span>
      {select ? (
        <select {...(inputProps as unknown as SelectHTMLAttributes<HTMLSelectElement>)}>{children}</select>
      ) : isPassword ? (
        <div className="password-wrap">
          <input {...(inputProps as InputHTMLAttributes<HTMLInputElement>)} type={visible ? "text" : "password"} />
          <button type="button" className="password-eye" onClick={() => setVisible((v) => !v)}
            aria-label={visible ? "Hide password" : "Show password"} aria-pressed={visible} title={visible ? "Hide password" : "Show password"}>
            <EyeIcon open={visible} />
          </button>
        </div>
      ) : (
        <input {...(inputProps as InputHTMLAttributes<HTMLInputElement>)} />
      )}
      {error && <small id={errorId} className="err">{error}</small>}
    </label>
  );
}