export type Client = { id: string; client_username: string | null; status: string; starts_at: string | null; expires_at: string | null; created_at: string };
export type Payment = { id: string; subscription_id: string; method: string; reference: string; amount: number | string; currency: string; status: string; created_at: string };
export type Session = { id: string; subscription_id: string; last_seen_at: string; expires_at: string };
export type Dashboard = { provider: { id: string; name: string; slug: string }; clients: Client[]; payments: Payment[]; sessions: Session[] };
export async function dashboardRequest(action: string, fields: Record<string, unknown> = {}) {
  const response = await fetch('/api/provider-dashboard', { method: 'POST', credentials: 'same-origin',
    headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action, ...fields }) });
  const data = await response.json() as Dashboard & { error?: string; ok?: boolean };
  if (!response.ok) throw new Error(data.error || 'Dashboard request failed.');
  return data;
}
