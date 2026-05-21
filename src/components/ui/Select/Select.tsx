import type { SelectHTMLAttributes } from 'react';
import './Select.css';

export function Select(props: SelectHTMLAttributes<HTMLSelectElement>) {
  return <select className="ui-select" {...props} />;
}
