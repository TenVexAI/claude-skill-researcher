import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { api } from '../api/client'

export default function Home() {
  const [experiments, setExperiments] = useState<any[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    api.experiments.list()
      .then(setExperiments)
      .catch(() => setExperiments([]))
      .finally(() => setLoading(false))
  }, [])

  return (
    <div>
      <div className="flex items-center justify-between mb-8">
        <div>
          <h2 className="text-2xl font-bold text-white">Research Projects</h2>
          <p className="text-gray-500 mt-1">Self-improving skill experiments</p>
        </div>
        <Link
          to="/setup"
          className="px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white rounded-lg text-sm font-medium transition-colors"
        >
          New Research
        </Link>
      </div>

      {loading ? (
        <p className="text-gray-500">Loading...</p>
      ) : experiments.length === 0 ? (
        <div className="text-center py-20 text-gray-600">
          <p className="text-lg mb-2">No experiments yet</p>
          <p className="text-sm">Start a new research project to improve a skill</p>
        </div>
      ) : (
        <div className="grid gap-4">
          {experiments.map((exp) => (
            <Link
              key={exp.id}
              to={`/run?id=${exp.id}`}
              className="block bg-gray-900 border border-gray-800 rounded-lg p-4 hover:border-gray-700 transition-colors"
            >
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="font-medium text-white">{exp.skill_path}</h3>
                  <p className="text-sm text-gray-500 mt-1">ID: {exp.id}</p>
                </div>
                <div className="text-right">
                  <span className={`inline-block px-2 py-1 rounded text-xs font-medium ${
                    exp.status === 'running' ? 'bg-green-900/50 text-green-400' :
                    exp.status === 'completed' ? 'bg-blue-900/50 text-blue-400' :
                    exp.status === 'paused' ? 'bg-yellow-900/50 text-yellow-400' :
                    'bg-gray-800 text-gray-400'
                  }`}>
                    {exp.status}
                  </span>
                  {exp.best_score != null && (
                    <p className="text-sm text-gray-400 mt-1">
                      Best: {(exp.best_score * 100).toFixed(1)}%
                    </p>
                  )}
                </div>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  )
}
