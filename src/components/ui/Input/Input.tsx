import type { InputHTMLAttributes } from 'react';
import './Input.css';

export function Input(props: InputHTMLAttributes<HTMLInputElement>) {
  return <input className="ui-input" {...props} />;
}
