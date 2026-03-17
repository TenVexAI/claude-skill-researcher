interface Props {
  testScore: number
  judgeScore: number
  compositeScore: number
  judgeDetails?: any
}

export default function EvalBreakdown({ testScore, judgeScore, compositeScore, judgeDetails }: Props) {
  const criteria = judgeDetails?.criteria || {}

  return (
    <div className="bg-gray-900 border border-gray-800 rounded-lg p-4">
      <h3 className="text-sm font-medium text-gray-300 mb-3">Eval Breakdown</h3>
      <div className="grid grid-cols-3 gap-3 mb-4">
        <ScoreBox label="Composite" value={compositeScore} />
        <ScoreBox label="Test Cases" value={testScore} />
        <ScoreBox label="Judge Avg" value={judgeScore / 10} />
      </div>
      {Object.keys(criteria).length > 0 && (
        <div className="space-y-2">
          {Object.entries(criteria).map(([name, data]: [string, any]) => (
            <div key={name} className="flex items-center justify-between text-sm">
              <span className="text-gray-400">{name}</span>
              <div className="flex items-center gap-2">
                <div className="w-24 h-2 bg-gray-800 rounded-full overflow-hidden">
                  <div className="h-full bg-blue-500 rounded-full" style={{ width: `${(data.score / 10) * 100}%` }} />
                </div>
                <span className="text-gray-300 w-8 text-right">{data.score}/10</span>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

function ScoreBox({ label, value }: { label: string; value: number }) {
  const pct = (value * 100).toFixed(1)
  const color = value >= 0.8 ? 'text-green-400' : value >= 0.6 ? 'text-yellow-400' : 'text-red-400'
  return (
    <div className="text-center p-3 bg-gray-800/50 rounded-lg">
      <p className="text-xs text-gray-500 mb-1">{label}</p>
      <p className={`text-xl font-bold ${color}`}>{pct}%</p>
    </div>
  )
}
