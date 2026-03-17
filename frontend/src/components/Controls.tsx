import { useState } from 'react'
import { api } from '../api/client'

interface Props {
  status: string
  iteration: number
  maxIterations: number
}

export default function Controls({ status, iteration, maxIterations }: Props) {
  const [hint, setHint] = useState('')

  const handleHint = async () => {
    if (hint.trim()) {
      await api.control.hint(hint.trim())
      setHint('')
    }
  }

  return (
    <div className="bg-gray-900 border border-gray-800 rounded-lg p-4">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-3">
          <span className={`inline-block w-2 h-2 rounded-full ${
            status === 'running' ? 'bg-green-400 animate-pulse' :
            status === 'paused' ? 'bg-yellow-400' : 'bg-gray-600'
          }`} />
          <span className="text-sm font-medium text-gray-300 capitalize">{status}</span>
          <span className="text-sm text-gray-500">Iteration {iteration} / {maxIterations}</span>
        </div>
        <div className="flex gap-2">
          {status === 'running' && (
            <button onClick={() => api.control.pause()}
              className="px-3 py-1.5 bg-yellow-600/20 text-yellow-400 hover:bg-yellow-600/30 rounded text-sm transition-colors">Pause</button>
          )}
          {status === 'paused' && (
            <button onClick={() => api.control.resume()}
              className="px-3 py-1.5 bg-green-600/20 text-green-400 hover:bg-green-600/30 rounded text-sm transition-colors">Resume</button>
          )}
          <button onClick={() => api.control.stop()}
            className="px-3 py-1.5 bg-red-600/20 text-red-400 hover:bg-red-600/30 rounded text-sm transition-colors">Stop</button>
        </div>
      </div>
      <div className="w-full h-1.5 bg-gray-800 rounded-full mb-4 overflow-hidden">
        <div className="h-full bg-blue-500 rounded-full transition-all duration-300" style={{ width: `${(iteration / maxIterations) * 100}%` }} />
      </div>
      <div className="flex gap-2">
        <input value={hint} onChange={e => setHint(e.target.value)} onKeyDown={e => e.key === 'Enter' && handleHint()}
          placeholder="Add a hint to steer the research..."
          className="flex-1 bg-gray-800 border border-gray-700 rounded px-3 py-1.5 text-sm text-white placeholder-gray-500" />
        <button onClick={handleHint} disabled={!hint.trim()}
          className="px-3 py-1.5 bg-blue-600/20 text-blue-400 hover:bg-blue-600/30 disabled:opacity-50 rounded text-sm transition-colors">Send</button>
      </div>
    </div>
  )
}
