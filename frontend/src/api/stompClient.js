/**
 * Lightweight zero-dependency STOMP 1.2 over WebSocket client for real-time team updates.
 */
function getWebSocketUrl() {
  if (typeof window === 'undefined') return 'ws://localhost:8081/ws';
  if (import.meta.env && import.meta.env.VITE_WS_URL) {
    return import.meta.env.VITE_WS_URL;
  }
  const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
  if (window.location.port === '8081' || window.location.port === '') {
    return `${protocol}//${window.location.host}/ws`;
  }
  return `${protocol}//${window.location.hostname}:8081/ws`;
}

export function subscribeToTeamEvents(teamId, onEvent, onStatusChange) {
  if (!teamId || typeof WebSocket === 'undefined') {
    return () => {};
  }

  let ws = null;
  let closed = false;
  let buffer = '';

  const buildFrame = (command, headers = {}, body = '') => {
    const headerLines = Object.entries(headers).map(([k, v]) => `${k}:${v}`);
    return `${command}\n${headerLines.join('\n')}\n\n${body}\0`;
  };

  try {
    ws = new WebSocket(getWebSocketUrl());

    ws.onopen = () => {
      if (closed) {
        ws.close();
        return;
      }
      ws.send(buildFrame('CONNECT', {
        'accept-version': '1.2,1.1',
        'heart-beat': '0,0'
      }));
    };

    ws.onmessage = (event) => {
      buffer += typeof event.data === 'string' ? event.data : '';
      const frames = buffer.split('\0');
      buffer = frames.pop() || '';

      for (const raw of frames) {
        const trimmed = raw.replace(/^\n+/, '');
        if (!trimmed) continue;
        const lines = trimmed.split('\n');
        const command = lines[0]?.trim();

        if (command === 'CONNECTED') {
          if (onStatusChange) onStatusChange(true);
          ws.send(buildFrame('SUBSCRIBE', {
            id: `sub-team-${teamId}`,
            destination: `/topic/teams/${teamId}`
          }));
        } else if (command === 'MESSAGE') {
          const emptyLineIdx = trimmed.indexOf('\n\n');
          if (emptyLineIdx !== -1) {
            const body = trimmed.slice(emptyLineIdx + 2).trim();
            try {
              const parsed = JSON.parse(body);
              if (onEvent) onEvent(parsed);
            } catch {
              // ignore malformed payload
            }
          }
        }
      }
    };

    ws.onclose = () => {
      if (onStatusChange) onStatusChange(false);
    };

    ws.onerror = () => {
      if (onStatusChange) onStatusChange(false);
    };
  } catch {
    if (onStatusChange) onStatusChange(false);
  }

  return () => {
    closed = true;
    if (ws && (ws.readyState === WebSocket.OPEN || ws.readyState === WebSocket.CONNECTING)) {
      try {
        if (ws.readyState === WebSocket.OPEN) {
          ws.send(buildFrame('DISCONNECT', {}));
        }
        ws.close();
      } catch {
        // ignore close errors
      }
    }
  };
}
