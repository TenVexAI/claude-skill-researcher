import { Link, useLocation } from 'react-router-dom'
import { Home, Settings, Play, Clock, Library, HelpCircle } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'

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
      </aside>
      <main className="flex-1 overflow-auto p-6">
        {children}
      </main>
    </div>
  )
}
