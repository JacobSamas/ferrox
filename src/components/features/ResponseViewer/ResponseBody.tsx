import { prettyJson } from '../../../lib/format';
import type { FeroxResponse } from '../../../types/response';
import './ResponseBody.css';

interface ResponseBodyProps {
  response: FeroxResponse;
}

export function ResponseBody({ response }: ResponseBodyProps) {
  return <pre className="response-body">{response.is_json ? prettyJson(response.body) : response.body}</pre>;
}
