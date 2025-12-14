// lib/shopify.js
export async function getShopifyData(shop, accessToken, endpoint) {
  const url = `https://${shop}/admin/api/2024-01/${endpoint}.json`;
  
  const response = await fetch(url, {
    headers: {
      'X-Shopify-Access-Token': accessToken,
      'Content-Type': 'application/json',
    },
  });

  if (!response.ok) {
    throw new Error(`Shopify API error: ${response.statusText}`);
  }

  return response.json();
}

export function calculateMetrics(orders) {
  let totalRevenue = 0;
  let totalProfit = 0;
  const products = {};
  const channels = {};

  orders.forEach(order => {
    const revenue = parseFloat(order.total_price);
    const refunds = order.refunds?.reduce((sum, r) => sum + parseFloat(r.amount || 0), 0) || 0;
    
    // Estimate profit (60% of revenue minus refunds as simple example)
    const estimatedProfit = (revenue * 0.6) - refunds;
    
    totalRevenue += revenue;
    totalProfit += estimatedProfit;

    // Track by product
    order.line_items?.forEach(item => {
      const productName = item.name;
      if (!products[productName]) {
        products[productName] = { revenue: 0, profit: 0, quantity: 0 };
      }
      products[productName].revenue += parseFloat(item.price) * item.quantity;
      products[productName].profit += (parseFloat(item.price) * item.quantity * 0.6);
      products[productName].quantity += item.quantity;
    });

    // Track by channel (from UTM or referrer)
    const channel = order.source_name || 'Direct';
    if (!channels[channel]) {
      channels[channel] = { revenue: 0, orders: 0 };
    }
    channels[channel].revenue += revenue;
    channels[channel].orders += 1;
  });

  return {
    totalRevenue,
    totalProfit,
    profitMargin: totalRevenue > 0 ? (totalProfit / totalRevenue * 100).toFixed(1) : 0,
    products: Object.entries(products).map(([name, data]) => ({
      name,
      ...data,
      margin: ((data.profit / data.revenue) * 100).toFixed(1)
    })).sort((a, b) => b.profit - a.profit),
    channels: Object.entries(channels).map(([name, data]) => ({
      channel: name,
      ...data
    })).sort((a, b) => b.revenue - a.revenue)
  };
}