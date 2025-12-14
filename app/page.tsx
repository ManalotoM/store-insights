// app/page.js
'use client';
import { useState } from 'react';
import { TrendingUp, DollarSign, Target } from 'lucide-react';

export default function Home() {
  const [shop, setShop] = useState('');
  const [loading, setLoading] = useState(false);

  const handleConnect = (e: React.FormEvent) => {
    e.preventDefault();
    if (!shop) {
      alert('Please enter your shop URL');
      return;
    }
    
    setLoading(true);
    const shopDomain = shop.includes('.myshopify.com') ? shop : `${shop}.myshopify.com`;
    
    // Direct navigation instead of form submit
    window.location.href = `/api/auth/shopify?shop=${encodeURIComponent(shopDomain)}`;
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100">
      <div className="container mx-auto px-4 py-16">
        <div className="text-center max-w-4xl mx-auto">
          <h1 className="text-5xl font-bold text-gray-900 mb-6">
            Know Which Products Actually Make You Money
          </h1>
          <p className="text-xl text-gray-600 mb-8">
            Profitability analytics for Shopify stores. See real profit after returns, 
            discounts, and costs. Not just revenue.
          </p>
          
          <div className="bg-white rounded-lg shadow-xl p-8 max-w-md mx-auto">
            <form onSubmit={handleConnect} className="space-y-4">
              <div>
                <input
                  type="text"
                  value={shop}
                  onChange={(e) => setShop(e.target.value)}
                  placeholder="your-store.myshopify.com"
                  disabled={loading}
                  className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent disabled:bg-gray-100"
                />
              </div>
              <button
                type="submit"
                disabled={loading}
                className="w-full bg-blue-600 text-white py-3 rounded-lg font-semibold hover:bg-blue-700 transition disabled:bg-gray-400 disabled:cursor-not-allowed"
              >
                {loading ? 'Connecting...' : 'Connect Shopify Store'}
              </button>
            </form>
            <p className="text-sm text-gray-500 mt-4">Free 30-day trial • No credit card required</p>
          </div>
        </div>

        {/* Features section - keep the same */}
        <div className="grid md:grid-cols-3 gap-8 mt-20 max-w-5xl mx-auto">
          <div className="bg-white rounded-lg p-6 shadow-lg">
            <DollarSign className="w-12 h-12 text-blue-600 mb-4" />
            <h3 className="text-xl font-semibold mb-2">True Profitability</h3>
            <p className="text-gray-600">
              See actual profit per product after returns, refunds, and costs. Not vanity metrics.
            </p>
          </div>
          
          <div className="bg-white rounded-lg p-6 shadow-lg">
            <Target className="w-12 h-12 text-blue-600 mb-4" />
            <h3 className="text-xl font-semibold mb-2">Marketing ROI</h3>
            <p className="text-gray-600">
              Know exactly which channels waste money and which ones drive real revenue.
            </p>
          </div>
          
          <div className="bg-white rounded-lg p-6 shadow-lg">
            <TrendingUp className="w-12 h-12 text-blue-600 mb-4" />
            <h3 className="text-xl font-semibold mb-2">5-Minute Setup</h3>
            <p className="text-gray-600">
              One-click Shopify connection. No complicated onboarding or technical setup.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}