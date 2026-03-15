import { useState, useEffect, useCallback, useMemo } from 'react'
import { useParams, Link } from 'react-router-dom'
import axios from 'axios'
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, LineChart, Line, AreaChart, Area, PieChart, Pie, Cell } from 'recharts'

const toNumber = (value) => {
  const parsed = Number(value)
  return Number.isFinite(parsed) ? parsed : 0
}

const bytesToGb = (value) => (toNumber(value) / 1024 / 1024 / 1024).toFixed(2)

const parseEndpoint = (rawAddress) => {
  const value = typeof rawAddress === 'string' ? rawAddress : ''
  if (!value || value === 'N/A') {
    return { host: '-', port: '-' }
  }

  const lastColon = value.lastIndexOf(':')
  if (lastColon > 0 && lastColon < value.length - 1) {
    return {
      host: value.slice(0, lastColon),
      port: value.slice(lastColon + 1)
    }
  }

  return { host: value, port: '-' }
}

function MachineDetail() {
  const { machineId } = useParams()
  const [machineData, setMachineData] = useState(null)
  const [history, setHistory] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [searchTerm, setSearchTerm] = useState('')
  const [activeTab, setActiveTab] = useState('overview')
  const [actionHistory, setActionHistory] = useState([])
  const [actionMessage, setActionMessage] = useState('')
  const [actionError, setActionError] = useState('')
  const [actionLoading, setActionLoading] = useState(false)
  const [manualPid, setManualPid] = useState('')
  const [selectedAppName, setSelectedAppName] = useState('')

  const actionHeaders = useMemo(() => {
    const token = import.meta.env.VITE_BACKEND_API_KEY
    return token ? { Authorization: `Bearer ${token}` } : {}
  }, [])

  const fetchMachineData = useCallback(async () => {
    try {
      const response = await axios.get(`${import.meta.env.VITE_API_URL}/machines/${machineId}/latest`)
      setMachineData(response.data)
      setLoading(false)
      setError(null)
    } catch (err) {
      console.error('Error fetching machine data:', err)
      setError('Failed to fetch machine data')
      setLoading(false)
    }
  }, [machineId])

  const fetchHistory = useCallback(async () => {
    try {
      const response = await axios.get(`${import.meta.env.VITE_API_URL}/machines/${machineId}/history?hours=24`)
      setHistory(response.data)
    } catch (err) {
      console.error('Error fetching history:', err)
    }
  }, [machineId])

  const fetchActionHistory = useCallback(async () => {
    try {
      const response = await axios.get(
        `${import.meta.env.VITE_API_URL}/machines/${machineId}/actions?limit=25`,
        { headers: actionHeaders }
      )
      const items = Array.isArray(response.data?.actions) ? response.data.actions : []
      setActionHistory(items)
    } catch (err) {
      console.error('Error fetching action history:', err)
    }
  }, [actionHeaders, machineId])

  const queueAction = useCallback(async (actionType, payload, successText) => {
    try {
      setActionLoading(true)
      setActionError('')
      setActionMessage('')

      await axios.post(
        `${import.meta.env.VITE_API_URL}/machines/${machineId}/actions`,
        {
          action_type: actionType,
          payload,
          requested_by: 'frontend_react',
        },
        { headers: actionHeaders }
      )

      setActionMessage(successText || 'Action queued successfully')
      await fetchActionHistory()
    } catch (err) {
      console.error('Error queueing action:', err)
      const detail = err?.response?.data?.detail
      setActionError(typeof detail === 'string' ? detail : 'Failed to queue action')
    } finally {
      setActionLoading(false)
    }
  }, [actionHeaders, fetchActionHistory, machineId])

  useEffect(() => {
    const initialFetchTimer = setTimeout(() => {
      void fetchMachineData()
      void fetchHistory()
      void fetchActionHistory()
    }, 0)

    const interval = setInterval(() => {
      void fetchMachineData()
      void fetchHistory()
      void fetchActionHistory()
    }, 10000)

    return () => {
      clearTimeout(initialFetchTimer)
      clearInterval(interval)
    }
  }, [fetchActionHistory, fetchHistory, fetchMachineData])

  if (loading) {
    return (
      <div className="flex items-center justify-center h-screen">
        <div className="text-white text-xl">Loading machine details...</div>
      </div>
    )
  }

  if (error || !machineData) {
    return (
      <div className="space-y-6">
        <Link to="/" className="text-blue-400 hover:text-blue-300 flex items-center gap-2">
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
          </svg>
          Back to Dashboard
        </Link>
        <div className="bg-red-500/20 border border-red-500/30 rounded-xl p-8 text-center">
          <p className="text-red-400 text-lg">{error || 'Machine not found'}</p>
        </div>
      </div>
    )
  }

  const systemInfo = machineData.system_info || {}
  const processes = machineData.processes || []
  const cpuUsage = machineData.cpu_usage || 0
  const memoryUsage = machineData.memory_usage || {}
  const diskUsage = machineData.disk_usage || []
  const networkStats = machineData.network_stats || {}
  const networkInterfaces = machineData.network_interfaces || []
  const networkConnections = machineData.network_connections || []
  const installedApps = machineData.installed_apps || []
  
  const normalizedSearchTerm = searchTerm.trim().toLowerCase()

  const filteredProcesses = processes.filter(proc =>
    (proc?.name || '').toLowerCase().includes(normalizedSearchTerm)
  )

  const filteredApps = installedApps.filter(app =>
    (app?.name || '').toLowerCase().includes(normalizedSearchTerm) ||
    (app?.publisher || '').toLowerCase().includes(normalizedSearchTerm) ||
    (app?.location || '').toLowerCase().includes(normalizedSearchTerm)
  )

  const topProcesses = [...processes]
    .sort((a, b) => (Number(b?.cpu_percent) || 0) - (Number(a?.cpu_percent) || 0))
    .slice(0, 10)
  
  const cpuChartData = topProcesses.map(proc => ({
    name: (proc?.name || 'Unknown').substring(0, 15),
    cpu: Number(proc?.cpu_percent) || 0,
    memory: Number(proc?.memory_mb) || 0
  }))

  const memoryChartData = topProcesses.slice(0, 5).map(proc => ({
    name: (proc?.name || 'Unknown').substring(0, 12),
    value: Number(proc?.memory_mb) || 0
  }))

  const COLORS = ['#3b82f6', '#8b5cf6', '#ec4899', '#f59e0b', '#10b981', '#06b6d4', '#f43f5e', '#6366f1']

  // Prepare history chart data
  const historyChartData = history?.data_points?.map(point => ({
    time: new Date(point.timestamp).toLocaleTimeString(),
    cpu: toNumber(point?.cpu_usage),
    memory: toNumber(point?.memory_usage),
    processes: toNumber(point?.process_count)
  })) || []

  const screenshot = machineData.screenshot || null
  const normalizedNetworkConnections = networkConnections.map((conn) => {
    const localAddress = conn?.local_port != null && conn?.local_address && !String(conn.local_address).includes(':')
      ? `${conn.local_address}:${conn.local_port}`
      : conn?.local_address

    const remoteAddress = conn?.remote_port != null && conn?.remote_address && !String(conn.remote_address).includes(':')
      ? `${conn.remote_address}:${conn.remote_port}`
      : conn?.remote_address

    const localParsed = parseEndpoint(localAddress)
    const remoteParsed = parseEndpoint(remoteAddress)

    return {
      protocol: conn?.protocol || conn?.type || 'N/A',
      localDisplay: `${localParsed.host}:${localParsed.port}`,
      remoteDisplay: `${remoteParsed.host}:${remoteParsed.port}`,
      status: conn?.status || 'UNKNOWN'
    }
  })

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <Link to="/" className="text-blue-400 hover:text-blue-300 flex items-center gap-2">
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
          </svg>
          Back to Dashboard
        </Link>
        <span className={`px-4 py-2 rounded-full text-sm font-medium flex items-center gap-2 ${
          machineData.status === 'online'
            ? 'bg-green-500/20 text-green-400 border border-green-500/30'
            : 'bg-red-500/20 text-red-400 border border-red-500/30'
        }`}>
          <span className={`w-2 h-2 rounded-full ${
            machineData.status === 'online' ? 'bg-green-400 animate-pulse' : 'bg-red-400'
          }`}></span>
          {machineData.status}
        </span>
      </div>

      {/* Machine Header */}
      <div className="bg-slate-800/50 backdrop-blur-sm rounded-xl p-6 border border-slate-700">
        <div className="flex items-start justify-between">
          <div>
            <h1 className="text-3xl font-bold text-white mb-2">{systemInfo.hostname || 'Unknown'}</h1>
            <p className="text-slate-400 font-mono text-sm">{machineData.machine_id}</p>
          </div>
          <div className="text-right">
            <div className="text-slate-400 text-sm">Last Updated</div>
            <div className="text-white font-medium">{new Date(machineData.timestamp).toLocaleString()}</div>
          </div>
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <div className="bg-gradient-to-br from-blue-500/20 to-cyan-500/20 backdrop-blur-sm rounded-xl p-6 border border-blue-500/30">
          <div className="flex items-center justify-between mb-4">
            <div className="w-12 h-12 bg-blue-500/20 rounded-lg flex items-center justify-center">
              <svg className="w-6 h-6 text-blue-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 3v2m6-2v2M9 19v2m6-2v2M5 9H3m2 6H3m18-6h-2m2 6h-2M7 19h10a2 2 0 002-2V7a2 2 0 00-2-2H7a2 2 0 00-2 2v10a2 2 0 002 2zM9 9h6v6H9V9z" />
              </svg>
            </div>
            <span className="text-2xl font-bold text-blue-400">{systemInfo.cpu_count || 0}</span>
          </div>
          <h3 className="text-slate-400 text-sm font-medium">CPU Cores</h3>
          <p className="text-white text-lg font-semibold mt-1">{toNumber(cpuUsage).toFixed(1)}% Usage</p>
        </div>

        <div className="bg-gradient-to-br from-purple-500/20 to-pink-500/20 backdrop-blur-sm rounded-xl p-6 border border-purple-500/30">
          <div className="flex items-center justify-between mb-4">
            <div className="w-12 h-12 bg-purple-500/20 rounded-lg flex items-center justify-center">
              <svg className="w-6 h-6 text-purple-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />
              </svg>
            </div>
            <span className="text-2xl font-bold text-purple-400">{toNumber(memoryUsage.total).toFixed(1)} GB</span>
          </div>
          <h3 className="text-slate-400 text-sm font-medium">Total Memory</h3>
          <p className="text-white text-lg font-semibold mt-1">{toNumber(memoryUsage.percent).toFixed(1)}% Used</p>
        </div>

        <div className="bg-gradient-to-br from-green-500/20 to-emerald-500/20 backdrop-blur-sm rounded-xl p-6 border border-green-500/30">
          <div className="flex items-center justify-between mb-4">
            <div className="w-12 h-12 bg-green-500/20 rounded-lg flex items-center justify-center">
              <svg className="w-6 h-6 text-green-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
              </svg>
            </div>
            <span className="text-2xl font-bold text-green-400">{processes.length}</span>
          </div>
          <h3 className="text-slate-400 text-sm font-medium">Active Processes</h3>
        </div>

        <div className="bg-gradient-to-br from-orange-500/20 to-red-500/20 backdrop-blur-sm rounded-xl p-6 border border-orange-500/30">
          <div className="flex items-center justify-between mb-4">
            <div className="w-12 h-12 bg-orange-500/20 rounded-lg flex items-center justify-center">
              <svg className="w-6 h-6 text-orange-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8.111 16.404a5.5 5.5 0 017.778 0M12 20h.01m-7.08-7.071c3.904-3.905 10.236-3.905 14.141 0M1.394 9.393c5.857-5.857 15.355-5.857 21.213 0" />
              </svg>
            </div>
            <span className="text-2xl font-bold text-orange-400">{networkConnections.length}</span>
          </div>
          <h3 className="text-slate-400 text-sm font-medium">Network Connections</h3>
        </div>
      </div>

      {/* Tabs Navigation */}
      <div className="bg-slate-800/50 backdrop-blur-sm rounded-xl border border-slate-700 p-1">
        <div className="flex gap-2">
          {['overview', 'processes', 'apps', 'network', 'history', 'actions'].map((tab) => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={`flex-1 px-6 py-3 rounded-lg font-medium transition-all capitalize ${
                activeTab === tab
                  ? 'bg-blue-500 text-white shadow-lg shadow-blue-500/50'
                  : 'text-slate-400 hover:text-white hover:bg-slate-700/50'
              }`}
            >
              {tab}
            </button>
          ))}
        </div>
      </div>

      {/* Tab Content */}
      {activeTab === 'overview' && (
        <div className="space-y-6">
          {/* System Info & Charts */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* System Information */}
            <div className="bg-slate-800/50 backdrop-blur-sm rounded-xl p-6 border border-slate-700">
              <h2 className="text-xl font-bold text-white mb-4 flex items-center gap-2">
                <svg className="w-6 h-6 text-cyan-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
                System Information
              </h2>
              <div className="space-y-3">
                <div className="flex justify-between items-center py-2 border-b border-slate-700/50">
                  <span className="text-slate-400">OS</span>
                  <span className="text-white font-medium">{systemInfo.os || 'N/A'}</span>
                </div>
                <div className="flex justify-between items-center py-2 border-b border-slate-700/50">
                  <span className="text-slate-400">Platform</span>
                  <span className="text-white font-medium">{systemInfo.platform || 'N/A'}</span>
                </div>
                <div className="flex justify-between items-center py-2 border-b border-slate-700/50">
                  <span className="text-slate-400">Architecture</span>
                  <span className="text-white font-medium">{systemInfo.architecture || 'N/A'}</span>
                </div>
                <div className="flex justify-between items-center py-2 border-b border-slate-700/50">
                  <span className="text-slate-400">Total Memory</span>
                  <span className="text-white font-medium">{systemInfo.memory_gb || 0} GB</span>
                </div>
              </div>
            </div>

            {/* Memory Distribution */}
            <div className="bg-slate-800/50 backdrop-blur-sm rounded-xl p-6 border border-slate-700">
              <h2 className="text-xl font-bold text-white mb-4">Memory Distribution</h2>
              <ResponsiveContainer width="100%" height={250}>
                <PieChart>
                  <Pie
                    data={memoryChartData}
                    cx="50%"
                    cy="50%"
                    labelLine={false}
                    label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                    outerRadius={80}
                    fill="#8884d8"
                    dataKey="value"
                  >
                    {memoryChartData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip 
                    contentStyle={{ backgroundColor: '#1e293b', border: '1px solid #475569', borderRadius: '8px' }}
                    labelStyle={{ color: '#fff' }}
                  />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* CPU & Memory Charts */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="bg-slate-800/50 backdrop-blur-sm rounded-xl p-6 border border-slate-700">
              <h2 className="text-xl font-bold text-white mb-4">Top 10 Processes - CPU</h2>
              <ResponsiveContainer width="100%" height={300}>
                <BarChart data={cpuChartData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
                  <XAxis 
                    dataKey="name" 
                    stroke="#94a3b8"
                    angle={-45}
                    textAnchor="end"
                    height={80}
                    style={{ fontSize: '11px' }}
                  />
                  <YAxis stroke="#94a3b8" />
                  <Tooltip 
                    contentStyle={{ backgroundColor: '#1e293b', border: '1px solid #475569', borderRadius: '8px' }}
                    labelStyle={{ color: '#fff' }}
                  />
                  <Bar dataKey="cpu" fill="#3b82f6" radius={[8, 8, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>

            <div className="bg-slate-800/50 backdrop-blur-sm rounded-xl p-6 border border-slate-700">
              <h2 className="text-xl font-bold text-white mb-4">Memory Usage</h2>
              <ResponsiveContainer width="100%" height={300}>
                <AreaChart data={cpuChartData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
                  <XAxis 
                    dataKey="name" 
                    stroke="#94a3b8"
                    angle={-45}
                    textAnchor="end"
                    height={80}
                    style={{ fontSize: '11px' }}
                  />
                  <YAxis stroke="#94a3b8" />
                  <Tooltip 
                    contentStyle={{ backgroundColor: '#1e293b', border: '1px solid #475569', borderRadius: '8px' }}
                    labelStyle={{ color: '#fff' }}
                  />
                  <Area type="monotone" dataKey="memory" stroke="#8b5cf6" fill="#8b5cf6" fillOpacity={0.6} />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Latest Screenshot */}
          {screenshot && (
            <div className="bg-slate-800/50 backdrop-blur-sm rounded-xl p-6 border border-slate-700">
              <h2 className="text-xl font-bold text-white mb-4">Latest Screenshot</h2>
              <div className="rounded-lg overflow-hidden border border-slate-700 bg-slate-900/60">
                <img
                  src={`data:image/png;base64,${screenshot}`}
                  alt="Latest machine screenshot"
                  className="w-full h-auto object-contain max-h-[480px]"
                />
              </div>
            </div>
          )}

          {/* Disk Usage */}
          {diskUsage.length > 0 && (
            <div className="bg-slate-800/50 backdrop-blur-sm rounded-xl p-6 border border-slate-700">
              <h2 className="text-xl font-bold text-white mb-4">Disk Usage</h2>
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                {diskUsage.map((disk, idx) => (
                  <div key={idx} className="bg-slate-700/30 rounded-lg p-4">
                    <div className="flex justify-between items-center mb-2">
                      <span className="text-white font-medium">{disk.device} ({disk.mountpoint})</span>
                      <span className="text-slate-400 text-sm">{disk.fstype}</span>
                    </div>
                    <div className="relative w-full h-3 bg-slate-700 rounded-full overflow-hidden">
                      <div 
                        className={`absolute left-0 top-0 h-full rounded-full transition-all ${
                          disk.percent > 90 ? 'bg-red-500' :
                          disk.percent > 70 ? 'bg-yellow-500' :
                          'bg-green-500'
                        }`}
                        style={{ width: `${disk.percent}%` }}
                      ></div>
                    </div>
                    <div className="flex justify-between mt-2 text-sm">
                      <span className="text-slate-400">{disk.used.toFixed(1)} GB / {disk.total.toFixed(1)} GB</span>
                      <span className={`font-medium ${
                        disk.percent > 90 ? 'text-red-400' :
                        disk.percent > 70 ? 'text-yellow-400' :
                        'text-green-400'
                      }`}>{disk.percent.toFixed(1)}%</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {activeTab === 'processes' && (
        <div className="space-y-6">
          <div className="bg-slate-800/50 backdrop-blur-sm rounded-xl p-4 border border-slate-700">
            <div className="relative">
              <input
                type="text"
                placeholder="Search processes..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full bg-slate-700/50 text-white placeholder-slate-400 rounded-lg py-3 px-4 pl-12 focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
              <svg className="w-5 h-5 text-slate-400 absolute left-4 top-1/2 -translate-y-1/2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
              </svg>
            </div>
          </div>

          <div className="bg-slate-800/50 backdrop-blur-sm rounded-xl border border-slate-700 overflow-hidden">
            <div className="overflow-x-auto">
              <table className="min-w-full">
                <thead className="bg-slate-700/50">
                  <tr>
                    <th className="py-4 px-6 text-left text-xs font-semibold text-slate-300 uppercase">PID</th>
                    <th className="py-4 px-6 text-left text-xs font-semibold text-slate-300 uppercase">Name</th>
                    <th className="py-4 px-6 text-left text-xs font-semibold text-slate-300 uppercase">CPU %</th>
                    <th className="py-4 px-6 text-left text-xs font-semibold text-slate-300 uppercase">Memory (MB)</th>
                    <th className="py-4 px-6 text-left text-xs font-semibold text-slate-300 uppercase">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-700/50">
                  {filteredProcesses.map((proc, index) => (
                    <tr key={index} className="hover:bg-slate-700/30 transition-colors">
                      <td className="py-4 px-6 text-slate-400 font-mono text-sm">{proc.pid}</td>
                      <td className="py-4 px-6 text-white font-medium">{proc.name}</td>
                      <td className="py-4 px-6">
                        <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                          (Number(proc.cpu_percent) || 0) > 50 ? 'bg-red-500/20 text-red-400' :
                          (Number(proc.cpu_percent) || 0) > 20 ? 'bg-yellow-500/20 text-yellow-400' :
                          'bg-green-500/20 text-green-400'
                        }`}>
                          {(Number(proc.cpu_percent) || 0)}%
                        </span>
                      </td>
                      <td className="py-4 px-6 text-slate-300">{(Number(proc.memory_mb) || 0).toFixed(2)}</td>
                      <td className="py-4 px-6">
                        <button
                          type="button"
                          disabled={actionLoading || !proc?.pid}
                          onClick={() => void queueAction('kill_process', { pid: proc.pid }, `Kill command queued for PID ${proc.pid}`)}
                          className="px-3 py-1 rounded bg-red-500/20 border border-red-500/40 text-red-300 hover:bg-red-500/30 disabled:opacity-50"
                        >
                          Kill
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {activeTab === 'apps' && (
        <div className="space-y-6">
          <div className="bg-slate-800/50 backdrop-blur-sm rounded-xl p-4 border border-slate-700">
            <div className="relative">
              <input
                type="text"
                placeholder="Search applications..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full bg-slate-700/50 text-white placeholder-slate-400 rounded-lg py-3 px-4 pl-12 focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
              <svg className="w-5 h-5 text-slate-400 absolute left-4 top-1/2 -translate-y-1/2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
              </svg>
            </div>
          </div>

          {/* Summary */}
          <div className="bg-gradient-to-br from-blue-500/20 to-cyan-500/20 backdrop-blur-sm rounded-xl p-6 border border-blue-500/30">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-4">
                <div className="w-16 h-16 bg-blue-500/20 rounded-xl flex items-center justify-center">
                  <svg className="w-8 h-8 text-blue-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 3v2m6-2v2M9 19v2m6-2v2M5 9H3m2 6H3m18-6h-2m2 6h-2M7 19h10a2 2 0 002-2V7a2 2 0 00-2-2H7a2 2 0 00-2 2v10a2 2 0 002 2zM9 9h6v6H9V9z" />
                  </svg>
                </div>
                <div>
                  <h2 className="text-2xl font-bold text-white">{installedApps.length} Applications</h2>
                  <p className="text-slate-400">Installed on this machine</p>
                </div>
              </div>
            </div>
          </div>

          {/* Applications Grid */}
          {filteredApps.length === 0 ? (
            <div className="bg-slate-800/50 backdrop-blur-sm rounded-xl p-12 border border-slate-700 text-center">
              <svg className="w-16 h-16 text-slate-600 mx-auto mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20 13V6a2 2 0 00-2-2H6a2 2 0 00-2 2v7m16 0v5a2 2 0 01-2 2H6a2 2 0 01-2-2v-5m16 0h-2.586a1 1 0 00-.707.293l-2.414 2.414a1 1 0 01-.707.293h-3.172a1 1 0 01-.707-.293l-2.414-2.414A1 1 0 006.586 13H4" />
              </svg>
              <p className="text-slate-400 text-lg">No applications found</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-3">
              {filteredApps.map((app, index) => (
                <div key={index} className="bg-slate-800/50 backdrop-blur-sm rounded-xl p-5 border border-slate-700 hover:border-blue-500/50 transition-all group">
                  <div className="flex items-start gap-4">
                    <div className="w-14 h-14 bg-gradient-to-br from-blue-500/20 to-cyan-500/20 rounded-xl flex items-center justify-center flex-shrink-0">
                      <svg className="w-7 h-7 text-blue-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 3v2m6-2v2M9 19v2m6-2v2M5 9H3m2 6H3m18-6h-2m2 6h-2M7 19h10a2 2 0 002-2V7a2 2 0 00-2-2H7a2 2 0 00-2 2v10a2 2 0 002 2zM9 9h6v6H9V9z" />
                      </svg>
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between mb-2">
                        <h3 className="text-white font-semibold text-lg group-hover:text-blue-400 transition-colors">
                          {app.name}
                        </h3>
                        {app.version && (
                          <span className="px-2.5 py-1 bg-blue-500/20 text-blue-400 text-xs font-medium rounded-full ml-2">
                            v{app.version}
                          </span>
                        )}
                      </div>
                      
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-2 text-sm">
                        {app.publisher && (
                          <div className="flex items-center gap-2">
                            <svg className="w-4 h-4 text-slate-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
                            </svg>
                            <span className="text-slate-400">Publisher:</span>
                            <span className="text-slate-300">{app.publisher}</span>
                          </div>
                        )}
                        
                        {app.install_date && (
                          <div className="flex items-center gap-2">
                            <svg className="w-4 h-4 text-slate-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                            </svg>
                            <span className="text-slate-400">Installed:</span>
                            <span className="text-slate-300">
                              {app.install_date.length === 8 
                                ? `${app.install_date.slice(0,4)}-${app.install_date.slice(4,6)}-${app.install_date.slice(6,8)}`
                                : app.install_date
                              }
                            </span>
                          </div>
                        )}
                      </div>
                      
                      {app.location && (
                        <div className="mt-2 flex items-start gap-2">
                          <svg className="w-4 h-4 text-slate-500 mt-0.5 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 7v10a2 2 0 002 2h14a2 2 0 002-2V9a2 2 0 00-2-2h-6l-2-2H5a2 2 0 00-2 2z" />
                          </svg>
                          <span className="text-slate-500 text-xs font-mono break-all">{app.location}</span>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {activeTab === 'network' && (
        <div className="space-y-6">
          {/* Network Stats */}
          {Object.keys(networkStats).length > 0 && (
            <div className="bg-slate-800/50 backdrop-blur-sm rounded-xl p-6 border border-slate-700">
              <h2 className="text-xl font-bold text-white mb-4">Network Statistics</h2>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="bg-slate-700/30 rounded-lg p-4">
                  <div className="text-slate-400 text-sm mb-1">Bytes Sent</div>
                  <div className="text-white text-2xl font-bold">{bytesToGb(networkStats.bytes_sent)} GB</div>
                  <div className="text-slate-400 text-xs mt-1">{networkStats.packets_sent?.toLocaleString()} packets</div>
                </div>
                <div className="bg-slate-700/30 rounded-lg p-4">
                  <div className="text-slate-400 text-sm mb-1">Bytes Received</div>
                  <div className="text-white text-2xl font-bold">{bytesToGb(networkStats.bytes_recv)} GB</div>
                  <div className="text-slate-400 text-xs mt-1">{networkStats.packets_recv?.toLocaleString()} packets</div>
                </div>
                <div className="bg-red-500/10 rounded-lg p-4 border border-red-500/30">
                  <div className="text-red-400 text-sm mb-1">Errors</div>
                  <div className="text-white text-xl font-bold">In: {networkStats.errors_in || 0}</div>
                  <div className="text-white text-xl font-bold">Out: {networkStats.errors_out || 0}</div>
                </div>
                <div className="bg-yellow-500/10 rounded-lg p-4 border border-yellow-500/30">
                  <div className="text-yellow-400 text-sm mb-1">Drops</div>
                  <div className="text-white text-xl font-bold">In: {networkStats.drops_in || 0}</div>
                  <div className="text-white text-xl font-bold">Out: {networkStats.drops_out || 0}</div>
                </div>
              </div>
            </div>
          )}

          {/* Network Interfaces */}
          {networkInterfaces.length > 0 && (
            <div className="bg-slate-800/50 backdrop-blur-sm rounded-xl p-6 border border-slate-700">
              <h2 className="text-xl font-bold text-white mb-4">Network Interfaces</h2>
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                {networkInterfaces.map((iface, idx) => (
                  <div key={idx} className="bg-slate-700/30 rounded-lg p-4">
                    <div className="flex justify-between items-start mb-2">
                      <span className="text-white font-medium">{iface.interface}</span>
                      <span className="text-cyan-400 font-mono text-sm">{iface.ip}</span>
                    </div>
                    {iface.netmask && (
                      <div className="text-slate-400 text-sm">Netmask: {iface.netmask}</div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Network Connections */}
          {normalizedNetworkConnections.length > 0 && (
            <div className="bg-slate-800/50 backdrop-blur-sm rounded-xl p-6 border border-slate-700">
              <h2 className="text-xl font-bold text-white mb-4">Active Connections ({normalizedNetworkConnections.length})</h2>
              <div className="overflow-x-auto">
                <table className="min-w-full">
                  <thead className="bg-slate-700/50">
                    <tr>
                      <th className="py-3 px-4 text-left text-xs font-semibold text-slate-300 uppercase">Protocol</th>
                      <th className="py-3 px-4 text-left text-xs font-semibold text-slate-300 uppercase">Local</th>
                      <th className="py-3 px-4 text-left text-xs font-semibold text-slate-300 uppercase">Remote</th>
                      <th className="py-3 px-4 text-left text-xs font-semibold text-slate-300 uppercase">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-700/50">
                    {normalizedNetworkConnections.slice(0, 50).map((conn, index) => (
                      <tr key={index} className="hover:bg-slate-700/30 transition-colors">
                        <td className="py-3 px-4 text-slate-400 text-sm font-mono">{conn.protocol}</td>
                        <td className="py-3 px-4 text-white text-sm font-mono">{conn.localDisplay}</td>
                        <td className="py-3 px-4 text-slate-300 text-sm font-mono">{conn.remoteDisplay}</td>
                        <td className="py-3 px-4">
                          <span className={`px-2 py-1 rounded text-xs font-medium ${
                            conn.status === 'ESTABLISHED' ? 'bg-green-500/20 text-green-400' :
                            conn.status === 'LISTEN' ? 'bg-blue-500/20 text-blue-400' :
                            'bg-slate-500/20 text-slate-400'
                          }`}>
                            {conn.status}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}

      {activeTab === 'history' && (
        <div className="space-y-6">
          {historyChartData.length > 0 ? (
            <>
              <div className="bg-slate-800/50 backdrop-blur-sm rounded-xl p-6 border border-slate-700">
                <h2 className="text-xl font-bold text-white mb-4">CPU Usage (24h)</h2>
                <ResponsiveContainer width="100%" height={300}>
                  <LineChart data={historyChartData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
                    <XAxis dataKey="time" stroke="#94a3b8" />
                    <YAxis stroke="#94a3b8" />
                    <Tooltip 
                      contentStyle={{ backgroundColor: '#1e293b', border: '1px solid #475569', borderRadius: '8px' }}
                      labelStyle={{ color: '#fff' }}
                    />
                    <Line type="monotone" dataKey="cpu" stroke="#3b82f6" strokeWidth={2} />
                  </LineChart>
                </ResponsiveContainer>
              </div>

              <div className="bg-slate-800/50 backdrop-blur-sm rounded-xl p-6 border border-slate-700">
                <h2 className="text-xl font-bold text-white mb-4">Memory Usage (24h)</h2>
                <ResponsiveContainer width="100%" height={300}>
                  <AreaChart data={historyChartData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
                    <XAxis dataKey="time" stroke="#94a3b8" />
                    <YAxis stroke="#94a3b8" />
                    <Tooltip 
                      contentStyle={{ backgroundColor: '#1e293b', border: '1px solid #475569', borderRadius: '8px' }}
                      labelStyle={{ color: '#fff' }}
                    />
                    <Area type="monotone" dataKey="memory" stroke="#8b5cf6" fill="#8b5cf6" fillOpacity={0.6} />
                  </AreaChart>
                </ResponsiveContainer>
              </div>

              <div className="bg-slate-800/50 backdrop-blur-sm rounded-xl p-6 border border-slate-700">
                <h2 className="text-xl font-bold text-white mb-4">Process Count (24h)</h2>
                <ResponsiveContainer width="100%" height={300}>
                  <LineChart data={historyChartData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
                    <XAxis dataKey="time" stroke="#94a3b8" />
                    <YAxis stroke="#94a3b8" />
                    <Tooltip 
                      contentStyle={{ backgroundColor: '#1e293b', border: '1px solid #475569', borderRadius: '8px' }}
                      labelStyle={{ color: '#fff' }}
                    />
                    <Line type="monotone" dataKey="processes" stroke="#10b981" strokeWidth={2} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </>
          ) : (
            <div className="bg-slate-800/50 backdrop-blur-sm rounded-xl p-12 border border-slate-700 text-center">
              <p className="text-slate-400">No historical data available</p>
            </div>
          )}
        </div>
      )}

      {activeTab === 'actions' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="bg-slate-800/50 backdrop-blur-sm rounded-xl p-6 border border-slate-700 space-y-4">
              <h2 className="text-xl font-bold text-white">Process Actions</h2>
              <p className="text-slate-400 text-sm">Queue a remote process kill command for this machine.</p>

              <div className="flex gap-3">
                <input
                  type="number"
                  placeholder="Enter PID"
                  value={manualPid}
                  onChange={(e) => setManualPid(e.target.value)}
                  className="w-full bg-slate-700/50 text-white placeholder-slate-400 rounded-lg py-2.5 px-3 focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
                <button
                  type="button"
                  disabled={actionLoading || !manualPid}
                  onClick={() => {
                    const pid = Number(manualPid)
                    if (!Number.isFinite(pid) || pid <= 0) {
                      setActionError('Please provide a valid PID')
                      return
                    }
                    void queueAction('kill_process', { pid }, `Kill command queued for PID ${pid}`)
                  }}
                  className="px-4 py-2.5 rounded-lg bg-red-500/20 border border-red-500/40 text-red-300 hover:bg-red-500/30 disabled:opacity-50"
                >
                  Queue Kill
                </button>
              </div>
            </div>

            <div className="bg-slate-800/50 backdrop-blur-sm rounded-xl p-6 border border-slate-700 space-y-4">
              <h2 className="text-xl font-bold text-white">Application Actions</h2>
              <p className="text-slate-400 text-sm">Queue uninstall or startup-disable command by application name.</p>

              <input
                type="text"
                list="installed-app-options"
                placeholder="Application name"
                value={selectedAppName}
                onChange={(e) => setSelectedAppName(e.target.value)}
                className="w-full bg-slate-700/50 text-white placeholder-slate-400 rounded-lg py-2.5 px-3 focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
              <datalist id="installed-app-options">
                {installedApps.slice(0, 300).map((app, idx) => (
                  <option key={`${app.name}-${idx}`} value={app.name || ''} />
                ))}
              </datalist>

              <div className="flex flex-wrap gap-3">
                <button
                  type="button"
                  disabled={actionLoading || !selectedAppName.trim()}
                  onClick={() => void queueAction('uninstall_application', { name: selectedAppName.trim() }, `Uninstall command queued for ${selectedAppName.trim()}`)}
                  className="px-4 py-2 rounded-lg bg-amber-500/20 border border-amber-500/40 text-amber-300 hover:bg-amber-500/30 disabled:opacity-50"
                >
                  Queue Uninstall
                </button>
                <button
                  type="button"
                  disabled={actionLoading || !selectedAppName.trim()}
                  onClick={() => void queueAction('disable_startup_program', { name: selectedAppName.trim() }, `Disable-startup command queued for ${selectedAppName.trim()}`)}
                  className="px-4 py-2 rounded-lg bg-blue-500/20 border border-blue-500/40 text-blue-300 hover:bg-blue-500/30 disabled:opacity-50"
                >
                  Disable Startup
                </button>
              </div>
            </div>
          </div>

          {(actionMessage || actionError) && (
            <div className={`rounded-xl p-4 border ${
              actionError
                ? 'bg-red-500/20 border-red-500/30 text-red-300'
                : 'bg-green-500/20 border-green-500/30 text-green-300'
            }`}>
              {actionError || actionMessage}
            </div>
          )}

          <div className="bg-slate-800/50 backdrop-blur-sm rounded-xl p-6 border border-slate-700">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-xl font-bold text-white">Action History</h2>
              <button
                type="button"
                onClick={() => void fetchActionHistory()}
                className="px-3 py-1.5 rounded bg-slate-700/70 text-slate-200 hover:bg-slate-700"
              >
                Refresh
              </button>
            </div>

            <div className="overflow-x-auto">
              <table className="min-w-full">
                <thead className="bg-slate-700/50">
                  <tr>
                    <th className="py-3 px-4 text-left text-xs font-semibold text-slate-300 uppercase">Time</th>
                    <th className="py-3 px-4 text-left text-xs font-semibold text-slate-300 uppercase">Action</th>
                    <th className="py-3 px-4 text-left text-xs font-semibold text-slate-300 uppercase">Status</th>
                    <th className="py-3 px-4 text-left text-xs font-semibold text-slate-300 uppercase">Result</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-700/50">
                  {actionHistory.map((item) => (
                    <tr key={item.id} className="hover:bg-slate-700/30 transition-colors">
                      <td className="py-3 px-4 text-slate-300 text-xs">{item.created_at ? new Date(item.created_at).toLocaleString() : '-'}</td>
                      <td className="py-3 px-4 text-slate-100 text-sm">{item.action_type}</td>
                      <td className="py-3 px-4 text-sm">
                        <span className={`px-2 py-1 rounded text-xs font-medium ${
                          item.status === 'completed'
                            ? 'bg-green-500/20 text-green-300'
                            : item.status === 'failed'
                              ? 'bg-red-500/20 text-red-300'
                              : 'bg-blue-500/20 text-blue-300'
                        }`}>
                          {item.status}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-slate-300 text-xs">
                        {item.error || item.result?.message || '-'}
                      </td>
                    </tr>
                  ))}
                  {actionHistory.length === 0 && (
                    <tr>
                      <td colSpan={4} className="py-8 text-center text-slate-400">No actions yet.</td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export default MachineDetail
