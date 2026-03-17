import { useEffect, useState } from 'react'
import { api } from '../api/client'

export default function Library() {
  const [skills, setSkills] = useState<any[]>([])
  const [selectedSkill, setSelectedSkill] = useState<any>(null)
  const [history, setHistory] = useState<any[]>([])

  useEffect(() => { api.skills.list().then(setSkills) }, [])

  const selectSkill = async (name: string) => {
    const [skill, hist] = await Promise.all([
      api.skills.get(name),
      fetch(`/api/skills/${name}/history`).then(r => r.json()),
    ])
    setSelectedSkill(skill)
    setHistory(hist)
  }

  return (
    <div>
      <h2 className="text-2xl font-bold text-white mb-6">Skill Library</h2>
      <div className="grid grid-cols-3 gap-4">
        <div>
          <div className="bg-gray-900 border border-gray-800 rounded-lg overflow-hidden">
            {skills.length === 0 ? <p className="p-4 text-gray-600 text-sm">No skills in the store yet</p>
              : skills.map(skill => (
                <button key={skill.name} onClick={() => selectSkill(skill.name)}
                  className={`w-full text-left p-3 border-b border-gray-800/50 hover:bg-gray-800/50 transition-colors ${selectedSkill?.name === skill.name ? 'bg-blue-900/20' : ''}`}>
                  <p className="text-sm font-medium text-gray-300">{skill.name}</p>
                  <p className="text-xs text-gray-600 truncate">{skill.path}</p>
                </button>
              ))}
          </div>
        </div>
        <div className="col-span-2">
          {selectedSkill ? (
            <div className="space-y-4">
              <div className="bg-gray-900 border border-gray-800 rounded-lg p-4">
                <h3 className="text-sm font-medium text-gray-300 mb-3">Current Version</h3>
                <pre className="text-xs text-gray-400 bg-gray-950 rounded p-3 overflow-auto max-h-64 font-mono">{selectedSkill.content}</pre>
              </div>
              <div className="bg-gray-900 border border-gray-800 rounded-lg p-4">
                <h3 className="text-sm font-medium text-gray-300 mb-3">Version History</h3>
                {history.length === 0 ? <p className="text-gray-600 text-sm">No history</p>
                  : <div className="space-y-2">
                    {history.map((entry: any, i: number) => (
                      <div key={i} className="flex items-center gap-3 text-sm">
                        <span className="text-gray-600 font-mono text-xs">{entry.hash}</span>
                        <span className="text-gray-400 flex-1">{entry.message}</span>
                        <span className="text-gray-600 text-xs">{new Date(entry.date).toLocaleDateString()}</span>
                      </div>
                    ))}
                  </div>}
              </div>
            </div>
          ) : <p className="text-gray-600 text-sm">Select a skill to view details</p>}
        </div>
      </div>
    </div>
  )
}
