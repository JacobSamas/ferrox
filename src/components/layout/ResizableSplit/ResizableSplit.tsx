import type { ReactNode } from 'react';
import './ResizableSplit.css';

interface ResizableSplitProps {
  sidebar: ReactNode;
  main: ReactNode;
}

export function ResizableSplit({ sidebar, main }: ResizableSplitProps) {
  return (
    <div className="split">
      {sidebar}
      {main}
    </div>
  );
}
