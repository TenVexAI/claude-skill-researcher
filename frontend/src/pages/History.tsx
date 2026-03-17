import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { api } from '../api/client'

export default function History() {
  const [params] = useSearchParams()
  const expId = params.get('id')
  const [experiments, setExperiments] = useState<any[]>([])
  const [selectedExp, setSelectedExp] = useState<string | null>(expId)
  const [iterations, setIterations] = useState<any[]>([])
  const [selectedIteration, setSelectedIteration] = useState<any>(null)
  const [filter, setFilter] = useState<'all' | 'kept'>('all')

  useEffect(() => { api.experiments.list().then(setExperiments) }, [])
  useEffect(() => { if (selectedExp) api.experiments.iterations(selectedExp).then(setIterations) }, [selectedExp])

  const filtered = filter === 'kept' ? iterations.filter(it => it.decision === 'keep') : iterations

  return (
    <div>
      <h2 className="text-2xl font-bold text-white mb-6">Experiment History</h2>
      <div className="flex gap-4 mb-4">
        <select value={selectedExp || ''} onChange={e => setSelectedExp(e.target.value || null)}
          className="bg-gray-800 border border-gray-700 rounded px-3 py-2 text-sm text-white">
          <option value="">Select experiment...</option>
          {experiments.map(exp => <option key={exp.id} value={exp.id}>{exp.id} - {exp.skill_path}</option>)}
        </select>
        <div className="flex gap-1">
          <button onClick={() => setFilter('all')} className={`px-3 py-2 rounded text-sm ${filter === 'all' ? 'bg-blue-600 text-white' : 'bg-gray-800 text-gray-400'}`}>All</button>
          <button onClick={() => setFilter('kept')} className={`px-3 py-2 rounded text-sm ${filter === 'kept' ? 'bg-green-600 text-white' : 'bg-gray-800 text-gray-400'}`}>Kept Only</button>
        </div>
      </div>
      {selectedExp && (
        <div className="grid grid-cols-3 gap-4">
          <div className="col-span-2">
            <div className="bg-gray-900 border border-gray-800 rounded-lg overflow-hidden">
              <table className="w-full text-sm">
                <thead><tr className="border-b border-gray-800 text-gray-500 text-xs">
                  <th className="text-left p-3">#</th><th className="text-left p-3">Mutation</th>
                  <th className="text-right p-3">Score</th><th className="text-center p-3">Decision</th>
                </tr></thead>
                <tbody>
                  {filtered.map(it => (
                    <tr key={it.number} onClick={() => setSelectedIteration(it)}
                      className={`border-b border-gray-800/50 cursor-pointer hover:bg-gray-800/50 transition-colors ${selectedIteration?.number === it.number ? 'bg-blue-900/20' : ''}`}>
                      <td className="p-3 text-gray-400">{it.number}</td>
                      <td className="p-3 text-gray-300">{it.mutation_description}</td>
                      <td className="p-3 text-right text-gray-300">{(it.composite_score * 100).toFixed(1)}%</td>
                      <td className="p-3 text-center">
                        <span className={`text-xs font-medium ${it.decision === 'keep' ? 'text-green-400' : 'text-red-400'}`}>{it.decision}</span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
          <div>
            {selectedIteration ? (
              <div className="bg-gray-900 border border-gray-800 rounded-lg p-4 space-y-3">
                <h3 className="font-medium text-white">Iteration {selectedIteration.number}</h3>
                <div className="text-sm text-gray-400">
                  <p><span className="text-gray-500">Score:</span> {(selectedIteration.composite_score * 100).toFixed(1)}%</p>
                  <p><span className="text-gray-500">Test:</span> {(selectedIteration.test_score * 100).toFixed(1)}%</p>
                  <p><span className="text-gray-500">Judge:</span> {selectedIteration.judge_score}/10</p>
                  <p><span className="text-gray-500">Decision:</span> {selectedIteration.decision}</p>
                </div>
                <div><p className="text-xs text-gray-500 mb-1">Reasoning</p><p className="text-sm text-gray-300">{selectedIteration.reasoning}</p></div>
                <div><p className="text-xs text-gray-500 mb-1">Diff</p>
                  <pre className="text-xs text-gray-400 bg-gray-950 rounded p-2 overflow-auto max-h-48">{selectedIteration.skill_diff}</pre>
                </div>
              </div>
            ) : <p className="text-gray-600 text-sm">Click an iteration to view details</p>}
          </div>
        </div>
      )}
    </div>
  )
}
