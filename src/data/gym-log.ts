import { sign } from 'node:crypto';

export type GymSummary = {
  totalVisits: number;
  firstVisitAt: string | null;
  latestVisitAt: string | null;
  stores: { name: string; visits: number }[];
};

const storeOrder = new Intl.Collator('ja');

export function summarizeGymRows([header = [], ...rows]: unknown[][]): GymSummary {
  const idColumn = header.indexOf('id');
  const entryColumn = header.indexOf('entry_at');
  const stayColumn = header.indexOf('stay_minutes');
  const storeColumn = header.indexOf('shop_name');

  if (idColumn < 0 || entryColumn < 0 || stayColumn < 0 || storeColumn < 0) {
    throw new Error('来店記録に id、entry_at、stay_minutes、shop_name の列が必要です。');
  }

  const uniqueVisits = new Map<string, { entry: number; store: string; isShortVisit: boolean }>();
  for (const row of rows) {
    const id = String(row[idColumn] ?? '').trim();
    const entry = Date.parse(String(row[entryColumn] ?? ''));
    if (!id || !Number.isFinite(entry)) continue;

    const store = String(row[storeColumn] ?? '').trim() || '店舗名不明';
    const stay = String(row[stayColumn] ?? '').trim();
    const minutes = stay === '' ? NaN : Number(stay);
    const isShortVisit = Number.isFinite(minutes) && minutes <= 5;
    uniqueVisits.set(id, { entry, store, isShortVisit });
  }

  const storeCounts = new Map<string, number>();
  let totalVisits = 0;
  let firstEntry = Infinity;
  let latestEntry = -Infinity;
  for (const { entry, store, isShortVisit } of uniqueVisits.values()) {
    if (isShortVisit) continue;

    storeCounts.set(store, (storeCounts.get(store) ?? 0) + 1);
    totalVisits += 1;
    firstEntry = Math.min(firstEntry, entry);
    latestEntry = Math.max(latestEntry, entry);
  }

  const stores = Array.from(storeCounts, ([name, visits]) => ({ name, visits }));
  stores.sort((a, b) => b.visits - a.visits || storeOrder.compare(a.name, b.name));

  return {
    totalVisits,
    firstVisitAt: totalVisits ? new Date(firstEntry).toISOString() : null,
    latestVisitAt: totalVisits ? new Date(latestEntry).toISOString() : null,
    stores,
  };
}

const tokenUrl = 'https://oauth2.googleapis.com/token';

async function getSheetsToken(credentialsJson: string): Promise<string> {
  const { client_email, private_key } = JSON.parse(credentialsJson);
  if (typeof client_email !== 'string' || typeof private_key !== 'string') {
    throw new Error('Google サービスアカウントの JSON が不正です。');
  }

  const issuedAt = Math.floor(Date.now() / 1000);
  const header = Buffer.from(JSON.stringify({ alg: 'RS256', typ: 'JWT' })).toString('base64url');
  const claims = Buffer.from(JSON.stringify({
    iss: client_email,
    scope: 'https://www.googleapis.com/auth/spreadsheets.readonly',
    aud: tokenUrl,
    iat: issuedAt,
    exp: issuedAt + 300,
  })).toString('base64url');
  const payload = `${header}.${claims}`;
  const signature = sign('RSA-SHA256', Buffer.from(payload), private_key).toString('base64url');
  const response = await fetch(tokenUrl, {
    method: 'POST',
    body: new URLSearchParams({
      grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer',
      assertion: `${payload}.${signature}`,
    }),
    signal: AbortSignal.timeout(5000),
  });
  if (!response.ok) throw new Error(`Google OAuth HTTP ${response.status}`);

  const { access_token } = await response.json();
  if (typeof access_token !== 'string' || !access_token) {
    throw new Error('Google OAuth の応答にアクセストークンがありません。');
  }
  return access_token;
}

async function readGymRows(spreadsheetId: string, token: string): Promise<unknown[][]> {
  const url = new URL(`https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(spreadsheetId)}/values:batchGet`);
  url.searchParams.append('ranges', "'来店記録'!A:B");
  url.searchParams.append('ranges', "'来店記録'!D:D");
  url.searchParams.append('ranges', "'来店記録'!G:G");
  url.searchParams.set('valueRenderOption', 'UNFORMATTED_VALUE');

  const response = await fetch(url, {
    headers: { Authorization: `Bearer ${token}` },
    signal: AbortSignal.timeout(5000),
  });
  if (!response.ok) throw new Error(`Google Sheets HTTP ${response.status}`);

  // All ranges start on row 1. Sheets may omit trailing empty rows in each range.
  const { valueRanges: [entries, stays, shops] } = await response.json() as {
    valueRanges: { values?: unknown[][] }[];
  };
  return (entries?.values ?? []).map(([id, entry], index) => [
    id,
    entry,
    stays?.values?.[index]?.[0],
    shops?.values?.[index]?.[0],
  ]);
}

export async function getGymSummary(spreadsheetId: string, credentialsJson: string): Promise<GymSummary> {
  const token = await getSheetsToken(credentialsJson);
  return summarizeGymRows(await readGymRows(spreadsheetId, token));
}
