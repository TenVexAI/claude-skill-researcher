import { Link, useLocation } from 'react-router-dom'
import { Home, Settings, Play, Clock, Library, HelpCircle, Key, CheckCircle, XCircle, Eye, EyeOff } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import { useState, useEffect } from 'react'
import { api } from '../api/client'

const navItems: Array<{ path: string; label: string; icon: LucideIcon }> = [
  { path: '/', label: 'Home', icon: Home },
  { path: '/setup', label: 'Setup', icon: Settings },
  { path: '/run', label: 'Live Run', icon: Play },
  { path: '/history', label: 'History', icon: Clock },
  { path: '/library', label: 'Library', icon: Library },
  { path: '/guide', label: 'How to Use', icon: HelpCircle },
]

export default function Layout({ children }: { children: React.ReactNode }) {
  const location = useLocation()
  const [hasApiKey, setHasApiKey] = useState<boolean | null>(null)
  const [showKeyInput, setShowKeyInput] = useState(false)
  const [keyInput, setKeyInput] = useState('')
  const [showKey, setShowKey] = useState(false)
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    api.settings.get()
      .then(s => setHasApiKey(s.has_api_key))
      .catch(() => setHasApiKey(null))
  }, [])

  const saveApiKey = async () => {
    setSaving(true)
    try {
      const result = await api.settings.setApiKey(keyInput)
      setHasApiKey(result.has_api_key)
      setShowKeyInput(false)
      setKeyInput('')
    } catch (err) {
      console.error('Failed to save API key:', err)
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="flex h-screen bg-gray-950 text-gray-100">
      <aside className="w-56 bg-gray-900 border-r border-gray-800 flex flex-col">
        <div className="p-4 border-b border-gray-800">
          <h1 className="text-lg font-bold text-white">Skill Researcher</h1>
          <p className="text-xs text-gray-500 mt-1">autoresearch for skills</p>
        </div>
        <nav className="flex-1 p-2">
          {navItems.map(item => (
            <Link
              key={item.path}
              to={item.path}
              className={`flex items-center gap-3 px-3 py-2 rounded-lg text-sm mb-1 transition-colors ${
                location.pathname === item.path
                  ? 'bg-blue-600/20 text-blue-400'
                  : 'text-gray-400 hover:bg-gray-800 hover:text-gray-200'
              }`}
            >
              <item.icon size={16} />
              {item.label}
            </Link>
          ))}
        </nav>

        {/* API Key Section */}
        <div className="p-3 border-t border-gray-800">
          <button
            onClick={() => setShowKeyInput(!showKeyInput)}
            className="flex items-center gap-2 w-full px-3 py-2 rounded-lg text-sm text-gray-400 hover:bg-gray-800 hover:text-gray-200 transition-colors"
          >
            <Key size={14} />
            <span className="flex-1 text-left">API Key</span>
            {hasApiKey === true && <CheckCircle size={14} className="text-green-500" />}
            {hasApiKey === false && <XCircle size={14} className="text-red-500" />}
          </button>

          {showKeyInput && (
            <div className="mt-2 px-1 space-y-2">
              <div className="relative">
                <input
                  type={showKey ? 'text' : 'password'}
                  value={keyInput}
                  onChange={e => setKeyInput(e.target.value)}
                  placeholder="sk-ant-..."
                  className="w-full bg-gray-800 border border-gray-700 rounded px-2 py-1.5 text-xs text-white placeholder-gray-600 pr-7"
                />
                <button
                  onClick={() => setShowKey(!showKey)}
                  className="absolute right-1.5 top-1.5 text-gray-500 hover:text-gray-300"
                >
                  {showKey ? <EyeOff size={12} /> : <Eye size={12} />}
                </button>
              </div>
              <button
                onClick={saveApiKey}
                disabled={!keyInput.trim() || saving}
                className="w-full py-1.5 bg-blue-600/20 text-blue-400 hover:bg-blue-600/30 disabled:opacity-50 rounded text-xs transition-colors"
              >
                {saving ? 'Saving...' : 'Save Key'}
              </button>
              {hasApiKey && (
                <p className="text-xs text-green-500/70 text-center">Key is set. Enter a new one to replace it.</p>
              )}
            </div>
          )}
        </div>
      </aside>
      <main className="flex-1 overflow-auto p-6">
        {children}
      </main>
    </div>
  )
}
