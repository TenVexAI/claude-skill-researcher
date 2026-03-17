import { Routes, Route } from 'react-router-dom'
import Layout from './components/Layout'
import Home from './pages/Home'
import Setup from './pages/Setup'
import LiveRun from './pages/LiveRun'
import History from './pages/History'
import Library from './pages/Library'
import Guide from './pages/Guide'

export default function App() {
  return (
    <Layout>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/setup" element={<Setup />} />
        <Route path="/run" element={<LiveRun />} />
        <Route path="/history" element={<History />} />
        <Route path="/library" element={<Library />} />
        <Route path="/guide" element={<Guide />} />
      </Routes>
    </Layout>
  )
}
