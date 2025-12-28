// app/routes/app.dashboard.jsx
import { json } from "@remix-run/node";
import { useLoaderData } from "react-router";
import { authenticate } from "../shopify.server";
import { useState } from 'react';

export const loader = async ({ request }) => {
  const { admin, session } = await authenticate.admin(request);
  
  // Get the current shop from session
  const shop = session.shop;
  
  console.log('📊 Loading analytics for shop:', shop); // Helpful for debugging
  
  try {
    // Fetch orders from Shopify for THIS specific shop
    const ordersResponse = await admin.graphql(`
      {
        orders(first: 250, query: "created_at:>2024-01-01") {
          edges {
            node {
              id
              name
              createdAt
              totalPriceSet {
                shopMoney {
                  amount
                }
              }
              refunds {
                totalRefundedSet {
                  shopMoney {
                    amount
                  }
                }
              }
              lineItems(first: 50) {
                edges {
                  node {
                    name
                    quantity
                    originalUnitPriceSet {
                      shopMoney {
                        amount
                      }
                    }
                  }
                }
              }
              customer {
                id
              }
              channelInformation {
                channelDefinition {
                  channelName
                }
              }
            }
          }
        }
      }
    `);

    const ordersData = await ordersResponse.json();
    
    // Check for GraphQL errors
    if (ordersData.errors) {
      console.error('❌ GraphQL errors:', ordersData.errors);
      return json({ 
        success: false, 
        error: 'Failed to fetch orders from Shopify',
        shop 
      });
    }
    
    const orders = ordersData.data?.orders?.edges?.map(edge => edge.node) || [];
    
    console.log(`✅ Fetched ${orders.length} orders for ${shop}`);

    // Calculate metrics
    const metrics = calculateMetrics(orders);

    return json({ 
      success: true, 
      shop, // Include shop name in response
      ...metrics 
    });
  } catch (error) {
    console.error('❌ Error fetching data:', error);
    return json({ 
      success: false, 
      error: error.message,
      shop 
    });
  }
};

function calculateMetrics(orders) {
  let totalRevenue = 0;
  let totalProfit = 0;
  const productMap = {};
  const channelMap = {};

  orders.forEach(order => {
    const revenue = parseFloat(order.totalPriceSet.shopMoney.amount);
    const refunded = order.refunds.reduce((sum, r) => 
      sum + parseFloat(r.totalRefundedSet.shopMoney.amount), 0);
    
    const netRevenue = revenue - refunded;
    const estimatedProfit = netRevenue * 0.4; // 40% margin estimate
    
    totalRevenue += netRevenue;
    totalProfit += estimatedProfit;

    // Track products
    order.lineItems.edges.forEach(({ node: item }) => {
      const productName = item.name;
      const itemRevenue = parseFloat(item.originalUnitPriceSet.shopMoney.amount) * item.quantity;
      const itemProfit = itemRevenue * 0.4;

      if (!productMap[productName]) {
        productMap[productName] = {
          name: productName,
          revenue: 0,
          profit: 0,
          quantity: 0,
          orders: 0
        };
      }
      
      productMap[productName].revenue += itemRevenue;
      productMap[productName].profit += itemProfit;
      productMap[productName].quantity += item.quantity;
      productMap[productName].orders += 1;
    });

    // Track channels
    const channel = order.channelInformation?.channelDefinition?.channelName || 'Direct';
    if (!channelMap[channel]) {
      channelMap[channel] = {
        channel,
        revenue: 0,
        orders: 0,
        customers: new Set()
      };
    }
    
    channelMap[channel].revenue += netRevenue;
    channelMap[channel].orders += 1;
    if (order.customer?.id) {
      channelMap[channel].customers.add(order.customer.id);
    }
  });

  // Convert to arrays and sort
  const products = Object.values(productMap)
    .map(p => ({
      ...p,
      margin: ((p.profit / p.revenue) * 100).toFixed(1),
      avgOrderValue: (p.revenue / p.orders).toFixed(2)
    }))
    .sort((a, b) => b.profit - a.profit);

  const channels = Object.values(channelMap)
    .map(c => ({
      ...c,
      customers: c.customers.size,
      avgOrderValue: (c.revenue / c.orders).toFixed(2)
    }))
    .sort((a, b) => b.revenue - a.revenue);

  return {
    totalRevenue: totalRevenue.toFixed(2),
    totalProfit: totalProfit.toFixed(2),
    profitMargin: totalRevenue > 0 ? ((totalProfit / totalRevenue) * 100).toFixed(1) : '0',
    totalOrders: orders.length,
    products,
    channels
  };
}

