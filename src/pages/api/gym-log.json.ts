import type { APIRoute } from 'astro';
import { getSecret } from 'astro:env/server';
import { getGymSummary } from '../../data/gym-log';

export const prerender = false;

function unavailable() {
  return Response.json({ error: 'Gym log unavailable' }, {
    status: 503,
    headers: { 'Cache-Control': 'no-store' },
  });
}

export const GET: APIRoute = async () => {
  const spreadsheetId = getSecret('GYM_SHEETS_SPREADSHEET_ID')?.trim();
  const credentialsJson = getSecret('GYM_SHEETS_SERVICE_ACCOUNT_JSON')?.trim();
  if (!spreadsheetId || !credentialsJson) return unavailable();

  try {
    const summary = await getGymSummary(spreadsheetId, credentialsJson);
    return Response.json(summary, {
      headers: {
        'Cache-Control': 'public, max-age=0, must-revalidate',
        'Vercel-CDN-Cache-Control': 'max-age=60',
      },
    });
  } catch {
    console.warn('[gym-log] Google Sheets の来店記録を取得できませんでした。');
    return unavailable();
  }
};
