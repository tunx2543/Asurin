const apiBaseUrl = (import.meta.env.VITE_API_BASE_URL ?? '').trim().replace(/\/+$/, '');
const configuredWebSocketUrl = (import.meta.env.VITE_WS_URL ?? '').trim();

export function backendUrl(path: string): string {
  return `${apiBaseUrl}${path.startsWith('/') ? path : `/${path}`}`;
}

export function backendWebSocketUrl(path: string): string {
  const url = new URL(configuredWebSocketUrl || apiBaseUrl || window.location.origin, window.location.origin);
  url.protocol = url.protocol === 'https:' || url.protocol === 'wss:' ? 'wss:' : 'ws:';
  const socketPath = path.startsWith('/') ? path : `/${path}`;
  const currentPath = url.pathname.replace(/\/+$/, '');
  if (!currentPath || currentPath === '/') {
    url.pathname = socketPath;
  } else if (!currentPath.endsWith(socketPath)) {
    url.pathname = `${currentPath}${socketPath}`;
  }
  url.search = '';
  url.hash = '';
  return url.toString();
}
