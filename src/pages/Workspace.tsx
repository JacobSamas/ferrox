import { EnvironmentBar } from '../components/features/EnvironmentBar/EnvironmentBar';
import { RequestBuilder } from '../components/features/RequestBuilder/RequestBuilder';
import { ResponseViewer } from '../components/features/ResponseViewer/ResponseViewer';
import { MainPanel } from '../components/layout/MainPanel/MainPanel';
import { ResizableSplit } from '../components/layout/ResizableSplit/ResizableSplit';
import { Sidebar } from '../components/layout/Sidebar/Sidebar';
import { StatusBar } from '../components/layout/StatusBar/StatusBar';
import { TabBar } from '../components/layout/TabBar/TabBar';
import './Workspace.css';

export function Workspace() {
  return (
    <main className="workspace">
      <TabBar />
      <div className="workspace-body">
        <ResizableSplit
          sidebar={<Sidebar />}
          main={
            <MainPanel>
              <EnvironmentBar />
              <RequestBuilder />
              <ResponseViewer />
            </MainPanel>
          }
        />
      </div>
      <StatusBar />
    </main>
  );
}
