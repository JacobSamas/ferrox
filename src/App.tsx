import { Workspace } from './pages/Workspace';
import { useTheme } from './hooks/useTheme';

export default function App() {
  useTheme();
  return <Workspace />;
}
