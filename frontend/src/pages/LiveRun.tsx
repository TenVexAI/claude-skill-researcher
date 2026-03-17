import { useSearchParams } from 'react-router-dom'
import { useExperiment } from '../hooks/useExperiment'
import { useWebSocket } from '../hooks/useWebSocket'
import { useEffect, useState } from 'react'
import ScoreChart from '../components/ScoreChart'
import EvalBreakdown from '../components/EvalBreakdown'
import Controls from '../components/Controls'
import SkillDiff from '../components/SkillDiff'

export default function LiveRun() {
  const [params] = useSearchParams()
  const expId = params.get('id')
  const { experiment, iterations, refresh } = useExperiment(expId)
  const { events } = useWebSocket()
  const [logs, setLogs] = useState<string[]>([])
  const [status, setStatus] = useState('setup')

  useEffect(() => {
    const latest = events[events.length - 1]
    if (!latest || latest.experiment_id !== expId) return
    if (latest.type === 'status') setStatus(latest.status)
    if (latest.type === 'iteration_complete') refresh()
    if (latest.type === 'log' || latest.type === 'adapt')
      setLogs(prev => [...prev.slice(-50), latest.message || latest.analysis || JSON.stringify(latest)])
  }, [events, expId, refresh])

  const latestIteration = iterations[iterations.length - 1]

  if (!expId) return <p className="text-gray-500">No experiment selected. Go to Home to pick one.</p>

  return (
    <div className="space-y-4">
      <h2 className="text-2xl font-bold text-white">
        Live Run
        {experiment && <span className="text-gray-500 text-base ml-3">{experiment.skill_path}</span>}
      </h2>
      <Controls status={status} iteration={iterations.length}
        maxIterations={experiment?.config ? JSON.parse(experiment.config).max_iterations || 50 : 50} />
      <div className="grid grid-cols-2 gap-4">
        <ScoreChart iterations={iterations} bestScore={experiment?.best_score} />
        {latestIteration && (
          <EvalBreakdown testScore={latestIteration.test_score} judgeScore={latestIteration.judge_score}
            compositeScore={latestIteration.composite_score}
            judgeDetails={latestIteration.judge_details ? JSON.parse(latestIteration.judge_details) : {}} />
        )}
      </div>
      {latestIteration && (
        <SkillDiff oldContent={latestIteration.skill_diff || ''} newContent={latestIteration.mutation_description || ''}
          title={`Iteration ${latestIteration.number}: ${latestIteration.mutation_description}`} />
      )}
      <div className="bg-gray-900 border border-gray-800 rounded-lg p-4">
        <h3 className="text-sm font-medium text-gray-300 mb-3">Log Stream</h3>
        <div className="bg-gray-950 rounded p-3 font-mono text-xs text-gray-400 h-48 overflow-auto">
          {logs.length === 0 ? <p className="text-gray-600">Waiting for events...</p>
            : logs.map((log, i) => <div key={i} className="mb-1">{log}</div>)}
        </div>
      </div>
    </div>
  )
}
