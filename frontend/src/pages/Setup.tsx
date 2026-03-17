import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Plus, X, FolderOpen, Info } from 'lucide-react'
import { api } from '../api/client'

export default function Setup() {
  const navigate = useNavigate()
  const [skillPath, setSkillPath] = useState('')
  const [skillContent, setSkillContent] = useState('')
  const [assetPaths, setAssetPaths] = useState<string[]>([])
  const [newAssetPath, setNewAssetPath] = useState('')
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
      config: {
        test_weight: testWeight / 100,
        judge_weight: 1 - testWeight / 100,
        criteria,
        asset_paths: assetPaths,
      },
    })
    navigate(`/run?id=${exp.id}`)
  }

  const addCriterion = () => setCriteria([...criteria, { name: '', weight: 1, description: '' }])
  const updateCriterion = (idx: number, field: string, value: any) =>
    setCriteria(criteria.map((c, i) => i === idx ? { ...c, [field]: value } : c))
  const removeCriterion = (idx: number) => setCriteria(criteria.filter((_, i) => i !== idx))

  const addAssetPath = () => {
    if (newAssetPath.trim() && !assetPaths.includes(newAssetPath.trim())) {
      setAssetPaths([...assetPaths, newAssetPath.trim()])
      setNewAssetPath('')
    }
  }
  const removeAssetPath = (idx: number) => setAssetPaths(assetPaths.filter((_, i) => i !== idx))

  const totalWeight = criteria.reduce((sum, c) => sum + c.weight, 0)

  return (
    <div className="max-w-3xl">
      <h2 className="text-2xl font-bold text-white mb-6">New Research</h2>

      {step === 'config' && (
        <div className="space-y-6">
          {/* Skill File */}
          <section className="bg-gray-900 border border-gray-800 rounded-lg p-5">
            <h3 className="text-sm font-medium text-gray-300 mb-3">Skill File</h3>
            <input type="text" value={skillPath} onChange={e => setSkillPath(e.target.value)}
              placeholder="Path to .md skill file"
              className="w-full bg-gray-800 border border-gray-700 rounded px-3 py-2 text-sm text-white placeholder-gray-500" />
            <textarea value={skillContent} onChange={e => setSkillContent(e.target.value)}
              placeholder="Paste skill content here (or load from path above)" rows={8}
              className="w-full mt-3 bg-gray-800 border border-gray-700 rounded px-3 py-2 text-sm text-white placeholder-gray-500 font-mono" />
          </section>

          {/* Skill Assets */}
          <section className="bg-gray-900 border border-gray-800 rounded-lg p-5">
            <div className="flex items-center gap-2 mb-1">
              <FolderOpen size={14} className="text-gray-400" />
              <h3 className="text-sm font-medium text-gray-300">Skill Assets</h3>
              <span className="text-xs text-gray-600">(optional)</span>
            </div>
            <p className="text-xs text-gray-500 mb-3">
              If your skill references external scripts, templates, or documentation folders,
              add their paths here. These directories will be included as context during mutation
              so the researcher understands the full skill ecosystem.
            </p>
            {assetPaths.length > 0 && (
              <div className="space-y-2 mb-3">
                {assetPaths.map((p, i) => (
                  <div key={i} className="flex items-center gap-2 bg-gray-800/50 rounded px-3 py-1.5">
                    <FolderOpen size={12} className="text-gray-500 flex-shrink-0" />
                    <span className="text-sm text-gray-300 flex-1 font-mono truncate">{p}</span>
                    <button onClick={() => removeAssetPath(i)} className="text-gray-600 hover:text-red-400">
                      <X size={14} />
                    </button>
                  </div>
                ))}
              </div>
            )}
            <div className="flex gap-2">
              <input value={newAssetPath} onChange={e => setNewAssetPath(e.target.value)}
                onKeyDown={e => e.key === 'Enter' && addAssetPath()}
                placeholder="Path to scripts/, docs/, or other supporting files"
                className="flex-1 bg-gray-800 border border-gray-700 rounded px-3 py-1.5 text-sm text-white placeholder-gray-500 font-mono" />
              <button onClick={addAssetPath} disabled={!newAssetPath.trim()}
                className="flex items-center gap-1 px-3 py-1.5 bg-gray-800 hover:bg-gray-700 disabled:opacity-50 text-gray-400 rounded text-sm transition-colors">
                <Plus size={14} /> Add
              </button>
            </div>
          </section>

          {/* Judge Criteria */}
          <section className="bg-gray-900 border border-gray-800 rounded-lg p-5">
            <div className="flex items-center justify-between mb-2">
              <h3 className="text-sm font-medium text-gray-300">Judge Criteria</h3>
              <button onClick={addCriterion} className="flex items-center gap-1 text-xs text-blue-400 hover:text-blue-300">
                <Plus size={12} /> Add criterion
              </button>
            </div>
            <p className="text-xs text-gray-500 mb-3">
              Define what the LLM judge evaluates. Each criterion has a <strong className="text-gray-400">weight</strong> that
              determines its relative importance in the final score.
            </p>

            {/* Column headers */}
            <div className="flex gap-2 items-center mb-2 px-0.5">
              <span className="w-32 text-xs text-gray-600 uppercase tracking-wider">Name</span>
              <span className="w-20 text-xs text-gray-600 uppercase tracking-wider flex items-center gap-1">
                Weight
                <span className="relative group">
                  <Info size={10} className="text-gray-600 cursor-help" />
                  <span className="absolute bottom-full left-1/2 -translate-x-1/2 mb-1 px-2 py-1 bg-gray-700 text-gray-300 text-xs rounded whitespace-nowrap opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none">
                    Higher weight = more influence on final score
                  </span>
                </span>
              </span>
              <span className="flex-1 text-xs text-gray-600 uppercase tracking-wider">Description</span>
              <span className="w-6"></span>
            </div>

            <div className="space-y-2">
              {criteria.map((c, i) => (
                <div key={i} className="flex gap-2 items-start">
                  <input value={c.name} onChange={e => updateCriterion(i, 'name', e.target.value)} placeholder="Name"
                    className="w-32 bg-gray-800 border border-gray-700 rounded px-2 py-1.5 text-sm text-white" />
                  <div className="w-20 relative">
                    <input type="number" value={c.weight} onChange={e => updateCriterion(i, 'weight', Number(e.target.value))} min={1} max={10}
                      className="w-full bg-gray-800 border border-gray-700 rounded px-2 py-1.5 text-sm text-white" />
                    {totalWeight > 0 && (
                      <span className="absolute -bottom-4 left-0 text-xs text-gray-600">
                        {Math.round((c.weight / totalWeight) * 100)}%
                      </span>
                    )}
                  </div>
                  <input value={c.description} onChange={e => updateCriterion(i, 'description', e.target.value)} placeholder="What should the judge evaluate?"
                    className="flex-1 bg-gray-800 border border-gray-700 rounded px-2 py-1.5 text-sm text-white" />
                  <button onClick={() => removeCriterion(i)} className="text-gray-600 hover:text-red-400 mt-1">
                    <X size={14} />
                  </button>
                </div>
              ))}
            </div>

            {criteria.length > 0 && (
              <p className="text-xs text-gray-600 mt-5">
                Weights are relative: a criterion with weight 3 has {totalWeight > 0 ? `${Math.round((3 / totalWeight) * 100)}%` : '—'} influence
                vs. weight 1 at {totalWeight > 0 ? `${Math.round((1 / totalWeight) * 100)}%` : '—'}.
              </p>
            )}
          </section>

          {/* Score Weights */}
          <section className="bg-gray-900 border border-gray-800 rounded-lg p-5">
            <h3 className="text-sm font-medium text-gray-300 mb-3">Score Weights</h3>
            <p className="text-xs text-gray-500 mb-3">
              Balance between objective test case results and subjective LLM judge scores.
            </p>
            <div className="flex items-center gap-4">
              <span className="text-sm text-gray-400 w-24">Tests: {testWeight}%</span>
              <input type="range" min={0} max={100} value={testWeight} onChange={e => setTestWeight(Number(e.target.value))} className="flex-1" />
              <span className="text-sm text-gray-400 w-24">Judge: {100 - testWeight}%</span>
            </div>
          </section>

          {/* Hints */}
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
