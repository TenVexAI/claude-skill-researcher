import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { api } from '../api/client'

export default function Setup() {
  const navigate = useNavigate()
  const [skillPath, setSkillPath] = useState('')
  const [skillContent, setSkillContent] = useState('')
  const [criteria, setCriteria] = useState([
    { name: 'accuracy', weight: 3, description: 'Does the output correctly accomplish the task?' },
    { name: 'conciseness', weight: 2, description: 'Is the output focused without unnecessary verbosity?' },
  ])
  const [hints, setHints] = useState('')
  const [testWeight, setTestWeight] = useState(50)
  const [researchProgram, setResearchProgram] = useState('')
  const [generating, setGenerating] = useState(false)
  const [step, setStep] = useState<'config' | 'program'>('config')

  const handleGenerateProgram = async () => {
    setGenerating(true)
    try {
      const result = await api.research.generate({
        skill_content: skillContent,
        eval_criteria: criteria.map(c => c.name),
        hints: hints.split('\n').filter(h => h.trim()),
      })
      setResearchProgram(JSON.stringify(result, null, 2))
      setStep('program')
    } catch (err) {
      console.error('Failed to generate research program:', err)
    } finally {
      setGenerating(false)
    }
  }

  const handleStart = async () => {
    const exp = await api.experiments.create({
      skill_path: skillPath,
      config: { test_weight: testWeight / 100, judge_weight: 1 - testWeight / 100, criteria },
    })
    navigate(`/run?id=${exp.id}`)
  }

  const addCriterion = () => setCriteria([...criteria, { name: '', weight: 1, description: '' }])
  const updateCriterion = (idx: number, field: string, value: any) =>
    setCriteria(criteria.map((c, i) => i === idx ? { ...c, [field]: value } : c))
  const removeCriterion = (idx: number) => setCriteria(criteria.filter((_, i) => i !== idx))

  return (
    <div className="max-w-3xl">
      <h2 className="text-2xl font-bold text-white mb-6">New Research</h2>

      {step === 'config' && (
        <div className="space-y-6">
          <section className="bg-gray-900 border border-gray-800 rounded-lg p-5">
            <h3 className="text-sm font-medium text-gray-300 mb-3">Skill File</h3>
            <input type="text" value={skillPath} onChange={e => setSkillPath(e.target.value)}
              placeholder="Path to .md skill file"
              className="w-full bg-gray-800 border border-gray-700 rounded px-3 py-2 text-sm text-white placeholder-gray-500" />
            <textarea value={skillContent} onChange={e => setSkillContent(e.target.value)}
              placeholder="Paste skill content here (or load from path above)" rows={8}
              className="w-full mt-3 bg-gray-800 border border-gray-700 rounded px-3 py-2 text-sm text-white placeholder-gray-500 font-mono" />
          </section>

          <section className="bg-gray-900 border border-gray-800 rounded-lg p-5">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-sm font-medium text-gray-300">Judge Criteria</h3>
              <button onClick={addCriterion} className="text-xs text-blue-400 hover:text-blue-300">+ Add criterion</button>
            </div>
            <div className="space-y-3">
              {criteria.map((c, i) => (
                <div key={i} className="flex gap-2 items-start">
                  <input value={c.name} onChange={e => updateCriterion(i, 'name', e.target.value)} placeholder="Name"
                    className="w-32 bg-gray-800 border border-gray-700 rounded px-2 py-1 text-sm text-white" />
                  <input type="number" value={c.weight} onChange={e => updateCriterion(i, 'weight', Number(e.target.value))} min={1} max={10}
                    className="w-16 bg-gray-800 border border-gray-700 rounded px-2 py-1 text-sm text-white" />
                  <input value={c.description} onChange={e => updateCriterion(i, 'description', e.target.value)} placeholder="Description"
                    className="flex-1 bg-gray-800 border border-gray-700 rounded px-2 py-1 text-sm text-white" />
                  <button onClick={() => removeCriterion(i)} className="text-gray-600 hover:text-red-400 text-sm px-1">x</button>
                </div>
              ))}
            </div>
          </section>

          <section className="bg-gray-900 border border-gray-800 rounded-lg p-5">
            <h3 className="text-sm font-medium text-gray-300 mb-3">Score Weights</h3>
            <div className="flex items-center gap-4">
              <span className="text-sm text-gray-400 w-24">Tests: {testWeight}%</span>
              <input type="range" min={0} max={100} value={testWeight} onChange={e => setTestWeight(Number(e.target.value))} className="flex-1" />
              <span className="text-sm text-gray-400 w-24">Judge: {100 - testWeight}%</span>
            </div>
          </section>

          <section className="bg-gray-900 border border-gray-800 rounded-lg p-5">
            <h3 className="text-sm font-medium text-gray-300 mb-3">Hints (optional)</h3>
            <textarea value={hints} onChange={e => setHints(e.target.value)}
              placeholder={"One hint per line, e.g.:\nFocus on edge case handling\nMake the output more concise"} rows={4}
              className="w-full bg-gray-800 border border-gray-700 rounded px-3 py-2 text-sm text-white placeholder-gray-500" />
          </section>

          <button onClick={handleGenerateProgram} disabled={!skillContent || generating}
            className="w-full py-3 bg-blue-600 hover:bg-blue-500 disabled:bg-gray-700 disabled:text-gray-500 text-white rounded-lg font-medium transition-colors">
            {generating ? 'Generating Research Program...' : 'Generate Research Program'}
          </button>
        </div>
      )}

      {step === 'program' && (
        <div className="space-y-6">
          <section className="bg-gray-900 border border-gray-800 rounded-lg p-5">
            <h3 className="text-sm font-medium text-gray-300 mb-3">Research Program</h3>
            <p className="text-xs text-gray-500 mb-3">Review and edit the generated research program</p>
            <textarea value={researchProgram} onChange={e => setResearchProgram(e.target.value)} rows={20}
              className="w-full bg-gray-800 border border-gray-700 rounded px-3 py-2 text-sm text-white font-mono" />
          </section>
          <div className="flex gap-3">
            <button onClick={() => setStep('config')}
              className="flex-1 py-3 bg-gray-800 hover:bg-gray-700 text-gray-300 rounded-lg font-medium transition-colors">Back</button>
            <button onClick={handleStart}
              className="flex-1 py-3 bg-green-600 hover:bg-green-500 text-white rounded-lg font-medium transition-colors">Start Research</button>
          </div>
        </div>
      )}
    </div>
  )
}
