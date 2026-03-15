import { useState, useEffect, useCallback } from 'react'
import { Link } from 'react-router-dom'
import axios from 'axios'

function MachinesDashboard() {
  const [machines, setMachines] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [searchTerm, setSearchTerm] = useState('')

  const fetchMachines = useCallback(async () => {
    try {
      const response = await axios.get(`${import.meta.env.VITE_API_URL}/machines`)
      const machineList = Array.isArray(response.data?.machines) ? response.data.machines : []
      setMachines(machineList)
      setLoading(false)
      setError(null)
    } catch (err) {
      console.error('Error fetching machines:', err)
      setError('Failed to fetch machines')
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    const initialFetchTimer = setTimeout(() => {
      void fetchMachines()
    }, 0)

    const interval = setInterval(() => {
      void fetchMachines()
    }, 10000)

    return () => {
      clearTimeout(initialFetchTimer)
      clearInterval(interval)
    }
  }, [fetchMachines])

  const normalizedSearchTerm = searchTerm.trim().toLowerCase()

  const filteredMachines = machines.filter((machine) => {
    const hostname = (machine?.hostname || '').toLowerCase()
    const machineId = (machine?.machine_id || '').toLowerCase()
    return hostname.includes(normalizedSearchTerm) || machineId.includes(normalizedSearchTerm)
  })

  const onlineMachines = machines.filter(m => m.status === 'online').length
  const offlineMachines = machines.filter(m => m.status === 'offline').length
  const avgCpu = machines.length > 0 
    ? (machines.reduce((sum, m) => sum + (m.cpu_usage || 0), 0) / machines.length).toFixed(1)
    : 0

  if (loading) {
    return (
      <div className="flex items-center justify-center h-screen">
        <div className="text-white text-xl">Loading machines...</div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <div className="bg-gradient-to-br from-blue-500/20 to-cyan-500/20 backdrop-blur-sm rounded-xl p-6 border border-blue-500/30">
          <div className="flex items-center justify-between mb-2">
            <div className="w-12 h-12 bg-blue-500/20 rounded-lg flex items-center justify-center">
              <svg className="w-6 h-6 text-blue-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.75 17L9 20l-1 1h8l-1-1-.75-3M3 13h18M5 17h14a2 2 0 002-2V5a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
              </svg>
            </div>
            <span className="text-3xl font-bold text-blue-400">{machines.length}</span>
          </div>
          <h3 className="text-slate-400 text-sm font-medium">Total Machines</h3>
        </div>

        <div className="bg-gradient-to-br from-green-500/20 to-emerald-500/20 backdrop-blur-sm rounded-xl p-6 border border-green-500/30">
          <div className="flex items-center justify-between mb-2">
            <div className="w-12 h-12 bg-green-500/20 rounded-lg flex items-center justify-center">
              <span className="w-3 h-3 bg-green-400 rounded-full animate-pulse"></span>
            </div>
            <span className="text-3xl font-bold text-green-400">{onlineMachines}</span>
          </div>
          <h3 className="text-slate-400 text-sm font-medium">Online</h3>
        </div>

        <div className="bg-gradient-to-br from-red-500/20 to-pink-500/20 backdrop-blur-sm rounded-xl p-6 border border-red-500/30">
          <div className="flex items-center justify-between mb-2">
            <div className="w-12 h-12 bg-red-500/20 rounded-lg flex items-center justify-center">
              <svg className="w-6 h-6 text-red-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            </div>
            <span className="text-3xl font-bold text-red-400">{offlineMachines}</span>
          </div>
          <h3 className="text-slate-400 text-sm font-medium">Offline</h3>
        </div>

        <div className="bg-gradient-to-br from-purple-500/20 to-pink-500/20 backdrop-blur-sm rounded-xl p-6 border border-purple-500/30">
          <div className="flex items-center justify-between mb-2">
            <div className="w-12 h-12 bg-purple-500/20 rounded-lg flex items-center justify-center">
              <svg className="w-6 h-6 text-purple-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
              </svg>
            </div>
            <span className="text-3xl font-bold text-purple-400">{avgCpu}%</span>
          </div>
          <h3 className="text-slate-400 text-sm font-medium">Avg CPU Usage</h3>
        </div>
      </div>

      {/* Search Bar */}
      <div className="bg-slate-800/50 backdrop-blur-sm rounded-xl p-4 border border-slate-700">
        <div className="relative">
          <input
            type="text"
            placeholder="Search machines by hostname or ID..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full bg-slate-700/50 text-white placeholder-slate-400 rounded-lg py-3 px-4 pl-12 focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
          <svg className="w-5 h-5 text-slate-400 absolute left-4 top-1/2 -translate-y-1/2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
          </svg>
        </div>
      </div>

      {/* Machines Grid */}
      {error && (
        <div className="bg-red-500/20 border border-red-500/30 rounded-xl p-4 text-red-400">
          {error}
        </div>
      )}

      {filteredMachines.length === 0 ? (
        <div className="bg-slate-800/50 backdrop-blur-sm rounded-xl p-12 border border-slate-700 text-center">
          <svg className="w-16 h-16 text-slate-600 mx-auto mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.75 17L9 20l-1 1h8l-1-1-.75-3M3 13h18M5 17h14a2 2 0 002-2V5a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
          </svg>
          <p className="text-slate-400 text-lg">No machines found</p>
          <p className="text-slate-500 text-sm mt-2">Install agents on your machines to start monitoring</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredMachines.map((machine) => {
            const machineId = machine?.machine_id || 'unknown-machine'
            const cpuUsage = Number(machine?.cpu_usage) || 0
            const memoryPercent = Number(machine?.memory_usage?.percent) || 0
            const processCount = Number(machine?.process_count) || 0
            const connectionCount = Number(machine?.network_connections) || 0
            const hostname = machine?.hostname || 'Unknown host'
            const osName = machine?.os || 'Unknown'
            const cpuCount = Number(machine?.cpu_count) || 0

            return (
            <Link
              key={machineId}
              to={`/machine/${machineId}`}
              className="bg-slate-800/50 backdrop-blur-sm rounded-xl border border-slate-700 hover:border-blue-500/50 transition-all p-6 group"
            >
              {/* Status Badge */}
              <div className="flex items-center justify-between mb-4">
                <span className={`px-3 py-1 rounded-full text-xs font-medium flex items-center gap-2 ${
                  machine?.status === 'online'
                    ? 'bg-green-500/20 text-green-400 border border-green-500/30'
                    : 'bg-red-500/20 text-red-400 border border-red-500/30'
                }`}>
                  <span className={`w-2 h-2 rounded-full ${
                    machine?.status === 'online' ? 'bg-green-400 animate-pulse' : 'bg-red-400'
                  }`}></span>
                  {machine?.status || 'unknown'}
                </span>
                <svg className="w-5 h-5 text-slate-600 group-hover:text-blue-400 transition-colors" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                </svg>
              </div>

              {/* Machine Info */}
              <div className="mb-4">
                <h3 className="text-white text-xl font-bold mb-1">{hostname}</h3>
                <p className="text-slate-400 text-sm font-mono">{machineId.slice(0, 16)}...</p>
              </div>

              {/* System Info */}
              <div className="space-y-3 mb-4">
                <div className="flex items-center justify-between py-2 border-b border-slate-700/50">
                  <span className="text-slate-400 text-sm">OS</span>
                  <span className="text-white text-sm font-medium">{osName}</span>
                </div>
                <div className="flex items-center justify-between py-2 border-b border-slate-700/50">
                  <span className="text-slate-400 text-sm">CPU Cores</span>
                  <span className="text-white text-sm font-medium">{cpuCount}</span>
                </div>
              </div>

              {/* Metrics Grid */}
              <div className="grid grid-cols-2 gap-3">
                <div className="bg-slate-700/30 rounded-lg p-3">
                  <div className="text-slate-400 text-xs mb-1">CPU Usage</div>
                  <div className={`text-lg font-bold ${
                    cpuUsage > 80 ? 'text-red-400' :
                    cpuUsage > 60 ? 'text-yellow-400' :
                    'text-green-400'
                  }`}>
                    {cpuUsage.toFixed(1)}%
                  </div>
                </div>
                <div className="bg-slate-700/30 rounded-lg p-3">
                  <div className="text-slate-400 text-xs mb-1">Memory</div>
                  <div className={`text-lg font-bold ${
                    memoryPercent > 80 ? 'text-red-400' :
                    memoryPercent > 60 ? 'text-yellow-400' :
                    'text-green-400'
                  }`}>
                    {memoryPercent.toFixed(1)}%
                  </div>
                </div>
                <div className="bg-slate-700/30 rounded-lg p-3">
                  <div className="text-slate-400 text-xs mb-1">Processes</div>
                  <div className="text-blue-400 text-lg font-bold">{processCount}</div>
                </div>
                <div className="bg-slate-700/30 rounded-lg p-3">
                  <div className="text-slate-400 text-xs mb-1">Connections</div>
                  <div className="text-purple-400 text-lg font-bold">{connectionCount}</div>
                </div>
              </div>

              {/* Last Seen */}
              <div className="mt-4 pt-4 border-t border-slate-700/50">
                <div className="text-slate-500 text-xs">
                  Last seen: {machine?.last_seen ? new Date(machine.last_seen).toLocaleString() : '-'}
                </div>
              </div>
            </Link>
            )
          })}
        </div>
      )}
    </div>
  )
}

export default MachinesDashboard
