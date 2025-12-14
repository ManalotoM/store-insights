'use client';
import { useState, useEffect } from 'react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { DollarSign, TrendingUp, Package, AlertCircle } from 'lucide-react';

export default function TestDashboard() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [email, setEmail] = useState('');
  const [sending, setSending] = useState(false);

  useEffect(() => {
    async function fetchData() {
      try {
        console.log('Fetching from /api/test-data...');
        const response = await fetch('/api/test-data');
        
        if (!response.ok) {
          const errorData = await response.json();
          throw new Error(errorData.error || 'Failed to fetch data');
        }
        
        const metrics = await response.json();
        console.log('Data received:', metrics);
        setData(metrics);
      } catch (err) {
        console.error('Fetch error:', err);
        setError(err.message);
      } finally {
        setLoading(false);
      }
    }
    fetchData();
  }, []);

  const getActionableInsights = (data) => {
    const insights = [];
    
    // Find losing products
    const losingProducts = data.products.filter(p => parseFloat(p.margin) < 20);
    if (losingProducts.length > 0) {
      insights.push({
        type: 'danger',
        title: '🚨 Products Losing Money',
        message: `${losingProducts.length} product${losingProducts.length > 1 ? 's are' : ' is'} below 20% margin: ${losingProducts.slice(0, 2).map(p => p.name).join(', ')}${losingProducts.length > 2 ? '...' : ''}`,
        action: 'Consider raising prices or reducing costs'
      });
    }

    // Find top performers
    const topProduct = data.products[0];
    if (topProduct && topProduct.profit > 0) {
      insights.push({
        type: 'success',
        title: '💰 Money Maker',
        message: `${topProduct.name} is your most profitable product at $${topProduct.profit.toFixed(2)} profit`,
        action: 'Scale marketing spend on this product'
      });
    }

    // Find underperforming channels
    const lowChannels = data.channels.filter(c => c.orders < 5 && c.revenue > 0);
    if (lowChannels.length > 0) {
      insights.push({
        type: 'warning',
        title: '⚠️ Low-Performing Channels',
        message: `${lowChannels.map(c => c.channel).join(', ')} bringing in few orders`,
        action: 'Review or cut spending on these channels'
      });
    }

    return insights;
  };

  const sendReport = async () => {
    if (!email) {
      alert('Please enter your email');
      return;
    }
    setSending(true);
    try {
      const response = await fetch('/api/send-report', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, data })
      });
      if (response.ok) {
        alert('Report sent! Check your email.');
      } else {
        alert('Failed to send report');
      }
    } catch (err) {
      alert('Failed to send report: ' + err.message);
    } finally {
      setSending(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
          <p className="mt-4 text-gray-600">Loading your data...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="bg-red-50 border border-red-200 rounded-lg p-8 max-w-2xl">
          <div className="flex items-start gap-3">
            <AlertCircle className="w-6 h-6 text-red-600 flex-shrink-0 mt-1" />
            <div>
              <p className="text-red-600 font-semibold mb-2">Error loading data</p>
              <p className="text-red-800 mb-4">{error}</p>
              <div className="bg-white rounded p-4 text-sm">
                <p className="font-semibold mb-2">Checklist:</p>
                <ul className="list-disc list-inside space-y-1 text-gray-700">
                  <li>Did you replace the shop URL in app/api/test-data/route.js?</li>
                  <li>Did you replace the access token (shpat_xxx)?</li>
                  <li>Did you create a custom app in your Shopify dev store?</li>
                  <li>Does your custom app have read_orders scope?</li>
                  <li>Did you restart the dev server after changes?</li>
                </ul>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (!data || data.orderCount === 0) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-8 max-w-md text-center">
          <Package className="w-12 h-12 text-yellow-600 mx-auto mb-4" />
          <p className="text-yellow-800 font-semibold mb-2">No orders found!</p>
          <p className="text-yellow-700 text-sm">
            Your development store doesn't have any orders yet. Create some test orders in your Shopify admin to see data here.
          </p>
        </div>
      </div>
    );
  }

  const insights = getActionableInsights(data);

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white border-b border-gray-200 px-8 py-4">
        <div className="flex items-center justify-between">
          <h1 className="text-2xl font-bold text-gray-900">StoreInsights - Test Dashboard</h1>
          <div className="text-sm text-gray-600">
            {data.orderCount} orders analyzed
          </div>
        </div>
      </div>

      <div className="px-8 py-6">
        {/* Connection Success */}
        <div className="mb-6 bg-green-50 border border-green-200 rounded-lg p-4">
          <div className="flex items-center gap-2">
            <div className="w-3 h-3 bg-green-500 rounded-full"></div>
            <p className="text-green-800 font-medium">
              ✓ Connected successfully! Your Shopify data is loading.
            </p>
          </div>
        </div>

        {/* Email Report Widget */}
        <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-6">
          <p className="text-sm text-blue-900 mb-2">📧 Get this report in your inbox every week</p>
          <div className="flex gap-2">
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="your@email.com"
              className="flex-1 px-3 py-2 border border-gray-300 rounded text-sm"
            />
            <button
              onClick={sendReport}
              disabled={sending}
              className="bg-blue-600 text-white px-4 py-2 rounded text-sm font-medium hover:bg-blue-700 disabled:bg-gray-400"
            >
              {sending ? 'Sending...' : 'Send Report'}
            </button>
          </div>
        </div>

        {/* Action Items */}
        {insights.length > 0 && (
          <div className="mb-6 space-y-3">
            <h2 className="text-lg font-semibold text-gray-900">📊 Action Items</h2>
            {insights.map((insight, idx) => (
              <div
                key={idx}
                className={`rounded-lg p-4 ${
                  insight.type === 'danger' ? 'bg-red-50 border border-red-200' :
                  insight.type === 'warning' ? 'bg-yellow-50 border border-yellow-200' :
                  'bg-green-50 border border-green-200'
                }`}
              >
                <p className={`font-semibold mb-1 ${
                  insight.type === 'danger' ? 'text-red-900' :
                  insight.type === 'warning' ? 'text-yellow-900' :
                  'text-green-900'
                }`}>
                  {insight.title}
                </p>
                <p className={`text-sm mb-2 ${
                  insight.type === 'danger' ? 'text-red-800' :
                  insight.type === 'warning' ? 'text-yellow-800' :
                  'text-green-800'
                }`}>
                  {insight.message}
                </p>
                <p className={`text-sm font-medium ${
                  insight.type === 'danger' ? 'text-red-900' :
                  insight.type === 'warning' ? 'text-yellow-900' :
                  'text-green-900'
                }`}>
                  → {insight.action}
                </p>
              </div>
            ))}
          </div>
        )}

        {/* Key Metrics */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-6">
          <div className="bg-white rounded-lg shadow p-6">
            <div className="flex items-center justify-between mb-2">
              <span className="text-gray-600 text-sm">Total Revenue</span>
              <DollarSign className="w-5 h-5 text-gray-400" />
            </div>
            <div className="text-2xl font-bold text-gray-900">
              ${data.totalRevenue.toLocaleString(undefined, {minimumFractionDigits: 2, maximumFractionDigits: 2})}
            </div>
          </div>

          <div className="bg-white rounded-lg shadow p-6">
            <div className="flex items-center justify-between mb-2">
              <span className="text-gray-600 text-sm">Estimated Profit (60%)</span>
              <TrendingUp className="w-5 h-5 text-gray-400" />
            </div>
            <div className="text-2xl font-bold text-green-600">
              ${data.totalProfit.toLocaleString(undefined, {minimumFractionDigits: 2, maximumFractionDigits: 2})}
            </div>
          </div>

          <div className="bg-white rounded-lg shadow p-6">
            <div className="flex items-center justify-between mb-2">
              <span className="text-gray-600 text-sm">Profit Margin</span>
              <Package className="w-5 h-5 text-gray-400" />
            </div>
            <div className="text-2xl font-bold text-gray-900">
              {data.profitMargin}%
            </div>
          </div>
        </div>

        {/* Product Chart */}
        <div className="bg-white rounded-lg shadow mb-6">
          <div className="p-6 border-b border-gray-200">
            <h3 className="text-lg font-semibold text-gray-900">Top Products by Profit</h3>
          </div>
          <div className="p-6">
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={data.products.slice(0, 10)}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="name" angle={-45} textAnchor="end" height={100} />
                <YAxis />
                <Tooltip />
                <Bar dataKey="profit" fill="#10b981" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Product Table */}
        <div className="bg-white rounded-lg shadow">
          <div className="p-6 border-b border-gray-200">
            <h3 className="text-lg font-semibold text-gray-900">Product Details</h3>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Product</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Revenue</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Profit</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Margin</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Quantity</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {data.products.slice(0, 20).map((product, idx) => (
                  <tr key={idx}>
                    <td className="px-6 py-4 text-sm font-medium text-gray-900">{product.name}</td>
                    <td className="px-6 py-4 text-sm text-gray-900">${product.revenue.toFixed(2)}</td>
                    <td className="px-6 py-4 text-sm font-medium text-green-600">
                      ${product.profit.toFixed(2)}
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-900">{product.margin}%</td>
                    <td className="px-6 py-4 text-sm text-gray-900">{product.quantity}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Marketing Channels */}
        <div className="bg-white rounded-lg shadow mt-6">
          <div className="p-6 border-b border-gray-200">
            <h3 className="text-lg font-semibold text-gray-900">Revenue by Channel</h3>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Channel</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Revenue</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Orders</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {data.channels.map((channel, idx) => (
                  <tr key={idx}>
                    <td className="px-6 py-4 text-sm font-medium text-gray-900">{channel.channel}</td>
                    <td className="px-6 py-4 text-sm text-gray-900">${channel.revenue.toFixed(2)}</td>
                    <td className="px-6 py-4 text-sm text-gray-900">{channel.orders}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}