/**
 * ROT Session Generator
 * Produces a unique ROT Deriv WebSocket Session and channel key for each login.
 */

export function generateUniqueRotSession(loginId?: string, apiToken?: string): {
  rotSessionId: string;
  rotSocketKey: string;
  rotConnectedAt: string;
} {
  const randomSuffix = Math.floor(1000 + Math.random() * 9000);
  const clusterCode = Math.floor(100 + Math.random() * 900);

  let accountTag = 'REAL';
  if (loginId && loginId.trim().length > 0) {
    accountTag = loginId.trim().toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 10);
  } else if (apiToken && apiToken.trim().length > 4) {
    accountTag = apiToken.trim().slice(0, 6).toUpperCase();
  } else {
    accountTag = `CR${Math.floor(100000 + Math.random() * 900000)}`;
  }

  const rotSessionId = `ROT-${accountTag}-${randomSuffix}`;
  const rotSocketKey = `WSS-${clusterCode}-ROT-${Math.random().toString(36).substring(2, 7).toUpperCase()}`;
  const now = new Date();
  const rotConnectedAt = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });

  return {
    rotSessionId,
    rotSocketKey,
    rotConnectedAt,
  };
}
