import type { ButtonHTMLAttributes, ReactNode } from 'react';
import styles from './Button.module.css';

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'default' | 'primary';
  icon?: ReactNode;
}

export function Button({ variant = 'default', icon, children, className = '', ...props }: ButtonProps) {
  const classes = [styles.button, variant === 'primary' ? styles.primary : '', className]
    .filter(Boolean)
    .join(' ');
  return (
    <button className={classes} {...props}>
      {icon}
      {children}
    </button>
  );
}
