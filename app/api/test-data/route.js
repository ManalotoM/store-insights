// app/api/test-data/route.js
import { NextResponse } from 'next/server';

export async function GET(request) {
  // TEMPORARY - Replace these with your actual values
  const shop = 'store-insights-test.myshopify.com';  // ← Your dev store URL
  const accessToken = process.env.SHOPIFY_ACCESS_TOKEN;

  try {
    const response = await fetch(
      `https://${shop}/admin/api/2024-01/orders.json?status=any&limit=250`,
      {
        headers: {
          'X-Shopify-Access-Token': accessToken,
          'Content-Type': 'application/json',
        },
      }
    );

    if (!response.ok) {
      const error = await response.text();
      console.error('Shopify API error:', error);
      return NextResponse.json({ error: 'Shopify API error', details: error }, { status: 500 });
    }

    const data = await response.json();
    
    // Same calculation logic as before
    let totalRevenue = 0;
    let totalProfit = 0;
    const products = {};
    const channels = {};

    (data.orders || []).forEach(order => {
      const revenue = parseFloat(order.total_price || 0);
      const refunds = order.refunds?.reduce((sum, r) => sum + parseFloat(r.amount || 0), 0) || 0;
      const estimatedProfit = (revenue * 0.6) - refunds;
      
      totalRevenue += revenue;
      totalProfit += estimatedProfit;

      order.line_items?.forEach(item => {
        const productName = item.name;
        if (!products[productName]) {
          products[productName] = { revenue: 0, profit: 0, quantity: 0 };
        }
        const itemRevenue = parseFloat(item.price) * item.quantity;
        products[productName].revenue += itemRevenue;
        products[productName].profit += (itemRevenue * 0.6);
        products[productName].quantity += item.quantity;
      });

      const channel = order.source_name || 'Direct';
      if (!channels[channel]) {
        channels[channel] = { revenue: 0, orders: 0 };
      }
      channels[channel].revenue += revenue;
      channels[channel].orders += 1;
    });

    const metrics = {
      totalRevenue,
      totalProfit,
      profitMargin: totalRevenue > 0 ? (totalProfit / totalRevenue * 100).toFixed(1) : 0,
      orderCount: data.orders?.length || 0,
      products: Object.entries(products).map(([name, data]) => ({
        name,
        ...data,
        margin: data.revenue > 0 ? ((data.profit / data.revenue) * 100).toFixed(1) : 0
      })).sort((a, b) => b.profit - a.profit),
      channels: Object.entries(channels).map(([name, data]) => ({
        channel: name,
        ...data
      })).sort((a, b) => b.revenue - a.revenue)
    };

    return NextResponse.json(metrics);
  } catch (error) {
    console.error('Error:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}