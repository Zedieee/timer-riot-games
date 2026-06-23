import { NextResponse } from 'next/server';
import { getSupabaseAdmin, isSupabaseAdminConfigured } from '@/lib/supabase-admin';
import { unsubscribeResendContact } from '@/lib/newsletter/resend-client';
import { verifyUnsubscribeToken } from '@/lib/newsletter/unsubscribe-token';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export async function POST(request: Request) {
  try {
    const { email, token } = await request.json();

    if (!email || typeof email !== 'string' || !token || typeof token !== 'string') {
      return NextResponse.json(
        { error: 'A valid unsubscribe link is required.' },
        { status: 400 }
      );
    }

    const trimmedEmail = email.trim().toLowerCase();

    if (!EMAIL_REGEX.test(trimmedEmail)) {
      return NextResponse.json({ error: 'Invalid unsubscribe link.' }, { status: 400 });
    }

    if (!verifyUnsubscribeToken(trimmedEmail, token)) {
      return NextResponse.json(
        { error: 'Invalid or expired unsubscribe link.' },
        { status: 403 }
      );
    }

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
      console.error('Supabase unsubscribe select error:', selectError);
      return NextResponse.json(
        { error: 'Failed to process unsubscribe. Please try again.' },
        { status: 500 }
      );
    }

    if (!existing) {
      return NextResponse.json({ success: true, message: 'You are not on our mailing list.' });
    }

    if (!existing.unsubscribed_at) {
      const { error: updateError } = await supabase
        .from('newsletter_subscribers')
        .update({ unsubscribed_at: new Date().toISOString() })
        .eq('email', trimmedEmail);

      if (updateError) {
        console.error('Supabase unsubscribe update error:', updateError);
        return NextResponse.json(
          { error: 'Failed to unsubscribe. Please try again.' },
          { status: 500 }
        );
      }
    }

    try {
      await unsubscribeResendContact(trimmedEmail);
    } catch (resendError) {
      console.error('[Newsletter] Resend unsubscribe failed:', resendError);
    }

    return NextResponse.json({
      success: true,
      message: 'You have been unsubscribed from season reminders.',
    });
  } catch (error) {
    console.error('Newsletter unsubscribe error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
