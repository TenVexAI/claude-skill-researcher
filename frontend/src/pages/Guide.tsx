import { Rocket, FileText, FlaskConical, Play, BarChart3, Lightbulb, ArrowRight, CheckCircle2 } from 'lucide-react'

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
                <p className="font-medium text-white">Start the frontend</p>
                <code className="block mt-1 text-xs bg-gray-800 rounded px-3 py-2 text-gray-400">
                  cd frontend; npm run dev
                </code>
              </div>
            </li>
            <li className="flex gap-3">
              <StepNum n={3} />
              <div>
                <p className="font-medium text-white">Set your API key</p>
                <code className="block mt-1 text-xs bg-gray-800 rounded px-3 py-2 text-gray-400">
                  set SKILL_RESEARCHER_ANTHROPIC_API_KEY=sk-ant-...
                </code>
                <p className="text-xs text-gray-500 mt-1">Set this before starting the backend</p>
              </div>
            </li>
          </ol>
        </Section>

        <Section icon={FileText} title="1. Prepare Your Skill" color="purple">
          <p className="text-sm text-gray-400 mb-3">
            Navigate to <NavLink to="/setup">Setup</NavLink> and paste your Claude Code skill file (.md with frontmatter).
            This is the skill that will be iteratively improved.
          </p>
          <div className="bg-gray-800/50 rounded-lg p-3">
            <p className="text-xs text-gray-500 mb-2">Example skill format:</p>
            <pre className="text-xs text-gray-400 font-mono">{`---
name: my-skill
description: A skill to improve
---

You are a helpful assistant that...`}</pre>
          </div>
        </Section>

        <Section icon={FlaskConical} title="2. Configure Evaluation" color="green">
          <p className="text-sm text-gray-400 mb-3">
            Define how the system measures improvement. Two evaluation methods work together:
          </p>
          <div className="grid grid-cols-2 gap-3">
            <div className="bg-gray-800/50 rounded-lg p-3">
              <p className="text-sm font-medium text-white mb-1">Test Cases</p>
              <p className="text-xs text-gray-500">Objective checks: does the output contain specific strings, match patterns, or pass shell commands?</p>
            </div>
            <div className="bg-gray-800/50 rounded-lg p-3">
              <p className="text-sm font-medium text-white mb-1">LLM Judge</p>
              <p className="text-xs text-gray-500">Subjective quality: Claude rates outputs on criteria you define (accuracy, conciseness, etc.)</p>
            </div>
          </div>
          <p className="text-xs text-gray-500 mt-3">
            Adjust the weight slider to balance objective vs. subjective scoring. Default is 50/50.
          </p>
        </Section>

        <Section icon={Lightbulb} title="3. Add Hints & Generate Research Program" color="yellow">
          <p className="text-sm text-gray-400 mb-3">
            Optionally provide hints to steer the research direction (e.g., "focus on edge case handling" or "make output more concise").
            Then click <span className="text-blue-400">Generate Research Program</span> — Claude will create a structured plan
            with priorities, constraints, and iteration budgets.
          </p>
          <p className="text-sm text-gray-400">
            Review and edit the research program before starting. You can adjust priorities, add constraints, or change budgets.
          </p>
        </Section>

        <Section icon={Play} title="4. Run the Experiment" color="emerald">
          <p className="text-sm text-gray-400 mb-3">
            Click <span className="text-green-400">Start Research</span> to begin the autoresearch loop.
            The <NavLink to="/run">Live Run</NavLink> view shows real-time progress:
          </p>
          <ul className="space-y-2 text-sm text-gray-400">
            <Feature>Score chart tracks improvement over iterations</Feature>
            <Feature>Each iteration: mutate skill, evaluate, keep or discard</Feature>
            <Feature>Green dots = kept improvements, red dots = discarded attempts</Feature>
            <Feature>Add hints mid-run to steer the research direction</Feature>
            <Feature>Pause, resume, or stop at any time</Feature>
          </ul>
        </Section>

        <Section icon={BarChart3} title="5. Review Results" color="orange">
          <p className="text-sm text-gray-400 mb-3">
            After the experiment completes (or whenever you want to check):
          </p>
          <ul className="space-y-2 text-sm text-gray-400">
            <Feature><NavLink to="/history">History</NavLink> — browse every iteration, filter by kept/discarded, compare side-by-side</Feature>
            <Feature><NavLink to="/library">Library</NavLink> — view all skill versions with git history, deploy the best version back to your plugins</Feature>
          </ul>
        </Section>

        <div className="bg-gray-900 border border-gray-800 rounded-lg p-5">
          <h3 className="text-sm font-medium text-white mb-3">Navigation Reference</h3>
          <div className="grid grid-cols-2 gap-3 text-sm">
            <NavRef label="Home" desc="View all experiments, create new ones" />
            <NavRef label="Setup" desc="Configure skill, eval criteria, and research program" />
            <NavRef label="Live Run" desc="Watch the autoresearch loop in real-time" />
            <NavRef label="History" desc="Browse iteration history and compare results" />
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

function NavLink({ to, children }: { to: string; children: React.ReactNode }) {
  return <span className="text-blue-400">{children}</span>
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
