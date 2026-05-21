import type { ReactNode } from 'react';
import './MainPanel.css';

interface MainPanelProps {
  children: ReactNode;
}

export function MainPanel({ children }: MainPanelProps) {
  return <section className="main-panel">{children}</section>;
}
