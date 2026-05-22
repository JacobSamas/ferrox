import type { SelectHTMLAttributes } from 'react';
import './Select.css';

export function Select({ className = '', ...props }: SelectHTMLAttributes<HTMLSelectElement>) {
  const classes = ['ui-select', className].filter(Boolean).join(' ');
  return <select className={classes} {...props} />;
}
