import type { KeyValue } from '../../../types/common';
import './ResponseCookies.css';

interface ResponseCookiesProps {
  headers: KeyValue[];
}

interface ResponseCookie {
  name: string;
  value: string;
  attributes: string[];
}

export function ResponseCookies({ headers }: ResponseCookiesProps) {
  const cookies = headers.flatMap((header) =>
    header.key.toLowerCase() === 'set-cookie' ? [parseSetCookie(header.value)] : [],
  );

  return (
    <div className="response-cookies">
      <div className="response-cookies-toolbar">
        <span>{cookies.length === 1 ? '1 cookie' : `${cookies.length} cookies`}</span>
      </div>
      {cookies.map((cookie, index) => (
        <div className="response-cookie" key={`${cookie.name}-${index}`}>
          <div className="response-cookie-main">
            <span>{cookie.name}</span>
            <code>{cookie.value}</code>
          </div>
          {cookie.attributes.length > 0 ? (
            <div className="response-cookie-attributes">
              {cookie.attributes.map((attribute) => (
                <span key={attribute}>{attribute}</span>
              ))}
            </div>
          ) : null}
        </div>
      ))}
      {cookies.length === 0 ? <span className="response-cookies-empty">No response cookies</span> : null}
    </div>
  );
}

function parseSetCookie(value: string): ResponseCookie {
  const [pair = '', ...attributes] = value.split(';').map((part) => part.trim()).filter(Boolean);
  const separatorIndex = pair.indexOf('=');
  if (separatorIndex === -1) {
    return {
      name: pair || 'Set-Cookie',
      value: '',
      attributes,
    };
  }

  return {
    name: pair.slice(0, separatorIndex),
    value: pair.slice(separatorIndex + 1),
    attributes,
  };
}
