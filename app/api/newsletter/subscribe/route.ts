import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
);

export async function POST(request: Request) {
  try {
    const { email } = await request.json();

    // Validate email with proper regex
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    
    if (!email || typeof email !== 'string') {
      return NextResponse.json(
        { error: 'Email is required' },
        { status: 400 }
      );
    }

    const trimmedEmail = email.trim().toLowerCase();

    if (!emailRegex.test(trimmedEmail)) {
      return NextResponse.json(
        { error: 'Invalid email format' },
        { status: 400 }
      );
    }

    // Additional validation: check length and basic structure
    if (trimmedEmail.length > 254 || trimmedEmail.length < 5) {
      return NextResponse.json(
        { error: 'Invalid email length' },
        { status: 400 }
      );
    }

    // Check if email already exists
    const { data: existing, error: selectError } = await supabase
      .from('newsletter_subscribers')
      .select('email')
      .eq('email', trimmedEmail)
      .maybeSingle();

    if (selectError) {
      console.error('Supabase select error (newsletter_subscribers):', selectError);

      // Error típico cuando la tabla no existe aún
      if (
        selectError.code === '42P01' ||
        selectError.message?.includes('does not exist')
      ) {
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

    if (existing) {
      return NextResponse.json(
        { error: 'Email already subscribed' },
        { status: 400 }
      );
    }

    // Insert new subscriber
    const { error } = await supabase
      .from('newsletter_subscribers')
      .insert([
        {
          email: trimmedEmail,
          subscribed_at: new Date().toISOString(),
          source: 'homepage',
        },
      ]);

    if (error) {
      console.error('Supabase insert error (newsletter_subscribers):', error);

      // Mapear algunos errores comunes de Supabase/Postgres a mensajes útiles
      if (error.code === '23505') {
        // Violación de unique constraint (email duplicado)
        return NextResponse.json(
          { error: 'Email already subscribed' },
          { status: 400 }
        );
      }

      if (error.code === '42P01' || error.message?.includes('does not exist')) {
        return NextResponse.json(
          {
            error:
              'Newsletter database table is not set up yet. Please run supabase-newsletter-setup.sql in Supabase.',
          },
          { status: 500 }
        );
      }

      if (error.code === '42501' || error.message?.includes('permission denied')) {
        return NextResponse.json(
          {
            error:
              'Newsletter database permissions are not configured. Check RLS policies for newsletter_subscribers in Supabase.',
          },
          { status: 500 }
        );
      }

      return NextResponse.json(
        {
          error: 'Failed to subscribe. Please try again.',
          code: error.code,
        },
        { status: 500 }
      );
    }

    return NextResponse.json(
      { success: true, message: 'Successfully subscribed!' },
      { status: 200 }
    );
  } catch (error) {
    console.error('Newsletter subscription error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
