import { IncomingHttpHeaders } from 'node:http';

export function toWebHeaders(headers: IncomingHttpHeaders): Headers {
  const webHeaders = new Headers();

  for (const [name, value] of Object.entries(headers)) {
    if (Array.isArray(value)) {
      value.forEach((item) => webHeaders.append(name, item));
    } else if (value !== undefined) {
      webHeaders.set(name, value);
    }
  }

  return webHeaders;
}
