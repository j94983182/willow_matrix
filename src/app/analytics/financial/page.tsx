
import { DollarSign, TrendingUp, CreditCard, Target } from 'lucide-react';
import { PlaceholderCard } from '@/components/dashboard/placeholder-card';
import { PlaceholderChart } from '@/components/dashboard/placeholder-chart';
import { Progress } from "@/components/ui/progress";
import { cn } from "@/lib/utils";

const topMetricCardsData = [
  {
    title: "Total Revenue",
    value: "$2.3M",
    description: "+10% from last month",
    icon: DollarSign,
    iconClassName: "text-[hsl(var(--chart-1))]",
  },
  {
    title: "Net Profit Margin",
    value: "18.5%",
    description: "+2.1% from last month",
    icon: TrendingUp,
    iconClassName: "text-[hsl(var(--chart-3))]",
  },
  {
    title: "Operational Costs",
    value: "$850K",
    description: "-5% from last month",
    icon: CreditCard,
    iconClassName: "text-[hsl(var(--chart-5))]",
  },
  {
    title: "Average Revenue per Client",
    value: "$12,450",
    description: "+4% from last month",
    icon: DollarSign,
    iconClassName: "text-[hsl(var(--chart-2))]",
  },
];

export default function FinancialAnalyticsPage() {
  return (
    <main className="min-h-screen flex-1 p-6 space-y-6 md:p-8">
      <h1 className="text-3xl font-bold tracking-tight text-foreground">Financial Analytics</h1>
      
      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
        {topMetricCardsData.map((card, index) => (
          <PlaceholderCard
            key={index}
            title={card.title}
            value={card.value}
            description={card.description}
            icon={card.icon}
            iconClassName={card.iconClassName}
          />
        ))}
      </div>

      <div className="grid gap-6 md:grid-cols-1 lg:grid-cols-2">
        <PlaceholderCard title="Revenue vs. Expenses">
          <div className="h-[300px]">
            <PlaceholderChart dataAiHint="revenue expenses" />
          </div>
        </PlaceholderCard>
        <PlaceholderCard title="Cash Flow Projection">
           <div className="h-[300px]">
            <PlaceholderChart dataAiHint="cash flow" />
          </div>
        </PlaceholderCard>
      </div>
    </main>
  );
}
