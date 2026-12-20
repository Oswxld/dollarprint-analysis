export type ClientSession = { sessionId: string; subscriptionId: string; userId: string };
export async function clientRequest(action: 'login' | 'check' | 'logout', fields: Record<string, string> = {}) {
  const response = await fetch('/api/client-auth', {
    method: 'POST', credentials: 'same-origin', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ action, ...fields })
  });
  const data = await response.json() as { session?: ClientSession; error?: string; ok?: boolean };
  if (!response.ok) throw new Error(data.error || 'Client session could not be verified.');
  return data;
}
export function browserDeviceId() {
  try {
    let id = localStorage.getItem('dp_browser_id');
    if (!id) {
      id = crypto.randomUUID();
      localStorage.setItem('dp_browser_id', id);
    }
    return id;
  } catch { return ''; }
}
