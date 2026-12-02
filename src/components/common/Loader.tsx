import React from "react";

export interface LoaderProps {
  label?: string;
  className?: string;
}

export const Loader: React.FC<LoaderProps> = ({
  label = "Loading...",
  className = "",
}) => {
  return (
    <div role="status" aria-live="polite" className={`loader ${className}`.trim()}>
      <span className="loader__spinner" aria-hidden="true" />
      <span className="loader__label">{label}</span>
    </div>
  );
};