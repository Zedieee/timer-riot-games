import { NextResponse } from 'next/server';
import { getSupabaseAdmin, isSupabaseAdminConfigured } from '@/lib/supabase-admin';
import {
  NewsletterContactSuppressedError, subscribeResendContact, unsubscribeResendContact,
} from '@/lib/newsletter/resend-client';
import { recordNewsletterOptOut } from '@/lib/newsletter/subscriber-preferences';

import { limitPublicRequest } from '@/lib/public-rate-limit';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export async function POST(request: Request) {
  try {
    const body = await request.json().catch(() => null);
    const email = body?.email;

    if (!email || typeof email !== 'string') {
      return NextResponse.json({ error: 'Email is required' }, { status: 400 });
    }

    const trimmedEmail = email.trim().toLowerCase();

    if (!EMAIL_REGEX.test(trimmedEmail) || trimmedEmail.length > 254 || trimmedEmail.length < 5) {
      return NextResponse.json({ error: 'Invalid email format' }, { status: 400 });
    }

    const limited = await limitPublicRequest(request, 'newsletter');
    if (limited) return limited;

    if (!isSupabaseAdminConfigured()) {
      return NextResponse.json(
        { error: 'Newsletter database is not configured.' },
        { status: 500 }
      );
    }

    const supabase = getSupabaseAdmin();

    const { data: existing, error: selectError } = await supabase
      .from('newsletter_subscribers')
      .select('email, unsubscribed_at')
      .eq('email', trimmedEmail)
      .maybeSingle();

    if (selectError) {
      console.error('Supabase select error (newsletter_subscribers):', selectError);

      if (selectError.code === '42P01' || selectError.message?.includes('does not exist')) {
        return NextResponse.json(
          {
            error:
              'Newsletter database table is not set up yet. Please run supabase-newsletter-setup.sql in Supabase.',
          },
          { status: 500 }
        );
      }

      return NextResponse.json(
        { error: 'Failed to check existing subscription. Please try again.' },
        { status: 500 }
      );
    }

    if (existing && !existing.unsubscribed_at) {
      return NextResponse.json({ error: 'Email already subscribed' }, { status: 400 });
    }

    const subscribedAt = new Date().toISOString();
    if (existing?.unsubscribed_at) {
      const { data: reactivated, error: updateError } = await supabase
        .from('newsletter_subscribers')
        .update({
          unsubscribed_at: null,
          subscribed_at: subscribedAt,
          source: 'homepage',
        })
        .eq('email', trimmedEmail)
        .eq('unsubscribed_at', existing.unsubscribed_at)
        .select('email')
        .maybeSingle();

      if (updateError) {
        console.error('Supabase re-subscribe error:', updateError);
        return NextResponse.json(
          { error: 'Failed to re-subscribe. Please try again.' },
          { status: 500 }
        );
      }
      if (!reactivated) return NextResponse.json({ error: 'Subscription changed. Please try again.' }, { status: 409 });
    } else {
      const { error: insertError } = await supabase.from('newsletter_subscribers').insert([
        {
          email: trimmedEmail,
          subscribed_at: subscribedAt,
          source: 'homepage',
        },
      ]);

      if (insertError) {
        console.error('Supabase insert error (newsletter_subscribers):', insertError);

        if (insertError.code === '23505') {
          return NextResponse.json({ error: 'Email already subscribed' }, { status: 400 });
        }

        if (insertError.code === '42P01' || insertError.message?.includes('does not exist')) {
          return NextResponse.json(
            {
              error:
                'Newsletter database table is not set up yet. Please run supabase-newsletter-setup.sql in Supabase.',
            },
            { status: 500 }
          );
        }

        return NextResponse.json(
          { error: 'Failed to subscribe. Please try again.', code: insertError.code },
          { status: 500 }
        );
      }
    }

    let resendSynced = true;
    try {
      await subscribeResendContact(trimmedEmail);
      const { data: active, error: checkError } = await supabase.from('newsletter_subscribers')
        .select('email')
        .eq('email', trimmedEmail)
        .is('unsubscribed_at', null)
        .maybeSingle();
      if (checkError) throw new Error('Unable to verify newsletter consent');
      if (!active) {
        await unsubscribeResendContact(trimmedEmail);
        return NextResponse.json({ error: 'Subscription changed. Please try again.' }, { status: 409 });
      }
    } catch (resendError) {
      if (resendError instanceof NewsletterContactSuppressedError) {
        await recordNewsletterOptOut(trimmedEmail, subscribedAt);
        return NextResponse.json({ error: 'Unable to subscribe. Please review your email preferences.' }, { status: 409 });
      }
      resendSynced = false;
      console.error('[Newsletter] Resend sync failed on subscribe:', resendError);
    }

    return NextResponse.json(
      {
        success: true,
        message: 'Successfully subscribed!',
        resendSynced,
      },
      { status: 200 }
    );
  } catch (error) {
    console.error('Newsletter subscription error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
