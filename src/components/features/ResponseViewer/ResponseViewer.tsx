import { useState } from 'react';
import { useResponseStore } from '../../../store/responseStore';
import { ResponseBody } from './ResponseBody';
import { ResponseCookies } from './ResponseCookies';
import { ResponseHeaders } from './ResponseHeaders';
import { ResponseMeta } from './ResponseMeta';
import { ResponseRaw } from './ResponseRaw';
import './ResponseViewer.css';

type ResponsePane = 'body' | 'headers' | 'cookies' | 'raw';

export function ResponseViewer() {
  const [activePane, setActivePane] = useState<ResponsePane>('body');
  const response = useResponseStore((state) => state.lastResponse);

  if (!response) {
    return <section className="response-viewer empty">No response yet</section>;
  }

  return (
    <section className="response-viewer">
      <div className="response-meta-row">
        <ResponseMeta response={response} />
        <div className="response-tabs">
          <button
            className={activePane === 'body' ? 'response-tab active' : 'response-tab'}
            onClick={() => setActivePane('body')}
            type="button"
          >
            Body
          </button>
          <button
            className={activePane === 'headers' ? 'response-tab active' : 'response-tab'}
            onClick={() => setActivePane('headers')}
            type="button"
          >
            Headers
          </button>
          <button
            className={activePane === 'cookies' ? 'response-tab active' : 'response-tab'}
            onClick={() => setActivePane('cookies')}
            type="button"
          >
            Cookies
          </button>
          <button
            className={activePane === 'raw' ? 'response-tab active' : 'response-tab'}
            onClick={() => setActivePane('raw')}
            type="button"
          >
            Raw
          </button>
        </div>
      </div>
      <div className="response-content">
        <div className={activePane === 'body' ? 'response-pane active' : 'response-pane'}>
          <ResponseBody response={response} />
        </div>
        <div className={activePane === 'headers' ? 'response-pane active' : 'response-pane'}>
          <ResponseHeaders headers={response.headers} />
        </div>
        <div className={activePane === 'cookies' ? 'response-pane active' : 'response-pane'}>
          <ResponseCookies headers={response.headers} />
        </div>
        <div className={activePane === 'raw' ? 'response-pane active' : 'response-pane'}>
          <ResponseRaw response={response} />
        </div>
      </div>
    </section>
  );
}
