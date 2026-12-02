import React from "react";

type ButtonVariant = "primary" | "secondary" | "danger" | "ghost";

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  isLoading?: boolean;
  fullWidth?: boolean;
}

export const Button: React.FC<ButtonProps> = ({
  variant = "primary",
  isLoading = false,
  fullWidth = false,
  disabled,
  children,
  className = "",
  ...rest
}) => {
  return (
    <button
      type="button"
      disabled={disabled || isLoading}
      data-variant={variant}
      style={{ width: fullWidth ? "100%" : undefined }}
      className={`btn btn--${variant} ${className}`.trim()}
      {...rest}
    >
      {isLoading ? "Loading..." : children}
    </button>
  );
};