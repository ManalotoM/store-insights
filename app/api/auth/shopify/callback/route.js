// app/api/auth/shopify/callback/route.js
import { NextResponse } from 'next/server';
import { supabase } from '@/lib/supabase';

export async function GET(request) {
  try {
    const { searchParams } = new URL(request.url);
    const code = searchParams.get('code');
    const shop = searchParams.get('shop');

    console.log('Callback received - Shop:', shop, 'Code:', code ? 'present' : 'missing');

    if (!code || !shop) {
      return NextResponse.json({ error: 'Missing code or shop parameter' }, { status: 400 });
    }

    // Exchange code for access token
    const tokenUrl = `https://${shop}/admin/oauth/access_token`;
    console.log('Exchanging code for token at:', tokenUrl);

    const tokenResponse = await fetch(tokenUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        client_id: process.env.SHOPIFY_API_KEY,
        client_secret: process.env.SHOPIFY_API_SECRET,
        code,
      }),
    });

    if (!tokenResponse.ok) {
      const errorText = await tokenResponse.text();
      console.error('Token exchange failed:', errorText);
      throw new Error('Failed to exchange code for token');
    }

    const { access_token } = await tokenResponse.json();
    console.log('Access token received');

    // Save to database
    const { error } = await supabase
      .from('users')
      .upsert({ 
        shopify_shop: shop, 
        shopify_access_token: access_token 
      }, {
        onConflict: 'shopify_shop'
      });

    if (error) {
      console.error('Database error:', error);
      throw error;
    }

    console.log('User saved to database, redirecting to dashboard');

    // Redirect to dashboard
    return NextResponse.redirect(`http://localhost:3000/dashboard?shop=${shop}`);
  } catch (error) {
    console.error('Callback error:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}