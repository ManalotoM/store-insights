// app/components/DashboardTabs.jsx
import { useState } from 'react';
import {
  Card,
  Page,
  Layout,
  Text,
  BlockStack,
  InlineGrid,
  Button,
  Badge,
  DataTable,
} from '@shopify/polaris';
import {
  TrendingUpIcon,
  CashDollarIcon,
  OrderIcon,
} from '@shopify/polaris-icons';

export default function DashboardTabs({ data }) {
  const [selectedTab, setSelectedTab] = useState(0);

  const tabs = [
    { id: 'overview', content: 'Overview' },
    { id: 'products', content: 'Products' },
    { id: 'marketing', content: 'Marketing' },
  ];

  return (
    <Page title="Store Analytics">
      <div style={{ marginBottom: '20px' }}>
        <InlineGrid columns={3} gap="400">
          {tabs.map((tab, index) => (
            <Button
              key={tab.id}
              pressed={selectedTab === index}
              onClick={() => setSelectedTab(index)}
              fullWidth
            >
              {tab.content}
            </Button>
          ))}
        </InlineGrid>
      </div>

      <Layout>
        {selectedTab === 0 && <OverviewTab data={data} />}
        {selectedTab === 1 && <ProductsTab products={data.products} />}
        {selectedTab === 2 && <MarketingTab channels={data.channels} />}
      </Layout>
    </Page>
  );
}

function OverviewTab({ data }) {
  return (
    <>
      <Layout.Section>
        <InlineGrid columns={3} gap="400">
          <Card>
            <BlockStack gap="200">
              <Text variant="bodyMd" as="span" tone="subdued">
                Total Revenue
              </Text>
              <Text variant="heading2xl" as="h2">
                ${parseFloat(data.totalRevenue).toLocaleString()}
              </Text>
              <Badge tone="success">+12% vs last month</Badge>
            </BlockStack>
          </Card>

          <Card>
            <BlockStack gap="200">
              <Text variant="bodyMd" as="span" tone="subdued">
                Estimated Profit
              </Text>
              <Text variant="heading2xl" as="h2" tone="success">
                ${parseFloat(data.totalProfit).toLocaleString()}
              </Text>
              <Badge tone="success">+15% vs last month</Badge>
            </BlockStack>
          </Card>

          <Card>
            <BlockStack gap="200">
              <Text variant="bodyMd" as="span" tone="subdued">
                Profit Margin
              </Text>
              <Text variant="heading2xl" as="h2">
                {data.profitMargin}%
              </Text>
              <Badge tone="info">{data.totalOrders} orders</Badge>
            </BlockStack>
          </Card>
        </InlineGrid>
      </Layout.Section>

      <Layout.Section>
        <Card>
          <BlockStack gap="400">
            <Text variant="headingMd" as="h3">
              Top Products by Profit
            </Text>
            <DataTable
              columnContentTypes={['text', 'numeric', 'numeric', 'numeric']}
              headings={['Product', 'Revenue', 'Profit', 'Margin']}
              rows={data.products.slice(0, 10).map(p => [
                p.name,
                `$${parseFloat(p.revenue).toFixed(2)}`,
                `$${parseFloat(p.profit).toFixed(2)}`,
                `${p.margin}%`,
              ])}
            />
          </BlockStack>
        </Card>
      </Layout.Section>

      <Layout.Section>
        <Card>
          <BlockStack gap="400">
            <Text variant="headingMd" as="h3">
              Revenue by Channel
            </Text>
            <DataTable
              columnContentTypes={['text', 'numeric', 'numeric']}
              headings={['Channel', 'Revenue', 'Orders']}
              rows={data.channels.map(c => [
                c.channel,
                `$${parseFloat(c.revenue).toFixed(2)}`,
                c.orders,
              ])}
            />
          </BlockStack>
        </Card>
      </Layout.Section>
    </>
  );
}

function ProductsTab({ products }) {
  return (
    <Layout.Section>
      <Card>
        <BlockStack gap="400">
          <Text variant="headingLg" as="h2">
            Product Performance
          </Text>
          <Text variant="bodyMd" as="p" tone="subdued">
            True profitability after returns and estimated costs
          </Text>
          <DataTable
            columnContentTypes={['text', 'numeric', 'numeric', 'numeric', 'numeric', 'numeric']}
            headings={['Product', 'Revenue', 'Profit', 'Margin', 'Quantity', 'Avg Order']}
            rows={products.map(p => [
              p.name,
              `$${parseFloat(p.revenue).toFixed(2)}`,
              `$${parseFloat(p.profit).toFixed(2)}`,
              `${p.margin}%`,
              p.quantity,
              `$${p.avgOrderValue}`,
            ])}
          />
        </BlockStack>
      </Card>
    </Layout.Section>
  );
}

function MarketingTab({ channels }) {
  return (
    <Layout.Section>
      <Card>
        <BlockStack gap="400">
          <Text variant="headingLg" as="h2">
            Marketing Channel Performance
          </Text>
          <Text variant="bodyMd" as="p" tone="subdued">
            Revenue and customer acquisition by channel
          </Text>
          <DataTable
            columnContentTypes={['text', 'numeric', 'numeric', 'numeric', 'numeric']}
            headings={['Channel', 'Revenue', 'Orders', 'Customers', 'Avg Order Value']}
            rows={channels.map(c => [
              c.channel,
              `$${parseFloat(c.revenue).toFixed(2)}`,
              c.orders,
              c.customers,
              `$${c.avgOrderValue}`,
            ])}
          />
        </BlockStack>
      </Card>
    </Layout.Section>
  );
}