import React from 'react';
import { clsx } from 'clsx';

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'danger';
  asChild?: boolean;
}

export const Button: React.FC<ButtonProps> = ({ variant = 'primary', className, children, asChild, ...rest }) => {
  const base = 'inline-flex items-center justify-center px-4 py-2 rounded text-sm font-medium focus:outline-none focus:ring disabled:opacity-50 disabled:cursor-not-allowed';
  const styles: Record<string, string> = {
    primary: 'bg-blue-600 text-white hover:bg-blue-700 focus:ring-blue-400',
    secondary: 'bg-gray-200 text-gray-800 hover:bg-gray-300 focus:ring-gray-300',
    danger: 'bg-red-600 text-white hover:bg-red-700 focus:ring-red-400',
  };
  if (asChild && React.isValidElement(children)) {
    const child = children as React.ReactElement<any>;
    const merged = clsx(base, styles[variant], child.props.className, className);
    return React.cloneElement(child, { className: merged });
  }
  return (
    <button className={clsx(base, styles[variant], className)} {...rest}>
      {children}
    </button>
  );
};
