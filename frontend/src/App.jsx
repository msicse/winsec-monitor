import { BrowserRouter as Router, Routes, Route, Link, NavLink } from 'react-router-dom'
import MachinesDashboard from './components/MachinesDashboard'
import MachineDetail from './components/MachineDetail'
import GlobalProcesses from './components/GlobalProcesses'

const navClassName = ({ isActive }) =>
  [
    'px-4 py-2 rounded-lg text-sm font-medium transition-all',
    isActive
      ? 'bg-blue-500 text-white shadow-lg shadow-blue-500/40'
      : 'text-slate-300 hover:text-white hover:bg-slate-700/60'
  ].join(' ')

function App() {
  return (
    <Router>
      <div className="min-h-screen bg-gradient-to-br from-slate-900 via-blue-900 to-slate-900">
        <header className="bg-slate-800/50 backdrop-blur-sm border-b border-slate-700 sticky top-0 z-10">
          <div className="container mx-auto px-6 py-4">
            <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
              <Link to="/" className="flex items-center gap-3">
                <div className="w-10 h-10 bg-gradient-to-br from-blue-500 to-cyan-400 rounded-lg flex items-center justify-center">
                  <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
                  </svg>
                </div>
                <div>
                  <h1 className="text-2xl font-bold text-white">SecMind Pro</h1>
                  <p className="text-sm text-slate-400">Multi-Machine Monitor</p>
                </div>
              </Link>

              <nav className="flex items-center gap-2 bg-slate-800/80 p-1 rounded-xl border border-slate-700 w-fit">
                <NavLink to="/" end className={navClassName}>Machines</NavLink>
                <NavLink to="/processes" className={navClassName}>All Processes</NavLink>
              </nav>
            </div>
          </div>
        </header>

        <div className="container mx-auto px-6 py-8">
          <Routes>
            <Route path="/" element={<MachinesDashboard />} />
            <Route path="/processes" element={<GlobalProcesses />} />
            <Route path="/machine/:machineId" element={<MachineDetail />} />
          </Routes>
        </div>
      </div>
    </Router>
  )
}

export default App
