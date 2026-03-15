import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import axios from 'axios'

const toNumber = (value) => {
  const parsed = Number(value)
  return Number.isFinite(parsed) ? parsed : 0
}

function GlobalProcesses() {
  const [rows, setRows] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [searchTerm, setSearchTerm] = useState('')

  const fetchProcesses = useCallback(async () => {
    try {
      const response = await axios.get(`${import.meta.env.VITE_API_URL}/data`)
      const entries = Array.isArray(response.data) ? response.data : []

      // Keep only the latest record per machine to avoid duplicates from old snapshots.
      const latestByMachine = new Map()
      for (const entry of entries) {
        const machineId = entry?.machine_id || 'unknown-machine'
        const entryType = entry?.data?.type
        if (entryType === 'screenshot') {
          continue
        }

        const previous = latestByMachine.get(machineId)
        const currentTime = new Date(entry?.timestamp || 0).getTime()
        const previousTime = new Date(previous?.timestamp || 0).getTime()
        if (!previous || currentTime >= previousTime) {
          latestByMachine.set(machineId, entry)
        }
      }

      const flattened = []
      for (const entry of latestByMachine.values()) {
        const machineId = entry?.machine_id || 'unknown-machine'
        const hostname = entry?.data?.system_info?.hostname || machineId
        const timestamp = entry?.timestamp
        const processes = Array.isArray(entry?.data?.processes) ? entry.data.processes : []

        for (const proc of processes) {
          flattened.push({
            machineId,
            hostname,
            timestamp,
            pid: proc?.pid ?? '-',
            name: proc?.name || 'Unknown',
            cpuPercent: toNumber(proc?.cpu_percent),
            memoryMb: toNumber(proc?.memory_mb)
          })
        }
      }

      flattened.sort((a, b) => b.cpuPercent - a.cpuPercent)
      setRows(flattened)
      setError(null)
    } catch (err) {
      console.error('Error fetching processes:', err)
      setError('Failed to fetch processes from backend')
      setRows([])
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    const initialFetchTimer = setTimeout(() => {
      void fetchProcesses()
    }, 0)

    const interval = setInterval(() => {
      void fetchProcesses()
    }, 10000)

    return () => {
      clearTimeout(initialFetchTimer)
      clearInterval(interval)
    }
  }, [fetchProcesses])

  const filteredRows = useMemo(() => {
    const query = searchTerm.trim().toLowerCase()
    if (!query) return rows

    return rows.filter((row) =>
      row.name.toLowerCase().includes(query) ||
      row.hostname.toLowerCase().includes(query) ||
      row.machineId.toLowerCase().includes(query) ||
      String(row.pid).includes(query)
    )
  }, [rows, searchTerm])

  if (loading) {
    return (
      <div className="flex items-center justify-center h-screen">
        <div className="text-white text-xl">Loading processes...</div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
        <div>
          <h2 className="text-3xl font-bold text-white">All Running Processes</h2>
          <p className="text-slate-400 mt-1">Latest snapshot per machine, auto-refresh every 10 seconds</p>
        </div>
        <div className="px-4 py-2 rounded-lg bg-slate-800/60 border border-slate-700 text-slate-300 text-sm w-fit">
          Total rows: <span className="text-white font-semibold">{filteredRows.length}</span>
        </div>
      </div>

      <div className="bg-slate-800/50 backdrop-blur-sm rounded-xl p-4 border border-slate-700">
        <div className="relative">
          <input
            type="text"
            placeholder="Search by process, machine, hostname or PID..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full bg-slate-700/50 text-white placeholder-slate-400 rounded-lg py-3 px-4 pl-12 focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
          <svg className="w-5 h-5 text-slate-400 absolute left-4 top-1/2 -translate-y-1/2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
          </svg>
        </div>
      </div>

      {error && (
        <div className="bg-red-500/20 border border-red-500/30 rounded-xl p-4 text-red-400">
          {error}
        </div>
      )}

      <div className="bg-slate-800/50 backdrop-blur-sm rounded-xl border border-slate-700 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="min-w-full">
            <thead className="bg-slate-700/50">
              <tr>
                <th className="py-3 px-4 text-left text-xs font-semibold text-slate-300 uppercase">Machine</th>
                <th className="py-3 px-4 text-left text-xs font-semibold text-slate-300 uppercase">PID</th>
                <th className="py-3 px-4 text-left text-xs font-semibold text-slate-300 uppercase">Process</th>
                <th className="py-3 px-4 text-left text-xs font-semibold text-slate-300 uppercase">CPU %</th>
                <th className="py-3 px-4 text-left text-xs font-semibold text-slate-300 uppercase">Memory (MB)</th>
                <th className="py-3 px-4 text-left text-xs font-semibold text-slate-300 uppercase">Updated</th>
                <th className="py-3 px-4 text-left text-xs font-semibold text-slate-300 uppercase">Details</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-700/50">
              {filteredRows.map((row, idx) => (
                <tr key={`${row.machineId}-${row.pid}-${idx}`} className="hover:bg-slate-700/30 transition-colors">
                  <td className="py-3 px-4">
                    <div className="text-white text-sm font-medium">{row.hostname}</div>
                    <div className="text-slate-500 text-xs font-mono">{row.machineId}</div>
                  </td>
                  <td className="py-3 px-4 text-slate-300 text-sm font-mono">{row.pid}</td>
                  <td className="py-3 px-4 text-slate-100 text-sm">{row.name}</td>
                  <td className="py-3 px-4 text-sm">
                    <span className={`px-2 py-1 rounded text-xs font-medium ${
                      row.cpuPercent > 50 ? 'bg-red-500/20 text-red-400' :
                      row.cpuPercent > 20 ? 'bg-yellow-500/20 text-yellow-400' :
                      'bg-green-500/20 text-green-400'
                    }`}>
                      {row.cpuPercent.toFixed(1)}%
                    </span>
                  </td>
                  <td className="py-3 px-4 text-slate-300 text-sm">{row.memoryMb.toFixed(2)}</td>
                  <td className="py-3 px-4 text-slate-400 text-xs">{row.timestamp ? new Date(row.timestamp).toLocaleString() : '-'}</td>
                  <td className="py-3 px-4 text-sm">
                    <Link to={`/machine/${row.machineId}`} className="text-blue-400 hover:text-blue-300 font-medium">
                      Open
                    </Link>
                  </td>
                </tr>
              ))}
              {filteredRows.length === 0 && (
                <tr>
                  <td colSpan={7} className="py-10 text-center text-slate-400">No processes found.</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}

export default GlobalProcesses
