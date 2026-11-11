import { NextResponse } from 'next/server';
import { stripe } from '@/lib/stripe';
import { getAuthenticatedUser, hasValidOrigin } from '@/lib/auth';

export async function POST(req: Request) {
  if (!hasValidOrigin(req)) {
    return NextResponse.json({ error: 'Invalid request origin' }, { status: 403 });
  }

  try {
    const user = await getAuthenticatedUser();
    if (!user) {
      return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
    }

    const body: unknown = await req.json();
    const priceId = typeof body === 'object' && body !== null && 'priceId' in body
      ? body.priceId
      : null;

    if (typeof priceId !== 'string' || !/^price_[A-Za-z0-9]+$/.test(priceId)) {
      return NextResponse.json({ error: 'A valid priceId is required' }, { status: 400 });
    }

    const price = await stripe.prices.retrieve(priceId);
    if (!price.active || !price.recurring) {
      return NextResponse.json({ error: 'The selected price is not available for subscription' }, { status: 400 });
    }

    const session = await stripe.checkout.sessions.create({
      payment_method_types: ['card'],
      line_items: [
        {
          price: priceId,
          quantity: 1,
        },
      ],
      mode: 'subscription',
      customer_email: user.email,
      client_reference_id: String(user.id),
      metadata: { userId: String(user.id) },
      success_url: `${process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'}/workspace?checkout=success`,
      cancel_url: `${process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'}/workspace?checkout=canceled`,
    });

    return NextResponse.json({ sessionId: session.id, url: session.url });
  } catch (error) {
    console.error('Stripe checkout failed:', error);
    return NextResponse.json({ error: 'Unable to start checkout' }, { status: 500 });
  }
}
