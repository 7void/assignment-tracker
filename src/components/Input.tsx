import React from 'react';
import { clsx } from 'clsx';

interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
}

export const Input: React.FC<InputProps> = ({ label, className, type, ...rest }) => {
  // Prevent controlled value/defaultValue on file inputs, which can break file selection
  const { value, defaultValue, ...other } = rest as any;
  const safeProps = type === 'file' ? other : rest;

  return (
    <label className="flex flex-col gap-1 text-sm font-medium text-gray-700">
      {label && <span>{label}</span>}
      <input
        type={type}
        className={clsx(
          'border rounded px-3 py-2 focus:outline-none focus:ring focus:ring-blue-300 text-sm',
          className
        )}
        {...safeProps}
      />
    </label>
  );
};
