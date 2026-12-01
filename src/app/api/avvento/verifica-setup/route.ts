import { createClient } from '@supabase/supabase-js';
import { randomUUID, timingSafeEqual } from 'node:crypto';
import { EDITION } from '@/lib/avvento/calendar';
import { db, json, registrationEnabled } from '@/lib/avvento/server';

export const dynamic = 'force-dynamic';
export const maxDuration = 40;

// One-time commissioning check. Remove this route after the deployment has been tested.
export async function POST(request: Request) {
  const secret = process.env.AVVENTO_SETUP_TOKEN;
  const actual = Buffer.from(request.headers.get('authorization') || '');
  const expected = Buffer.from(`Bearer ${secret || ''}`);
  if (!secret || registrationEnabled() || actual.length !== expected.length || !timingSafeEqual(actual, expected)) {
    return json({ error: 'Non disponibile.' }, 404);
  }
  const email = `fvl-test-${randomUUID()}@example.com`;
  const admin = db();
  const auth = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const checks: Record<string, unknown> = {};
  let id: string | undefined;
  try {
    const issued = await admin.auth.admin.generateLink({ type: 'magiclink', email });
    id = issued.data?.user?.id;
    if (issued.error || !id || !issued.data.properties?.email_otp) throw new Error('otpIssue');
    checks.otpIssue = true;
    const verified = await auth.auth.verifyOtp({ email, token: issued.data.properties.email_otp, type: 'email' });
    if (verified.error || !verified.data.session || verified.data.user?.id !== id || !verified.data.user.email_confirmed_at) {
      throw new Error('otpVerify');
    }
    checks.otpVerify = true;
    const session = await auth.auth.getUser(verified.data.session.access_token);
    if (session.data.user?.id !== id) throw new Error('session');
    checks.session = true;
    const ssl = await auth.from('avvento_participants').select('ticket_id').limit(1);
    if (!ssl.error) throw new Error('directAccessDenied');
    checks.directAccessDenied = true;
    const profile = await admin.from('avvento_participants').insert({ user_id: id, edition: EDITION,
      name: 'Verifica tecnica', privacy_version: '2026-12-01-v1', reminders: false, news: false }).select('ticket_id').single();
    if (profile.error || !profile.data?.ticket_id) throw new Error('ticket');
    checks.ticket = true;
    const headers = { Authorization: `Bearer ${process.env.RESEND_API_KEY}`, 'Content-Type': 'application/json' };
    const usage = await fetch('https://api.resend.com/usage', { headers, signal: AbortSignal.timeout(6000) });
    const limits = usage.ok ? (await usage.json()).emails : null;
    checks.usage = { status: usage.status, dailyLimit: limits?.daily?.limit, dailyUsed: limits?.daily?.used, monthlyLimit: limits?.monthly?.limit, monthlyUsed: limits?.monthly?.used };
    // The test recipient is Resend's simulator. Neither the identity nor the OTP is sent.
    const simulated = await fetch('https://api.resend.com/emails', { method: 'POST', headers, signal: AbortSignal.timeout(8000), body: JSON.stringify({
      from: process.env.NOTIFICA_FROM, to: ['delivered@resend.dev'], subject: 'Verifica del mittente Pride Express',
      text: 'Verifica tecnica L’Avvento sui binari. Destinatario simulato, nessun invio al pubblico.',
      html: '<p>Verifica tecnica L’Avvento sui binari.</p>',
    }) });
    checks.resend = { status: simulated.status, accepted: simulated.ok };
  } catch (error) {
    const label = error instanceof Error ? error.message : '';
    checks.failed = ['otpIssue','otpVerify','session','directAccessDenied','ticket'].includes(label) ? label : 'integration';
  } finally {
    if (id) {
      const cleared = await admin.auth.admin.deleteUser(id);
      checks.testAccountRemoved = !cleared.error;
    }
  }
  return json(checks);
}
