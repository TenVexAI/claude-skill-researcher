import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { Plus, X, FolderOpen, Info, Cpu, FileText, RefreshCw } from 'lucide-react'
import { api } from '../api/client'

const CLAUDE_MODELS = [
  { id: 'claude-opus-4-6', label: 'Opus 4.6', desc: 'Most capable, highest cost' },
  { id: 'claude-sonnet-4-6', label: 'Sonnet 4.6', desc: 'Best balance of speed and quality' },
  { id: 'claude-haiku-4-5', label: 'Haiku 4.5', desc: 'Fastest, lowest cost' },
]

export default function Setup() {
  const navigate = useNavigate()

  // Skill source
  const [sourceMode, setSourceMode] = useState<'folder' | 'paste'>('folder')
  const [skillFolders, setSkillFolders] = useState<any[]>([])
  const [selectedFolder, setSelectedFolder] = useState<any>(null)
  const [folderPath, setFolderPath] = useState('')
  const [skillContent, setSkillContent] = useState('')
  const [loadedAssets, setLoadedAssets] = useState<Record<string, string>>({})
  const [loadingFolder, setLoadingFolder] = useState(false)

  // Eval config
  const [criteria, setCriteria] = useState([
    { name: 'accuracy', weight: 3, description: 'Does the output correctly accomplish the task?' },
    { name: 'conciseness', weight: 2, description: 'Is the output focused without unnecessary verbosity?' },
  ])
  const [hints, setHints] = useState('')
  const [testWeight, setTestWeight] = useState(50)

  // Model selection
  const [modelMutation, setModelMutation] = useState('claude-sonnet-4-6')
  const [modelJudge, setModelJudge] = useState('claude-sonnet-4-6')
  const [modelResearch, setModelResearch] = useState('claude-sonnet-4-6')

  // Cost limit
  const [maxCost, setMaxCost] = useState('')
  const [maxIterations, setMaxIterations] = useState('50')

  // Research program
  const [researchProgram, setResearchProgram] = useState('')
  const [generating, setGenerating] = useState(false)
  const [step, setStep] = useState<'config' | 'program'>('config')

  useEffect(() => {
    api.skills.folders().then(setSkillFolders).catch(() => {})
  }, [])

  const loadFolder = async (path: string) => {
    setLoadingFolder(true)
    try {
      const result = await api.skills.loadFolder(path)
      setSelectedFolder(result)
      setSkillContent(result.skill_content)
      setLoadedAssets(result.assets || {})
      setFolderPath(path)
    } catch (err) {
      console.error('Failed to load skill folder:', err)
    } finally {
      setLoadingFolder(false)
    }
  }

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
      skill_path: folderPath || 'paste',
      config: {
        test_weight: testWeight / 100,
        judge_weight: 1 - testWeight / 100,
        criteria,
        models: { mutation: modelMutation, judge: modelJudge, research: modelResearch },
        max_cost: maxCost ? parseFloat(maxCost) : 0,
        max_iterations: maxIterations ? parseInt(maxIterations) : 50,
      },
    })
    navigate(`/run?id=${exp.id}`)
  }

  const addCriterion = () => setCriteria([...criteria, { name: '', weight: 1, description: '' }])
  const updateCriterion = (idx: number, field: string, value: any) =>
    setCriteria(criteria.map((c, i) => i === idx ? { ...c, [field]: value } : c))
  const removeCriterion = (idx: number) => setCriteria(criteria.filter((_, i) => i !== idx))

  const totalWeight = criteria.reduce((sum, c) => sum + c.weight, 0)

  return (
    <div className="max-w-3xl">
      <h2 className="text-2xl font-bold text-white mb-6">New Research</h2>

      {step === 'config' && (
        <div className="space-y-6">
          {/* Skill Source */}
          <section className="bg-gray-900 border border-gray-800 rounded-lg p-5">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-sm font-medium text-gray-300">Skill Source</h3>
              <div className="flex gap-1 bg-gray-800 rounded-lg p-0.5">
                <button onClick={() => setSourceMode('folder')}
                  className={`px-3 py-1 rounded text-xs transition-colors ${sourceMode === 'folder' ? 'bg-blue-600 text-white' : 'text-gray-400 hover:text-gray-200'}`}>
                  Skill Folder
                </button>
                <button onClick={() => setSourceMode('paste')}
                  className={`px-3 py-1 rounded text-xs transition-colors ${sourceMode === 'paste' ? 'bg-blue-600 text-white' : 'text-gray-400 hover:text-gray-200'}`}>
                  Paste Content
                </button>
              </div>
            </div>

            {sourceMode === 'folder' && (
              <div>
                <p className="text-xs text-gray-500 mb-3">
                  Point to a skill folder containing <code className="text-gray-400">SKILL.md</code> and any supporting files
                  (scripts, templates, docs). The folder name is the skill name.
                </p>

                {/* Available folders */}
                {skillFolders.length > 0 && (
                  <div className="mb-3">
                    <p className="text-xs text-gray-600 mb-2">Available skill folders:</p>
                    <div className="space-y-1">
                      {skillFolders.map(f => (
                        <button key={f.path} onClick={() => loadFolder(f.path)}
                          className={`flex items-center gap-2 w-full text-left px-3 py-2 rounded text-sm transition-colors ${
                            folderPath === f.path ? 'bg-blue-600/20 text-blue-400 border border-blue-600/30' : 'bg-gray-800/50 text-gray-300 hover:bg-gray-800'
                          }`}>
                          <FolderOpen size={14} className="flex-shrink-0" />
                          <span className="font-medium">{f.name}</span>
                          {f.asset_count > 0 && (
                            <span className="text-xs text-gray-500">{f.asset_count} asset{f.asset_count !== 1 ? 's' : ''}</span>
                          )}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {/* Manual path input */}
                <div className="flex gap-2">
                  <input value={folderPath} onChange={e => setFolderPath(e.target.value)}
                    placeholder="Path to skill folder (containing SKILL.md)"
                    className="flex-1 bg-gray-800 border border-gray-700 rounded px-3 py-2 text-sm text-white placeholder-gray-500 font-mono" />
                  <button onClick={() => loadFolder(folderPath)} disabled={!folderPath.trim() || loadingFolder}
                    className="flex items-center gap-1.5 px-3 py-2 bg-gray-800 hover:bg-gray-700 disabled:opacity-50 text-gray-400 rounded text-sm transition-colors">
                    {loadingFolder ? <RefreshCw size={14} className="animate-spin" /> : <FolderOpen size={14} />}
                    Load
                  </button>
                </div>

                {/* Loaded folder info */}
                {selectedFolder && (
                  <div className="mt-3 bg-gray-800/50 rounded-lg p-3 space-y-2">
                    <div className="flex items-center gap-2">
                      <FileText size={14} className="text-green-400" />
                      <span className="text-sm text-white font-medium">{selectedFolder.name}</span>
                      <span className="text-xs text-gray-500">loaded</span>
                    </div>
                    {Object.keys(loadedAssets).length > 0 && (
                      <div>
                        <p className="text-xs text-gray-500 mb-1">Supporting files ({Object.keys(loadedAssets).length}):</p>
                        <div className="flex flex-wrap gap-1">
                          {Object.keys(loadedAssets).map(path => (
                            <span key={path} className="text-xs bg-gray-700 text-gray-400 px-2 py-0.5 rounded font-mono">
                              {path}
                            </span>
                          ))}
                        </div>
                        <p className="text-xs text-gray-600 mt-2">
                          These files will be included as context during research so the AI understands what your skill references.
                        </p>
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}

            {sourceMode === 'paste' && (
              <div>
                <p className="text-xs text-gray-500 mb-3">
                  Paste your SKILL.md content directly. Note: supporting files won't be available as context.
                </p>
                <textarea value={skillContent} onChange={e => setSkillContent(e.target.value)}
                  placeholder={"---\nname: my-skill\ndescription: ...\n---\n\nYour skill prompt here..."} rows={10}
                  className="w-full bg-gray-800 border border-gray-700 rounded px-3 py-2 text-sm text-white placeholder-gray-500 font-mono" />
              </div>
            )}
          </section>

          {/* Model Selection */}
          <section className="bg-gray-900 border border-gray-800 rounded-lg p-5">
            <div className="flex items-center gap-2 mb-2">
              <Cpu size={14} className="text-gray-400" />
              <h3 className="text-sm font-medium text-gray-300">Model Selection</h3>
            </div>
            <p className="text-xs text-gray-500 mb-4">
              Choose which Claude model to use for each task. Use faster models for high-volume tasks (judging)
              and more capable models for complex tasks (mutations, research planning).
            </p>
            <div className="space-y-3">
              <ModelSelect
                label="Skill Mutations"
                description="Proposes changes to improve the skill each iteration"
                value={modelMutation}
                onChange={setModelMutation}
              />
              <ModelSelect
                label="LLM Judge"
                description="Scores skill outputs on your criteria (called many times per iteration)"
                value={modelJudge}
                onChange={setModelJudge}
              />
              <ModelSelect
                label="Research Program"
                description="Generates the exploration strategy and ADAPT adjustments"
                value={modelResearch}
                onChange={setModelResearch}
              />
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
                Weights are relative: a criterion with weight 3 has {totalWeight > 0 ? `${Math.round((3 / totalWeight) * 100)}%` : '--'} influence
                vs. weight 1 at {totalWeight > 0 ? `${Math.round((1 / totalWeight) * 100)}%` : '--'}.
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

          {/* Stop Conditions */}
          <section className="bg-gray-900 border border-gray-800 rounded-lg p-5">
            <h3 className="text-sm font-medium text-gray-300 mb-2">Stop Conditions</h3>
            <p className="text-xs text-gray-500 mb-3">
              The experiment stops when any of these limits is reached, or when you manually stop it.
            </p>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="text-xs text-gray-500 mb-1 block">Max iterations</label>
                <input type="number" value={maxIterations} onChange={e => setMaxIterations(e.target.value)}
                  min={1} max={1000} placeholder="50"
                  className="w-full bg-gray-800 border border-gray-700 rounded px-3 py-1.5 text-sm text-white" />
              </div>
              <div>
                <label className="text-xs text-gray-500 mb-1 block">Max cost (USD)</label>
                <div className="relative">
                  <span className="absolute left-3 top-1.5 text-gray-500 text-sm">$</span>
                  <input type="number" value={maxCost} onChange={e => setMaxCost(e.target.value)}
                    min={0} step={0.5} placeholder="No limit"
                    className="w-full bg-gray-800 border border-gray-700 rounded pl-7 pr-3 py-1.5 text-sm text-white placeholder-gray-600" />
                </div>
                <p className="text-xs text-gray-600 mt-1">Leave empty for no cost limit</p>
              </div>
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

function ModelSelect({ label, description, value, onChange }: {
  label: string; description: string; value: string; onChange: (v: string) => void
}) {
  return (
    <div className="flex items-start gap-3">
      <div className="flex-1 min-w-0">
        <p className="text-sm text-gray-300">{label}</p>
        <p className="text-xs text-gray-600">{description}</p>
      </div>
      <select value={value} onChange={e => onChange(e.target.value)}
        className="bg-gray-800 border border-gray-700 rounded px-2 py-1.5 text-sm text-white w-44">
        {CLAUDE_MODELS.map(m => (
          <option key={m.id} value={m.id}>{m.label} — {m.desc}</option>
        ))}
      </select>
    </div>
  )
}
