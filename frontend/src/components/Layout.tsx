import { Link, useLocation } from 'react-router-dom'

const navItems = [
  { path: '/', label: 'Home', icon: '\u2302' },
  { path: '/setup', label: 'Setup', icon: '\u2699' },
  { path: '/run', label: 'Live Run', icon: '\u25B6' },
  { path: '/history', label: 'History', icon: '\u25F7' },
  { path: '/library', label: 'Library', icon: '\u2630' },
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
              <span>{item.icon}</span>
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
