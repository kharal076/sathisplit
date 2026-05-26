import { useState } from 'react';
import GlassCard from './GlassCard';
import { CATEGORIES } from './CategoryBadge';

interface ChartItem {
  category: string;
  amount: number;
  percentage: number;
}

interface AnalyticsChartsProps {
  expenses: any[];
  currency: string;
}

export default function AnalyticsCharts({ expenses, currency }: AnalyticsChartsProps) {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  // Group expenses by category
  const groupedData = expenses.reduce((acc, curr) => {
    const cat = curr.category || 'other';
    acc[cat] = (acc[cat] || 0) + curr.amount;
    return acc;
  }, {} as Record<string, number>);

  const totalAmount = (Object.values(groupedData) as number[]).reduce((a: number, b: number) => a + b, 0) || 1;

  const chartData: ChartItem[] = Object.entries(groupedData).map(([category, amount]) => ({
    category,
    amount: amount as number,
    percentage: Math.round(((amount as number) / totalAmount) * 100)
  })).sort((a, b) => b.amount - a.amount);

  // Fallback for empty screen
  if (expenses.length === 0) {
    return (
      <GlassCard className="p-8 text-center flex flex-col items-center justify-center min-h-[300px]">
        <span className="text-4xl mb-3">📊</span>
        <h3 className="text-white text-lg font-semibold mb-1">No Spending Analytics Yet</h3>
        <p className="text-zinc-400 text-sm max-w-sm">
          Log room rates, teas, or Pokhara trips to visualize SathiSplits analytics!
        </p>
      </GlassCard>
    );
  }

  // Draw pure SVG concentric glowing circle segments or ring chart
  let cumulativePercent = 0;
  const ringRadius = 55;
  const circumference = 2 * Math.PI * ringRadius;

  const colorPalettes: Record<string, string> = {
    food: '#fb923c', // orange-400
    travel: '#22d3ee', // cyan-400
    rent: '#34d399', // emerald-400
    utilities: '#818cf8', // indigo-400
    shopping: '#f472b6', // pink-400
    entertainment: '#c084fc', // violet-400
    other: '#94a3b8' // slate-400
  };

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-6 w-full">
      {/* Circle Distribution Gauge */}
      <GlassCard className="p-5 flex flex-col gap-4">
        <div className="flex items-center justify-between">
          <h4 className="text-white font-medium text-sm flex items-center gap-1.5">
            <span>🔴</span> Category Share ({currency})
          </h4>
          <span className="text-xs text-zinc-400 font-mono">
            Total: {currency} {Math.round(totalAmount).toLocaleString()}
          </span>
        </div>

        <div className="flex flex-col sm:flex-row items-center justify-center gap-6 py-4">
          {/* Radial Ring */}
          <div className="relative w-[150px] h-[150px] flex items-center justify-center">
            <svg className="w-full h-full transform -rotate-90">
              {/* Background Ring */}
              <circle
                cx="75"
                cy="75"
                r={ringRadius}
                fill="transparent"
                stroke="#ffffff08"
                strokeWidth="11"
              />
              {/* Colored Segments */}
              {chartData.map((item, idx) => {
                const strokeDashOffset = circumference - (item.percentage / 100) * circumference;
                const rotation = (cumulativePercent / 100) * 360;
                cumulativePercent += item.percentage;

                const color = colorPalettes[item.category] || '#94a3b8';
                const isHovered = hoveredIdx === idx;

                return (
                  <circle
                    key={item.category}
                    cx="75"
                    cy="75"
                    r={ringRadius}
                    fill="transparent"
                    stroke={color}
                    strokeWidth={isHovered ? "14" : "10"}
                    strokeDasharray={circumference}
                    strokeDashoffset={strokeDashOffset}
                    transform={`rotate(${rotation} 75 75)`}
                    className="transition-all duration-300 stroke-round"
                    onMouseEnter={() => setHoveredIdx(idx)}
                    onMouseLeave={() => setHoveredIdx(null)}
                    style={{ transformOrigin: 'center' }}
                  />
                );
              })}
            </svg>
            <div className="absolute flex flex-col items-center">
              <span className="text-xs text-zinc-400">Main Item</span>
              <span className="text-lg font-bold text-white font-mono">
                {chartData[0]?.percentage || 0}%
              </span>
              <span className="text-[10px] text-zinc-400 capitalize truncate max-w-[80px]">
                {chartData[0]?.category || ''}
              </span>
            </div>
          </div>

          {/* List Legends */}
          <div className="flex flex-col gap-2.5 flex-1 w-full">
            {chartData.map((item, idx) => {
              const conf = CATEGORIES[item.category.toLowerCase()] || CATEGORIES.other;
              const color = colorPalettes[item.category] || '#94a3b8';
              const isHovered = hoveredIdx === idx;

              return (
                <div
                  key={item.category}
                  className={`flex items-center justify-between p-1.5 rounded-lg transition-colors ${
                    isHovered ? 'bg-white/5' : ''
                  }`}
                  onMouseEnter={() => setHoveredIdx(idx)}
                  onMouseLeave={() => setHoveredIdx(null)}
                >
                  <div className="flex items-center gap-2">
                    <span
                      className="w-2.5 h-2.5 rounded-full block shrink-0"
                      style={{ backgroundColor: color }}
                    />
                    <span className="text-xs text-zinc-300 truncate max-w-[100px]">{conf.label}</span>
                  </div>
                  <div className="text-right flex items-center gap-2">
                    <span className="text-[11px] font-mono font-medium text-white">
                      {currency} {Math.round(item.amount).toLocaleString()}
                    </span>
                    <span className="text-[10px] text-zinc-400 font-mono w-7 text-right">
                      {item.percentage}%
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </GlassCard>

      {/* Progress comparative Bars list */}
      <GlassCard className="p-5 flex flex-col gap-4">
        <h4 className="text-white font-medium text-sm flex items-center gap-1.5">
          <span>📈</span> Expense Breakdown Profile
        </h4>

        <div className="flex flex-col gap-3.5 justify-center py-2">
          {chartData.map((item, idx) => {
            const conf = CATEGORIES[item.category.toLowerCase()] || CATEGORIES.other;
            const color = colorPalettes[item.category] || '#94a3b8';

            return (
              <div key={item.category} className="flex flex-col gap-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-zinc-300 font-medium flex items-center gap-1.5">
                    <span>{conf.emoji}</span> {conf.label}
                  </span>
                  <span className="text-white font-mono font-semibold">
                    {currency} {Math.round(item.amount).toLocaleString()}
                  </span>
                </div>
                {/* Custom Gradient Progress line bar */}
                <div className="w-full h-2.5 bg-white/5 rounded-full overflow-hidden relative">
                  <div
                    className="h-full rounded-full transition-all duration-1000"
                    style={{
                      width: `${item.percentage}%`,
                      backgroundColor: color,
                      boxShadow: `0 0 8px ${color}50`
                    }}
                  />
                </div>
                <div className="flex items-center justify-between text-[10px] text-zinc-500 font-mono">
                  <span>Relative Share</span>
                  <span>{item.percentage}%</span>
                </div>
              </div>
            );
          })}
        </div>
      </GlassCard>
    </div>
  );
}
