import { NextResponse } from 'next/server';
import { getSupabaseAdmin, isSupabaseAdminConfigured } from '@/lib/supabase-admin';
import { syncContactToSegment } from '@/lib/newsletter/resend-client';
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

    if (existing?.unsubscribed_at) {
      const { error: updateError } = await supabase
        .from('newsletter_subscribers')
        .update({
          unsubscribed_at: null,
          subscribed_at: new Date().toISOString(),
          source: 'homepage',
        })
        .eq('email', trimmedEmail);

      if (updateError) {
        console.error('Supabase re-subscribe error:', updateError);
        return NextResponse.json(
          { error: 'Failed to re-subscribe. Please try again.' },
          { status: 500 }
        );
      }
    } else {
      const { error: insertError } = await supabase.from('newsletter_subscribers').insert([
        {
          email: trimmedEmail,
          subscribed_at: new Date().toISOString(),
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
      await syncContactToSegment(trimmedEmail);
    } catch (resendError) {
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
