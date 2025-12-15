// app/routes/app.dashboard.jsx
import { json } from "@remix-run/node";
import { useLoaderData } from "@remix-run/react";
import { authenticate } from "../shopify.server";
import DashboardTabs from "../components/DashboardTabs";

export const loader = async ({ request }) => {
  const { admin, session } = await authenticate.admin(request);
  
  // Fetch orders from Shopify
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
  const orders = ordersData.data.orders.edges.map(edge => edge.node);

  // Calculate metrics
  const metrics = calculateMetrics(orders);

  return json(metrics);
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
    // Estimate profit at 40% margin (you'll refine this later)
    const estimatedProfit = netRevenue * 0.4;
    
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
    profitMargin: ((totalProfit / totalRevenue) * 100).toFixed(1),
    totalOrders: orders.length,
    products,
    channels
  };
}

export default function Dashboard() {
  const data = useLoaderData();
  
  return <DashboardTabs data={data} />;
}