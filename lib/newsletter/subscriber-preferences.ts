import { getSupabaseAdmin } from '@/lib/supabase-admin';

export async function recordNewsletterOptOut(email: string, occurredAt: string) {
  const { error } = await getSupabaseAdmin().from('newsletter_subscribers')
    .update({ unsubscribed_at: occurredAt })
    .eq('email', email)
    .is('unsubscribed_at', null)
    .or(`subscribed_at.is.null,subscribed_at.lte.${occurredAt}`);
  if (error) throw new Error('Unable to persist newsletter opt-out');
}

export async function getNewsletterSubscriberState(email: string) {
  const { data, error } = await getSupabaseAdmin().from('newsletter_subscribers')
    .select('unsubscribed_at').eq('email', email).maybeSingle();
  if (error) throw new Error('Unable to verify local newsletter opt-out');
  if (!data) return 'missing';
  return data.unsubscribed_at ? 'opted-out' : 'active';
}

export async function listActiveNewsletterEmails() {
  const supabase = getSupabaseAdmin();
  const emails: string[] = [];
  let after: string | undefined;
  for (;;) {
    const page = supabase.from('newsletter_subscribers').select('email')
      .is('unsubscribed_at', null).order('email').limit(200);
    const { data, error } = await (after === undefined ? page : page.gt('email', after));
    if (error || !data) throw new Error('Unable to load newsletter subscribers');
    if (!data.length) return emails;
    const lastEmail = data[data.length - 1].email;
    if (lastEmail === after) throw new Error('Newsletter subscriber pagination did not advance');
    emails.push(...data.map(({ email }) => email));
    after = lastEmail;
  }
}