export default function Dashboard() {
  const data = useLoaderData();
  const [selectedTab, setSelectedTab] = useState('overview');

  if (!data.success) {
    return (
      <s-page heading="Error">
        <s-section>
          <s-paragraph>Error loading data: {data.error}</s-paragraph>
          {data.shop && <s-paragraph tone="subdued">Shop: {data.shop}</s-paragraph>}
        </s-section>
      </s-page>
    );
  }

  return (
    <s-page heading="Store Analytics">
      {/* Show shop name in header for debugging */}
      {data.shop && (
        <div style={{ marginBottom: '1rem' }}>
          <s-badge tone="info">{data.shop}</s-badge>
        </div>
      )}
      
      {/* Tab Navigation */}
      <s-stack direction="inline" gap="base" style={{ marginBottom: '1.5rem' }}>
        <s-button 
          variant={selectedTab === 'overview' ? 'primary' : 'secondary'}
          onClick={() => setSelectedTab('overview')}
        >
          Overview
        </s-button>
        <s-button 
          variant={selectedTab === 'products' ? 'primary' : 'secondary'}
          onClick={() => setSelectedTab('products')}
        >
          Products
        </s-button>
        <s-button 
          variant={selectedTab === 'marketing' ? 'primary' : 'secondary'}
          onClick={() => setSelectedTab('marketing')}
        >
          Marketing
        </s-button>
      </s-stack>

      {/* Tab Content */}
      {selectedTab === 'overview' && <OverviewTab data={data} />}
      {selectedTab === 'products' && <ProductsTab products={data.products} />}
      {selectedTab === 'marketing' && <MarketingTab channels={data.channels} />}
    </s-page>
  );
}

