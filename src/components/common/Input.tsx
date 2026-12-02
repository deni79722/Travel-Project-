import React, { useId } from "react";

export interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
  helperText?: string;
}

export const Input: React.FC<InputProps> = ({
  label,
  error,
  helperText,
  id,
  className = "",
  ...rest
}) => {
  const generatedId = useId();
  const inputId = id ?? generatedId;

  return (
    <div className={`field ${error ? "field--error" : ""} ${className}`.trim()}>
      {label && <label htmlFor={inputId}>{label}</label>}
      <input
        id={inputId}
        aria-invalid={Boolean(error)}
        className="field__input"
        {...rest}
      />
      {error ? (
        <span role="alert" className="field__error">
          {error}
        </span>
      ) : helperText ? (
        <span className="field__helper">{helperText}</span>
      ) : null}
    </div>
  );
};