import { Rocket, FolderOpen, FlaskConical, Play, BarChart3, Lightbulb, ArrowRight, CheckCircle2, Cpu, DollarSign, Key } from 'lucide-react'

export default function Guide() {
  return (
    <div className="max-w-3xl">
      <h2 className="text-2xl font-bold text-white mb-2">How to Use Skill Researcher</h2>
      <p className="text-gray-500 mb-8">A step-by-step guide to improving your Claude Code skills with autoresearch</p>

      <div className="space-y-6">
        <Section icon={Rocket} title="Quick Start" color="blue">
          <ol className="space-y-3 text-sm text-gray-300">
            <li className="flex gap-3">
              <StepNum n={1} />
              <div>
                <p className="font-medium text-white">Start the backend</p>
                <code className="block mt-1 text-xs bg-gray-800 rounded px-3 py-2 text-gray-400">
                  cd backend; uvicorn main:app --reload
                </code>
              </div>
            </li>
            <li className="flex gap-3">
              <StepNum n={2} />
              <div>
                <p className="font-medium text-white">Start the frontend (in another terminal)</p>
                <code className="block mt-1 text-xs bg-gray-800 rounded px-3 py-2 text-gray-400">
                  cd frontend; npm run dev
                </code>
              </div>
            </li>
            <li className="flex gap-3">
              <StepNum n={3} />
              <div>
                <p className="font-medium text-white">Set your API key</p>
                <p className="text-xs text-gray-500 mt-1">
                  Click the <Key size={12} className="inline" /> <strong className="text-gray-400">API Key</strong> button
                  in the bottom of the sidebar and paste your Anthropic key. Or set it as an environment variable before starting the backend:
                </p>
                <code className="block mt-1 text-xs bg-gray-800 rounded px-3 py-2 text-gray-400">
                  set SKILL_RESEARCHER_ANTHROPIC_API_KEY=sk-ant-...
                </code>
              </div>
            </li>
          </ol>
        </Section>

        <Section icon={FolderOpen} title="1. Prepare Your Skill" color="purple">
          <p className="text-sm text-gray-400 mb-3">
            Organize your skill as a <strong className="text-gray-300">skill folder</strong>. The folder name becomes the skill name.
          </p>
          <div className="bg-gray-800/50 rounded-lg p-3 font-mono text-xs text-gray-400 mb-3">
            <p className="text-gray-300 mb-1">my-skill/</p>
            <p className="ml-4">SKILL.md <span className="text-gray-600">-- the main skill prompt (required)</span></p>
            <p className="ml-4">scripts/ <span className="text-gray-600">-- supporting scripts (optional)</span></p>
            <p className="ml-4">examples/ <span className="text-gray-600">-- example files (optional)</span></p>
            <p className="ml-4">README.md <span className="text-gray-600">-- documentation (optional)</span></p>
          </div>
          <p className="text-xs text-gray-500 mb-2">
            Place skill folders in the <code className="text-gray-400">skills/</code> directory and they'll appear automatically on the Setup page.
            You can also enter any folder path manually.
          </p>
          <p className="text-xs text-gray-500">
            All files in the skill folder are included as context during research, so the AI understands
            what your skill references (scripts, templates, docs). Only <code className="text-gray-400">SKILL.md</code> gets modified.
          </p>
          <div className="mt-3 bg-gray-800/30 rounded p-3 border border-gray-800">
            <p className="text-xs text-gray-500">
              <strong className="text-gray-400">Quick mode:</strong> Don't have a folder? Switch to "Paste Content" on the Setup page
              and paste your SKILL.md content directly. Supporting files won't be available as context.
            </p>
          </div>
        </Section>

        <Section icon={Cpu} title="2. Choose Your Models" color="cyan">
          <p className="text-sm text-gray-400 mb-3">
            The Setup page lets you pick a different Claude model for each task:
          </p>
          <div className="space-y-2 text-sm">
            <ModelRow name="Skill Mutations" desc="Proposes changes to your skill each iteration" tip="Use Sonnet for good balance, Opus for complex skills" />
            <ModelRow name="LLM Judge" desc="Scores outputs on your criteria (called many times)" tip="Haiku is cost-effective here since it runs per-criterion per-test-case" />
            <ModelRow name="Research Program" desc="Generates the exploration strategy" tip="Opus can produce better research plans, but Sonnet is usually fine" />
          </div>
        </Section>

        <Section icon={FlaskConical} title="3. Configure Evaluation" color="green">
          <p className="text-sm text-gray-400 mb-3">
            Define how the system measures improvement:
          </p>
          <div className="grid grid-cols-2 gap-3 mb-3">
            <div className="bg-gray-800/50 rounded-lg p-3">
              <p className="text-sm font-medium text-white mb-1">Test Cases</p>
              <p className="text-xs text-gray-500">Objective checks: does the output contain specific strings, match regex patterns, or pass shell commands?</p>
            </div>
            <div className="bg-gray-800/50 rounded-lg p-3">
              <p className="text-sm font-medium text-white mb-1">LLM Judge</p>
              <p className="text-xs text-gray-500">Subjective quality: Claude rates outputs on criteria you define. Each criterion has a weight controlling its influence.</p>
            </div>
          </div>
          <p className="text-xs text-gray-500">
            <strong className="text-gray-400">Weights explained:</strong> Each judge criterion has a numeric weight.
            A criterion with weight 3 has 3x the influence of weight 1. The percentage shown under each weight
            is its share of the total judge score.
          </p>
        </Section>

        <Section icon={DollarSign} title="4. Set Stop Conditions" color="yellow">
          <p className="text-sm text-gray-400 mb-3">
            Control how long and how much the experiment runs:
          </p>
          <ul className="space-y-2 text-sm text-gray-400">
            <Feature><strong className="text-gray-300">Max iterations</strong> -- how many mutation cycles to run (default: 50)</Feature>
            <Feature><strong className="text-gray-300">Max cost (USD)</strong> -- the experiment stops when API costs hit this limit. Leave empty for no limit.</Feature>
            <Feature><strong className="text-gray-300">Plateau detection</strong> -- auto-stops if no improvement after 10 consecutive iterations</Feature>
            <Feature><strong className="text-gray-300">Manual control</strong> -- pause, resume, or stop at any time from the Live Run page</Feature>
          </ul>
          <p className="text-xs text-gray-500 mt-3">
            Cost is tracked per-iteration and shown in real-time on the Live Run page
            and in the experiment History.
          </p>
        </Section>

        <Section icon={Lightbulb} title="5. Generate Research Program" color="orange">
          <p className="text-sm text-gray-400 mb-3">
            Optionally add hints to steer the research (e.g., "focus on edge case handling" or "make output more concise").
            Then click <strong className="text-blue-400">Generate Research Program</strong> — Claude creates a structured plan
            with priorities, constraints, and iteration budgets.
          </p>
          <p className="text-sm text-gray-400">
            Review and edit the research program before starting. You can adjust priorities, add constraints, or change budgets.
          </p>
        </Section>

        <Section icon={Play} title="6. Run the Experiment" color="emerald">
          <p className="text-sm text-gray-400 mb-3">
            Click <strong className="text-green-400">Start Research</strong> to begin. The Live Run view shows real-time progress:
          </p>
          <ul className="space-y-2 text-sm text-gray-400">
            <Feature>Score chart tracks improvement — green dots are kept, red dots are discarded</Feature>
            <Feature>Cost tracker shows spend per iteration, total, and budget remaining</Feature>
            <Feature>Eval breakdown shows test case and judge scores</Feature>
            <Feature>Add hints mid-run to steer the research direction</Feature>
            <Feature>Pause, resume, or stop at any time</Feature>
          </ul>
        </Section>

        <Section icon={BarChart3} title="7. Review Results" color="blue">
          <p className="text-sm text-gray-400 mb-3">
            After the experiment completes:
          </p>
          <ul className="space-y-2 text-sm text-gray-400">
            <Feature><strong className="text-gray-300">History</strong> — browse every iteration with scores, costs, and diffs. Filter by kept/discarded.</Feature>
            <Feature><strong className="text-gray-300">Library</strong> — view all skill versions with git history. Deploy the best version back to your plugins.</Feature>
          </ul>
        </Section>

        <div className="bg-gray-900 border border-gray-800 rounded-lg p-5">
          <h3 className="text-sm font-medium text-white mb-3">Navigation Reference</h3>
          <div className="grid grid-cols-2 gap-3 text-sm">
            <NavRef label="Home" desc="View all experiments, create new ones, see costs" />
            <NavRef label="Setup" desc="Load skill folder, configure eval, models, and stop conditions" />
            <NavRef label="Live Run" desc="Watch the loop with score chart, cost tracker, and controls" />
            <NavRef label="History" desc="Browse iterations with scores, costs, and diffs" />
            <NavRef label="Library" desc="Manage skill versions and deploy improvements" />
            <NavRef label="How to Use" desc="This page" />
          </div>
        </div>
      </div>
    </div>
  )
}

