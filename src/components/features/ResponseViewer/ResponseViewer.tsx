import { useResponseStore } from '../../../store/responseStore';
import { ResponseBody } from './ResponseBody';
import { ResponseHeaders } from './ResponseHeaders';
import { ResponseMeta } from './ResponseMeta';
import './ResponseViewer.css';

export function ResponseViewer() {
  const response = useResponseStore((state) => state.lastResponse);

  if (!response) {
    return <section className="response-viewer empty">No response yet</section>;
  }

  return (
    <section className="response-viewer">
      <ResponseMeta response={response} />
      <div className="response-content">
        <ResponseBody response={response} />
        <ResponseHeaders headers={response.headers} />
      </div>
    </section>
  );
}