function OverviewTab({ data }) {
  return (
    <>
      {/* Metric Cards */}
      <s-section>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '1rem', marginBottom: '1.5rem' }}>
          <s-box padding="base" borderWidth="base" borderRadius="base" background="surface">
            <s-stack direction="block" gap="tight">
              <s-text variant="bodySm" tone="subdued">Total Revenue</s-text>
              <s-text variant="heading2xl">${parseFloat(data.totalRevenue).toLocaleString()}</s-text>
              <s-badge tone="success">Past 250 orders</s-badge>
            </s-stack>
          </s-box>

          <s-box padding="base" borderWidth="base" borderRadius="base" background="surface">
            <s-stack direction="block" gap="tight">
              <s-text variant="bodySm" tone="subdued">Estimated Profit</s-text>
              <s-text variant="heading2xl">${parseFloat(data.totalProfit).toLocaleString()}</s-text>
              <s-badge tone="success">40% margin estimate</s-badge>
            </s-stack>
          </s-box>

          <s-box padding="base" borderWidth="base" borderRadius="base" background="surface">
            <s-stack direction="block" gap="tight">
              <s-text variant="bodySm" tone="subdued">Profit Margin</s-text>
              <s-text variant="heading2xl">{data.profitMargin}%</s-text>
              <s-badge tone="info">{data.totalOrders} orders analyzed</s-badge>
            </s-stack>
          </s-box>
        </div>
      </s-section>

      {/* Top Products Table */}
      <s-section heading="Top 10 Products by Profit">
        <s-box padding="base" borderWidth="base" borderRadius="base" background="surface">
          <table style={{ width: '100%', borderCollapse: 'collapse' }}>
            <thead>
              <tr style={{ borderBottom: '1px solid #e5e5e5' }}>
                <th style={{ padding: '0.75rem', textAlign: 'left' }}>Product</th>
                <th style={{ padding: '0.75rem', textAlign: 'right' }}>Revenue</th>
                <th style={{ padding: '0.75rem', textAlign: 'right' }}>Profit</th>
                <th style={{ padding: '0.75rem', textAlign: 'right' }}>Margin</th>
              </tr>
            </thead>
            <tbody>
              {data.products.slice(0, 10).map((p, idx) => (
                <tr key={idx} style={{ borderBottom: '1px solid #f5f5f5' }}>
                  <td style={{ padding: '0.75rem' }}>{p.name.length > 50 ? p.name.substring(0, 50) + '...' : p.name}</td>
                  <td style={{ padding: '0.75rem', textAlign: 'right' }}>${parseFloat(p.revenue).toFixed(2)}</td>
                  <td style={{ padding: '0.75rem', textAlign: 'right', color: '#008060' }}>${parseFloat(p.profit).toFixed(2)}</td>
                  <td style={{ padding: '0.75rem', textAlign: 'right' }}>{p.margin}%</td>
                </tr>
              ))}
            </tbody>
          </table>
        </s-box>
      </s-section>

      {/* Channels Table */}
      <s-section heading="Revenue by Channel">
        <s-box padding="base" borderWidth="base" borderRadius="base" background="surface">
          <table style={{ width: '100%', borderCollapse: 'collapse' }}>
            <thead>
              <tr style={{ borderBottom: '1px solid #e5e5e5' }}>
                <th style={{ padding: '0.75rem', textAlign: 'left' }}>Channel</th>
                <th style={{ padding: '0.75rem', textAlign: 'right' }}>Revenue</th>
                <th style={{ padding: '0.75rem', textAlign: 'right' }}>Orders</th>
              </tr>
            </thead>
            <tbody>
              {data.channels.map((c, idx) => (
                <tr key={idx} style={{ borderBottom: '1px solid #f5f5f5' }}>
                  <td style={{ padding: '0.75rem' }}>{c.channel}</td>
                  <td style={{ padding: '0.75rem', textAlign: 'right' }}>${parseFloat(c.revenue).toFixed(2)}</td>
                  <td style={{ padding: '0.75rem', textAlign: 'right' }}>{c.orders}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </s-box>
      </s-section>
    </>
  );
}

function ProductsTab({ products }) {
  return (
    <s-section heading="Product Performance">
      <s-paragraph tone="subdued">True profitability after returns and estimated costs (40% margin)</s-paragraph>
      <s-box padding="base" borderWidth="base" borderRadius="base" background="surface" style={{ marginTop: '1rem' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse' }}>
          <thead>
            <tr style={{ borderBottom: '1px solid #e5e5e5' }}>
              <th style={{ padding: '0.75rem', textAlign: 'left' }}>Product</th>
              <th style={{ padding: '0.75rem', textAlign: 'right' }}>Revenue</th>
              <th style={{ padding: '0.75rem', textAlign: 'right' }}>Profit</th>
              <th style={{ padding: '0.75rem', textAlign: 'right' }}>Margin</th>
              <th style={{ padding: '0.75rem', textAlign: 'right' }}>Qty Sold</th>
              <th style={{ padding: '0.75rem', textAlign: 'right' }}>Avg Order</th>
            </tr>
          </thead>
          <tbody>
            {products.map((p, idx) => (
              <tr key={idx} style={{ borderBottom: '1px solid #f5f5f5' }}>
                <td style={{ padding: '0.75rem' }}>{p.name.length > 40 ? p.name.substring(0, 40) + '...' : p.name}</td>
                <td style={{ padding: '0.75rem', textAlign: 'right' }}>${parseFloat(p.revenue).toFixed(2)}</td>
                <td style={{ padding: '0.75rem', textAlign: 'right', color: '#008060' }}>${parseFloat(p.profit).toFixed(2)}</td>
                <td style={{ padding: '0.75rem', textAlign: 'right' }}>{p.margin}%</td>
                <td style={{ padding: '0.75rem', textAlign: 'right' }}>{p.quantity}</td>
                <td style={{ padding: '0.75rem', textAlign: 'right' }}>${p.avgOrderValue}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </s-box>
    </s-section>
  );
}

function MarketingTab({ channels }) {
  return (
    <s-section heading="Marketing Channel Performance">
      <s-paragraph tone="subdued">Revenue and customer acquisition by channel</s-paragraph>
      <s-box padding="base" borderWidth="base" borderRadius="base" background="surface" style={{ marginTop: '1rem' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse' }}>
          <thead>
            <tr style={{ borderBottom: '1px solid #e5e5e5' }}>
              <th style={{ padding: '0.75rem', textAlign: 'left' }}>Channel</th>
              <th style={{ padding: '0.75rem', textAlign: 'right' }}>Revenue</th>
              <th style={{ padding: '0.75rem', textAlign: 'right' }}>Orders</th>
              <th style={{ padding: '0.75rem', textAlign: 'right' }}>Unique Customers</th>
              <th style={{ padding: '0.75rem', textAlign: 'right' }}>Avg Order Value</th>
            </tr>
          </thead>
          <tbody>
            {channels.map((c, idx) => (
              <tr key={idx} style={{ borderBottom: '1px solid #f5f5f5' }}>
                <td style={{ padding: '0.75rem' }}>{c.channel}</td>
                <td style={{ padding: '0.75rem', textAlign: 'right' }}>${parseFloat(c.revenue).toFixed(2)}</td>
                <td style={{ padding: '0.75rem', textAlign: 'right' }}>{c.orders}</td>
                <td style={{ padding: '0.75rem', textAlign: 'right' }}>{c.customers}</td>
                <td style={{ padding: '0.75rem', textAlign: 'right' }}>${c.avgOrderValue}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </s-box>
    </s-section>
  );
}