import { DollarSign, TrendingUp } from 'lucide-react'

interface Props {
  totalCost: number
  iterationCost: number
  maxCost: number | null
}

export default function CostTracker({ totalCost, iterationCost, maxCost }: Props) {
  const pct = maxCost && maxCost > 0 ? (totalCost / maxCost) * 100 : 0
  const isNearLimit = maxCost && maxCost > 0 && pct >= 80

  return (
    <div className="bg-gray-900 border border-gray-800 rounded-lg p-4">
      <div className="flex items-center gap-2 mb-3">
        <DollarSign size={14} className="text-gray-400" />
        <h3 className="text-sm font-medium text-gray-300">API Cost</h3>
      </div>
      <div className="grid grid-cols-3 gap-3">
        <div className="text-center p-2 bg-gray-800/50 rounded-lg">
          <p className="text-xs text-gray-500 mb-1">Total Spent</p>
          <p className={`text-lg font-bold ${isNearLimit ? 'text-orange-400' : 'text-white'}`}>
            {formatCost(totalCost)}
          </p>
        </div>
        <div className="text-center p-2 bg-gray-800/50 rounded-lg">
          <p className="text-xs text-gray-500 mb-1">Last Iteration</p>
          <p className="text-lg font-bold text-gray-300">{formatCost(iterationCost)}</p>
        </div>
        <div className="text-center p-2 bg-gray-800/50 rounded-lg">
          <p className="text-xs text-gray-500 mb-1">Budget</p>
          <p className="text-lg font-bold text-gray-300">
            {maxCost && maxCost > 0 ? formatCost(maxCost) : 'No limit'}
          </p>
        </div>
      </div>
      {maxCost != null && maxCost > 0 && (
        <div className="mt-3">
          <div className="flex items-center justify-between text-xs text-gray-500 mb-1">
            <span>Budget used</span>
            <span>{pct.toFixed(1)}%</span>
          </div>
          <div className="w-full h-1.5 bg-gray-800 rounded-full overflow-hidden">
            <div
              className={`h-full rounded-full transition-all duration-300 ${
                pct >= 90 ? 'bg-red-500' : pct >= 70 ? 'bg-orange-500' : 'bg-green-500'
              }`}
              style={{ width: `${Math.min(pct, 100)}%` }}
            />
          </div>
        </div>
      )}
    </div>
  )
}

function formatCost(cost: number): string {
  if (cost === 0) return '$0.00'
  if (cost < 0.01) return `$${cost.toFixed(4)}`
  return `$${cost.toFixed(2)}`
}