function Section({ icon: Icon, title, color, children }: {
  icon: any; title: string; color: string; children: React.ReactNode
}) {
  const colorMap: Record<string, string> = {
    blue: 'text-blue-400', purple: 'text-purple-400', green: 'text-green-400',
    yellow: 'text-yellow-400', emerald: 'text-emerald-400', orange: 'text-orange-400',
    cyan: 'text-cyan-400',
  }
  return (
    <div className="bg-gray-900 border border-gray-800 rounded-lg p-5">
      <div className="flex items-center gap-2 mb-3">
        <Icon size={18} className={colorMap[color] || 'text-gray-400'} />
        <h3 className="text-sm font-medium text-white">{title}</h3>
      </div>
      {children}
    </div>
  )
}

function StepNum({ n }: { n: number }) {
  return (
    <span className="flex-shrink-0 w-6 h-6 rounded-full bg-blue-600/20 text-blue-400 text-xs font-bold flex items-center justify-center mt-0.5">
      {n}
    </span>
  )
}

function Feature({ children }: { children: React.ReactNode }) {
  return (
    <li className="flex items-start gap-2">
      <CheckCircle2 size={14} className="text-green-500 mt-0.5 flex-shrink-0" />
      <span>{children}</span>
    </li>
  )
}

function ModelRow({ name, desc, tip }: { name: string; desc: string; tip: string }) {
  return (
    <div className="bg-gray-800/50 rounded-lg p-3">
      <p className="text-gray-300 font-medium">{name}</p>
      <p className="text-xs text-gray-500">{desc}</p>
      <p className="text-xs text-cyan-600 mt-1">Tip: {tip}</p>
    </div>
  )
}

function NavRef({ label, desc }: { label: string; desc: string }) {
  return (
    <div className="flex items-start gap-2">
      <ArrowRight size={12} className="text-gray-600 mt-1 flex-shrink-0" />
      <div>
        <p className="text-gray-300 font-medium">{label}</p>
        <p className="text-xs text-gray-500">{desc}</p>
      </div>
    </div>
  )
}
