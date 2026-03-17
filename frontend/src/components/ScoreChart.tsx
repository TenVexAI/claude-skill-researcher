import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, ReferenceLine } from 'recharts'

interface Props {
  iterations: Array<{ number: number; composite_score: number; decision: string }>
  bestScore: number | null
}

export default function ScoreChart({ iterations, bestScore }: Props) {
  const data = iterations.map(it => ({
    iteration: it.number,
    score: it.composite_score * 100,
    kept: it.decision === 'keep',
  }))

  return (
    <div className="bg-gray-900 border border-gray-800 rounded-lg p-4">
      <h3 className="text-sm font-medium text-gray-300 mb-3">Score Over Time</h3>
      <ResponsiveContainer width="100%" height={250}>
        <LineChart data={data}>
          <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
          <XAxis dataKey="iteration" stroke="#6b7280" fontSize={12} />
          <YAxis stroke="#6b7280" fontSize={12} domain={[0, 100]} />
          <Tooltip contentStyle={{ backgroundColor: '#1f2937', border: '1px solid #374151', borderRadius: '8px' }} labelStyle={{ color: '#9ca3af' }} />
          {bestScore != null && <ReferenceLine y={bestScore * 100} stroke="#22c55e" strokeDasharray="5 5" />}
          <Line type="monotone" dataKey="score" stroke="#3b82f6" strokeWidth={2}
            dot={({ cx, cy, payload }: any) => (
              <circle key={payload.iteration} cx={cx} cy={cy} r={4} fill={payload.kept ? '#22c55e' : '#ef4444'} stroke="none" />
            )} />
        </LineChart>
      </ResponsiveContainer>
    </div>
  )
}
