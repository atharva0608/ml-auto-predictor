import React, { useState, useEffect, useCallback } from 'react';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, AreaChart, Area
} from 'recharts';
import {
  LayoutDashboard, Users, Server, Zap, BarChart3, History, AlertCircle,
  ChevronDown, ChevronRight, Search, Bell, CheckCircle, XCircle,
  Power, PowerOff, RefreshCw, Filter, Calendar,
  ToggleLeft, ToggleRight, Trash2, TrendingUp, DollarSign
} from 'lucide-react';

// ==============================================================================
// API CONFIGURATION
// ==============================================================================

const API_CONFIG = {
  BASE_URL: process.env.REACT_APP_API_URL || 'http://localhost:5000',
  CLIENT_ID: process.env.REACT_APP_CLIENT_ID || 'client-001',
  REFRESH_INTERVAL: 30000, // 30 seconds
};

// ==============================================================================
// API CLIENT
// ==============================================================================

class APIClient {
  constructor(baseUrl, clientId) {
    this.baseUrl = baseUrl;
    this.clientId = clientId;
  }

  async request(endpoint, options = {}) {
    try {
      const response = await fetch(`${this.baseUrl}${endpoint}`, {
        ...options,
        headers: {
          'Content-Type': 'application/json',
          ...options.headers,
        },
      });

      if (!response.ok) {
        const error = await response.json().catch(() => ({}));
        throw new Error(error.error || `API Error: ${response.status} ${response.statusText}`);
      }

      return await response.json();
    } catch (error) {
      console.error(`API Request Failed: ${endpoint}`, error);
      throw error;
    }
  }

  // Client APIs
  async getClientDetails() {
    return this.request(`/api/client/${this.clientId}`);
  }

  async getAgents() {
    return this.request(`/api/client/${this.clientId}/agents`);
  }

  async toggleAgent(agentId, enabled) {
    return this.request(`/api/client/agents/${agentId}/toggle-enabled`, {
      method: 'POST',
      body: JSON.stringify({ enabled }),
    });
  }

  async updateAgentSettings(agentId, settings) {
    return this.request(`/api/client/agents/${agentId}/settings`, {
      method: 'POST',
      body: JSON.stringify(settings),
    });
  }

  async getInstances() {
    return this.request(`/api/client/${this.clientId}/instances`);
  }

  async getInstancePricing(instanceId) {
    return this.request(`/api/client/instances/${instanceId}/pricing`);
  }

  async forceSwitch(instanceId, body) {
    return this.request(`/api/client/instances/${instanceId}/force-switch`, {
      method: 'POST',
      body: JSON.stringify(body),
    });
  }

  async getSavings(range = 'monthly') {
    return this.request(`/api/client/${this.clientId}/savings?range=${range}`);
  }

  async getSwitchHistory(instanceId = null) {
    const query = instanceId ? `?instance_id=${instanceId}` : '';
    return this.request(`/api/client/${this.clientId}/switch-history${query}`);
  }
}

const api = new APIClient(API_CONFIG.BASE_URL, API_CONFIG.CLIENT_ID);

// ==============================================================================
// SHARED COMPONENTS
// ==============================================================================

const LoadingSpinner = ({ size = 'md' }) => {
  const sizeClasses = {
    sm: 'w-4 h-4',
    md: 'w-8 h-8',
    lg: 'w-12 h-12',
  };
  return (
    <div className={`animate-spin rounded-full border-t-2 border-b-2 border-blue-500 ${sizeClasses[size]}`}></div>
  );
};

const StatCard = ({ title, value, icon, subtitle, trend }) => (
  <div className="bg-white p-6 rounded-lg shadow-md hover:shadow-lg transition-shadow">
    <div className="flex items-center justify-between">
      <div className="flex-1">
        <p className="text-sm font-medium text-gray-500 uppercase tracking-wider">{title}</p>
        <p className="text-3xl font-bold text-gray-900 mt-2">{value}</p>
        {subtitle && (
          <p className="text-sm text-gray-600 mt-1">{subtitle}</p>
        )}
        {trend && (
          <div className={`flex items-center mt-2 text-sm ${trend.positive ? 'text-green-600' : 'text-red-600'}`}>
            <TrendingUp size={14} className="mr-1" />
            <span>{trend.value}</span>
          </div>
        )}
      </div>
      <div className="bg-blue-100 text-blue-600 p-4 rounded-full">
        {icon}
      </div>
    </div>
  </div>
);

const CustomTooltip = ({ active, payload, label }) => {
  if (active && payload && payload.length) {
    return (
      <div className="bg-white p-4 rounded-lg shadow-xl border border-gray-200">
        <p className="font-semibold text-gray-800 mb-2">{label}</p>
        {payload.map((entry, index) => (
          <p key={`item-${index}`} style={{ color: entry.color }} className="text-sm font-medium">
            {`${entry.name}: ${entry.value.toLocaleString('en-US', { style: 'currency', currency: 'USD' })}`}
          </p>
        ))}
      </div>
    );
  }
  return null;
};

const SavingsComparisonChart = ({ data }) => (
  <div className="bg-white p-6 rounded-lg shadow-md">
    <h3 className="text-lg font-semibold text-gray-800 mb-4">Cost Comparison: Always On-Demand vs Our Model</h3>
    <ResponsiveContainer width="100%" height={320}>
      <AreaChart data={data} margin={{ top: 10, right: 30, left: 0, bottom: 0 }}>
        <defs>
          <linearGradient id="colorOnDemand" x1="0" y1="0" x2="0" y2="1">
            <stop offset="5%" stopColor="#ef4444" stopOpacity={0.3}/>
            <stop offset="95%" stopColor="#ef4444" stopOpacity={0}/>
          </linearGradient>
          <linearGradient id="colorModel" x1="0" y1="0" x2="0" y2="1">
            <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.3}/>
            <stop offset="95%" stopColor="#3b82f6" stopOpacity={0}/>
          </linearGradient>
        </defs>
        <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
        <XAxis dataKey="name" tick={{ fill: '#6b7280', fontSize: 12 }} />
        <YAxis tickFormatter={(value) => `$${(value / 1000).toFixed(1)}k`} tick={{ fill: '#6b7280', fontSize: 12 }} />
        <Tooltip content={<CustomTooltip />} />
        <Legend wrapperStyle={{ paddingTop: '20px' }} />
        <Area type="monotone" dataKey="onDemandCost" stroke="#ef4444" fill="url(#colorOnDemand)" name="Always On-Demand Cost" strokeWidth={2} />
        <Area type="monotone" dataKey="modelCost" stroke="#3b82f6" fill="url(#colorModel)" name="Our Model Cost" strokeWidth={2} />
      </AreaChart>
    </ResponsiveContainer>
  </div>
);

const MonthlySavingsChart = ({ data }) => (
  <div className="bg-white p-6 rounded-lg shadow-md">
    <h3 className="text-lg font-semibold text-gray-800 mb-4">Monthly Savings Realized</h3>
    <ResponsiveContainer width="100%" height={320}>
      <BarChart data={data} margin={{ top: 10, right: 30, left: 0, bottom: 0 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
        <XAxis dataKey="name" tick={{ fill: '#6b7280', fontSize: 12 }} />
        <YAxis tickFormatter={(value) => `$${(value / 1000).toFixed(1)}k`} tick={{ fill: '#6b7280', fontSize: 12 }} />
        <Tooltip content={<CustomTooltip />} />
        <Legend wrapperStyle={{ paddingTop: '20px' }} />
        <Bar dataKey="savings" fill="#34d399" name="Realized Savings" radius={[8, 8, 0, 0]} />
      </BarChart>
    </ResponsiveContainer>
  </div>
);

const SwitchHistoryTable = ({ history, loading }) => (
  <div className="bg-white rounded-lg shadow-md overflow-hidden">
    <div className="px-6 py-4 border-b border-gray-200">
      <h3 className="text-lg font-semibold text-gray-800">Recent Switch History</h3>
    </div>
    <div className="overflow-x-auto">
      <table className="min-w-full divide-y divide-gray-200">
        <thead className="bg-gray-50">
          <tr>
            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Timestamp</th>
            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Instance ID</th>
            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">From</th>
            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">To</th>
            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Trigger</th>
            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Price</th>
            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Impact</th>
          </tr>
        </thead>
        <tbody className="bg-white divide-y divide-gray-200">
          {loading ? (
            <tr><td colSpan="7" className="text-center py-8"><LoadingSpinner /></td></tr>
          ) : history.length === 0 ? (
             <tr><td colSpan="7" className="text-center py-8 text-gray-500">No switch history available</td></tr>
          ) : (
            history.map(sw => (
              <tr key={sw.id} className="hover:bg-gray-50 transition-colors">
                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-700">
                  {new Date(sw.timestamp).toLocaleString()}
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 font-mono">
                  {sw.instanceId.substring(0, 10)}...
                </td>
                <td className="px-6 py-4 whitespace-nowrap">
                  <div className="flex flex-col">
                    <span className={`inline-flex px-2 py-1 rounded-full text-xs font-medium ${sw.fromMode === 'ondemand' ? 'bg-red-100 text-red-700' : 'bg-green-100 text-green-700'}`}>
                      {sw.fromMode}
                    </span>
                    <span className="text-xs text-gray-400 mt-1">{sw.fromPool}</span>
                  </div>
                </td>
                <td className="px-6 py-4 whitespace-nowrap">
                  <div className="flex flex-col">
                    <span className={`inline-flex px-2 py-1 rounded-full text-xs font-medium ${sw.toMode === 'ondemand' ? 'bg-red-100 text-red-700' : 'bg-green-100 text-green-700'}`}>
                      {sw.toMode}
                    </span>
                    <span className="text-xs text-gray-400 mt-1">{sw.toPool}</span>
                  </div>
                </td>
                <td className="px-6 py-4 whitespace-nowrap">
                  <span className={`inline-flex px-2 py-1 rounded-full text-xs font-medium ${sw.trigger === 'manual' ? 'bg-purple-100 text-purple-700' : 'bg-blue-100 text-blue-700'}`}>
                    {sw.trigger}
                  </span>
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-700 font-medium">
                  ${sw.price.toFixed(4)}/hr
                </td>
                <td className={`px-6 py-4 whitespace-nowrap text-sm font-bold ${sw.savingsImpact >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                  {sw.savingsImpact >= 0 ? '+' : ''}${sw.savingsImpact.toFixed(4)}/hr
                </td>
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  </div>
);

// ==============================================================================
// CLIENT OVERVIEW TAB
// ==============================================================================

const ClientOverviewTab = () => {
  const [client, setClient] = useState(null);
  const [history, setHistory] = useState([]);
  const [savingsData, setSavingsData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const loadData = async () => {
      setLoading(true);
      setError(null);
      try {
        const [clientData, historyData, savings] = await Promise.all([
          api.getClientDetails(),
          api.getSwitchHistory(),
          api.getSavings('monthly')
        ]);
        setClient(clientData);
        setHistory(historyData.slice(0, 10));
        setSavingsData(savings);
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };
    loadData();
    
    const interval = setInterval(loadData, API_CONFIG.REFRESH_INTERVAL);
    return () => clearInterval(interval);
  }, []);

  if (loading) {
    return <div className="flex justify-center items-center h-64"><LoadingSpinner size="lg" /></div>;
  }

  if (error) {
    return <div className="bg-red-50 border border-red-200 text-red-700 p-4 rounded-lg">Error: {error}</div>;
  }

  if (!client) {
    return <div className="text-gray-500 p-4">No client data available</div>;
  }

  const totalSavingsPercent = savingsData.length > 0 
    ? ((savingsData.reduce((sum, d) => sum + d.savings, 0) / savingsData.reduce((sum, d) => sum + d.onDemandCost, 0)) * 100).toFixed(1)
    : 0;

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <StatCard 
          title="Instances Monitored" 
          value={client.instances} 
          icon={<Zap size={28} />}
          subtitle="Active instances"
        />
        <StatCard 
          title="Agents Online" 
          value={`${client.agentsOnline} / ${client.agentsTotal}`}
          icon={<Server size={28} />}
          subtitle={client.agentsOnline === client.agentsTotal ? 'All operational' : 'Some offline'}
        />
        <StatCard 
          title="Lifetime Savings" 
          value={client.totalSavings.toLocaleString('en-US', { style: 'currency', currency: 'USD' })}
          icon={<DollarSign size={28} />}
          subtitle="Total saved to date"
          trend={{ positive: true, value: `${totalSavingsPercent}% avg savings` }}
        />
        <StatCard 
          title="Last Sync" 
          value={client.lastSync ? new Date(client.lastSync).toLocaleTimeString() : 'Never'}
          icon={<RefreshCw size={28} />}
          subtitle={client.lastSync ? new Date(client.lastSync).toLocaleDateString() : 'No sync yet'}
        />
      </div>
      
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <SavingsComparisonChart data={savingsData} />
        <MonthlySavingsChart data={savingsData} />
      </div>
      
      <SwitchHistoryTable history={history} loading={false} />
    </div>
  );
};

// ==============================================================================
// AGENTS TAB
// ==============================================================================

const ClientAgentsTab = () => {
  const [agents, setAgents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [toggling, setToggling] = useState(null);
  const [updatingSettings, setUpdatingSettings] = useState(null);
  const [error, setError] = useState(null);

  const loadAgents = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await api.getAgents();
      setAgents(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAgents();
    const interval = setInterval(loadAgents, API_CONFIG.REFRESH_INTERVAL);
    return () => clearInterval(interval);
  }, [loadAgents]);

  const handleToggle = async (agentId, currentEnabled) => {
    setToggling(agentId);
    try {
      await api.toggleAgent(agentId, !currentEnabled);
      await loadAgents();
    } catch (error) {
      console.error('Failed to toggle agent:', error);
      alert('Failed to toggle agent. Please try again.');
    } finally {
      setToggling(null);
    }
  };

  const handleSettingToggle = async (agentId, setting, currentValue) => {
    setUpdatingSettings(agentId);
    try {
      const updates = { [setting]: !currentValue };
      await api.updateAgentSettings(agentId, updates);
      await loadAgents();
    } catch (error) {
      console.error('Failed to update settings:', error);
      alert('Failed to update settings. Please try again.');
    } finally {
      setUpdatingSettings(null);
    }
  };

  if (error) {
    return <div className="bg-red-50 border border-red-200 text-red-700 p-4 rounded-lg">Error: {error}</div>;
  }
  
  return (
    <div className="bg-white rounded-lg shadow-md overflow-hidden">
      <div className="px-6 py-4 border-b border-gray-200 flex justify-between items-center">
        <h3 className="text-lg font-semibold text-gray-800">Agent Management</h3>
        <span className="text-sm text-gray-600">{agents.filter(a => a.status === 'online').length} online / {agents.length} total</span>
      </div>
      <div className="overflow-x-auto">
        <table className="min-w-full divide-y divide-gray-200">
          <thead className="bg-gray-50">
            <tr>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Agent ID</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Status</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Last Heartbeat</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Instances</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Enabled</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Auto Switch</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Auto Terminate</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Actions</th>
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-gray-200">
            {loading ? (
              <tr><td colSpan="8" className="text-center py-8"><LoadingSpinner /></td></tr>
            ) : agents.length === 0 ? (
               <tr><td colSpan="8" className="text-center py-8 text-gray-500">No agents found</td></tr>
            ) : (
              agents.map(agent => (
                <tr key={agent.id} className="hover:bg-gray-50 transition-colors">
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-700 font-mono">{agent.id}</td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <span className={`flex items-center space-x-2 ${agent.status === 'online' ? 'text-green-600' : 'text-red-600'}`}>
                      {agent.status === 'online' ? <CheckCircle size={16} /> : <XCircle size={16} />}
                      <span className="capitalize font-medium">{agent.status}</span>
                    </span>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600">
                    {agent.lastHeartbeat ? new Date(agent.lastHeartbeat).toLocaleString() : 'Never'}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-700 font-semibold">{agent.instanceCount}</td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <span className={`inline-flex px-3 py-1 rounded-full text-xs font-medium ${agent.enabled ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-700'}`}>
                      {agent.enabled ? 'Enabled' : 'Disabled'}
                    </span>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <button
                      onClick={() => handleSettingToggle(agent.id, 'auto_switch_enabled', agent.auto_switch_enabled)}
                      disabled={updatingSettings === agent.id}
                      className={`flex items-center space-x-2 px-3 py-2 rounded-md text-xs font-medium transition-all ${
                        agent.auto_switch_enabled 
                          ? 'bg-blue-100 text-blue-700 hover:bg-blue-200' 
                          : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                      } disabled:opacity-50 disabled:cursor-not-allowed`}
                      title="Toggle automatic instance switching"
                    >
                      {updatingSettings === agent.id ? (
                        <LoadingSpinner size="sm" />
                      ) : agent.auto_switch_enabled ? (
                        <><ToggleRight size={16} /> <span>ON</span></>
                      ) : (
                        <><ToggleLeft size={16} /> <span>OFF</span></>
                      )}
                    </button>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <button
                      onClick={() => handleSettingToggle(agent.id, 'auto_terminate_enabled', agent.auto_terminate_enabled)}
                      disabled={updatingSettings === agent.id}
                      className={`flex items-center space-x-2 px-3 py-2 rounded-md text-xs font-medium transition-all ${
                        agent.auto_terminate_enabled 
                          ? 'bg-red-100 text-red-700 hover:bg-red-200' 
                          : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                      } disabled:opacity-50 disabled:cursor-not-allowed`}
                      title="Toggle automatic termination of old instances"
                    >
                      {updatingSettings === agent.id ? (
                        <LoadingSpinner size="sm" />
                      ) : agent.auto_terminate_enabled ? (
                        <><Trash2 size={16} /> <span>ON</span></>
                      ) : (
                        <><ToggleLeft size={16} /> <span>OFF</span></>
                      )}
                    </button>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <button
                      onClick={() => handleToggle(agent.id, agent.enabled)}
                      disabled={toggling === agent.id}
                      className={`flex items-center justify-center px-4 py-2 rounded-md text-xs font-medium text-white transition-all ${
                        agent.enabled ? 'bg-red-500 hover:bg-red-600' : 'bg-green-500 hover:bg-green-600'
                      } disabled:bg-gray-300 disabled:cursor-not-allowed`}
                    >
                      {toggling === agent.id ? (
                        <LoadingSpinner size="sm" />
                      ) : (
                        <>
                          {agent.enabled ? <PowerOff size={14} className="mr-1" /> : <Power size={14} className="mr-1" />}
                          {agent.enabled ? 'Disable' : 'Enable'}
                        </>
                      )}
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};

// ==============================================================================
// INSTANCE DETAIL PANEL
// ==============================================================================

const InstanceDetailPanel = ({ instanceId }) => {
  const [pricing, setPricing] = useState(null);
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [switching, setSwitching] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    const loadData = async () => {
      setLoading(true);
      setError(null);
      try {
        const [pricingData, historyData] = await Promise.all([
          api.getInstancePricing(instanceId),
          api.getSwitchHistory(instanceId)
        ]);
        setPricing(pricingData);
        setHistory(historyData.slice(0, 5));
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };
    loadData();
  }, [instanceId]);

  const handleForceSwitch = async (body) => {
    setSwitching(body.target === 'ondemand' ? 'ondemand' : body.pool_id);
    try {
      await api.forceSwitch(instanceId, body);
      alert('✓ Switch command queued! Agent will execute on next check.');
    } catch (e) {
      console.error('Switch failed', e);
      alert('✗ Switch failed: ' + e.message);
    } finally {
      setSwitching(null);
    }
  };

  if (loading) {
    return <tr className="bg-gray-50"><td colSpan="9" className="py-8"><div className="flex justify-center"><LoadingSpinner /></div></td></tr>;
  }

  if (error) {
    return <tr className="bg-red-50"><td colSpan="9" className="p-4 text-red-700">Error: {error}</td></tr>;
  }

  if (!pricing) {
    return <tr className="bg-gray-50"><td colSpan="9" className="p-4 text-gray-500">No pricing data available</td></tr>;
  }
  
  return (
    <tr className="bg-gradient-to-r from-gray-50 to-gray-100">
      <td colSpan="9" className="p-6">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Live Pricing */}
          <div className="lg:col-span-1 space-y-4">
            <h4 className="text-md font-semibold text-gray-800 flex items-center">
              <DollarSign size={18} className="mr-2" />
              Live Pricing
            </h4>
            
            {/* On-Demand Option */}
            <div className="bg-white p-4 rounded-lg border-2 border-red-200 shadow-sm hover:shadow-md transition-shadow">
              <div className="flex justify-between items-center">
                <div className="flex-1">
                  <p className="text-sm font-medium text-red-700 uppercase tracking-wide">On-Demand</p>
                  <p className="text-2xl font-bold text-gray-900 mt-1">${pricing.onDemand.price.toFixed(4)}</p>
                  <p className="text-xs text-gray-500 mt-1">per hour</p>
                </div>
                <button
                  onClick={() => handleForceSwitch({ target: 'ondemand' })}
                  disabled={switching === 'ondemand'}
                  className="px-4 py-2 text-xs font-medium text-white bg-red-500 rounded-md hover:bg-red-600 disabled:bg-gray-300 disabled:cursor-not-allowed transition-colors"
                >
                  {switching === 'ondemand' ? <LoadingSpinner size="sm" /> : 'Force Fallback'}
                </button>
              </div>
            </div>
            
            {/* Spot Pool Options */}
            <div className="space-y-3 max-h-80 overflow-y-auto pr-2">
              {pricing.pools.map(pool => (
                <div key={pool.id} className="bg-white p-4 rounded-lg border border-gray-200 shadow-sm hover:shadow-md transition-all hover:border-blue-300">
                  <div className="flex justify-between items-start">
                    <div className="flex-1">
                      <p className="text-xs font-medium text-blue-700 font-mono bg-blue-50 px-2 py-1 rounded inline-block mb-2">
                        {pool.id}
                      </p>
                      <p className="text-2xl font-bold text-gray-900">${pool.price.toFixed(4)}</p>
                      <div className="flex items-center mt-2">
                        <span className="text-xs font-medium text-green-600 bg-green-50 px-2 py-1 rounded">
                          {pool.savings.toFixed(2)}% savings
                        </span>
                        <span className="text-xs text-gray-500 ml-2">
                          ${((pricing.onDemand.price - pool.price) * 24 * 30).toFixed(2)}/mo
                        </span>
                      </div>
                    </div>
                    <button
                      onClick={() => handleForceSwitch({ target: 'pool', pool_id: pool.id })}
                      disabled={switching === pool.id}
                      className="ml-3 px-4 py-2 text-xs font-medium text-white bg-blue-500 rounded-md hover:bg-blue-600 disabled:bg-gray-300 disabled:cursor-not-allowed transition-colors"
                    >
                      {switching === pool.id ? <LoadingSpinner size="sm" /> : 'Switch Here'}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
          
          {/* Switch History */}
          <div className="lg:col-span-2 bg-white p-4 rounded-lg shadow-sm">
            <h4 className="text-md font-semibold text-gray-800 mb-4 flex items-center">
              <History size={18} className="mr-2" />
              Instance Switch History
            </h4>
            {history.length === 0 ? (
              <p className="text-gray-500 text-center py-8">No switch history for this instance</p>
            ) : (
              <div className="space-y-3 max-h-72 overflow-y-auto">
                {history.map(sw => (
                  <div key={sw.id} className="border border-gray-200 rounded-lg p-4 hover:bg-gray-50 transition-colors">
                    <div className="flex justify-between items-start">
                      <div className="flex-1">
                        <div className="flex items-center space-x-2 mb-2">
                          <span className={`px-2 py-1 rounded text-xs font-medium ${sw.trigger === 'manual' ? 'bg-purple-100 text-purple-700' : 'bg-blue-100 text-blue-700'}`}>
                            {sw.trigger}
                          </span>
                          <span className="text-sm text-gray-600">{new Date(sw.timestamp).toLocaleString()}</span>
                        </div>
                        <div className="flex items-center space-x-3">
                          <span className={`px-2 py-1 rounded-full text-xs ${sw.fromMode === 'ondemand' ? 'bg-red-100 text-red-700' : 'bg-green-100 text-green-700'}`}>
                            {sw.fromMode}
                          </span>
                          <span className="text-gray-400">→</span>
                          <span className={`px-2 py-1 rounded-full text-xs ${sw.toMode === 'ondemand' ? 'bg-red-100 text-red-700' : 'bg-green-100 text-green-700'}`}>
                            {sw.toMode}
                          </span>
                        </div>
                      </div>
                      <div className="text-right">
                        <p className="text-sm font-medium text-gray-700">${sw.price.toFixed(4)}/hr</p>
                        <p className={`text-sm font-bold ${sw.savingsImpact >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                          {sw.savingsImpact >= 0 ? '+' : ''}${sw.savingsImpact.toFixed(4)}/hr
                        </p>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </td>
    </tr>
  );
};

// ==============================================================================
// INSTANCES TAB
// ==============================================================================

const ClientInstancesTab = () => {
  const [instances, setInstances] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedInstanceId, setSelectedInstanceId] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    const loadInstances = async () => {
      setLoading(true);
      setError(null);
      try {
        const data = await api.getInstances();
        setInstances(data);
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };
    loadInstances();
    
    const interval = setInterval(loadInstances, API_CONFIG.REFRESH_INTERVAL);
    return () => clearInterval(interval);
  }, []);

  const toggleInstanceDetail = (instanceId) => {
    setSelectedInstanceId(prevId => prevId === instanceId ? null : instanceId);
  };

  if (error) {
    return <div className="bg-red-50 border border-red-200 text-red-700 p-4 rounded-lg">Error: {error}</div>;
  }
  
  return (
    <div className="bg-white rounded-lg shadow-md overflow-hidden">
      <div className="px-6 py-4 border-b border-gray-200 flex justify-between items-center">
        <h3 className="text-lg font-semibold text-gray-800">Instance Management</h3>
        <span className="text-sm text-gray-600">{instances.length} active instances</span>
      </div>
      <div className="overflow-x-auto">
        <table className="min-w-full divide-y divide-gray-200">
          <thead className="bg-gray-50">
            <tr>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider w-10"></th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Instance ID</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Type</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">AZ</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Mode</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Pool ID</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Current Price</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Savings</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Last Switch</th>
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-gray-200">
            {loading ? (
              <tr><td colSpan="9" className="text-center py-8"><LoadingSpinner /></td></tr>
            ) : instances.length === 0 ? (
               <tr><td colSpan="9" className="text-center py-8 text-gray-500">No instances found</td></tr>
            ) : (
              instances.map(inst => (
                <React.Fragment key={inst.id}>
                  <tr 
                    className="hover:bg-gray-50 cursor-pointer transition-colors" 
                    onClick={() => toggleInstanceDetail(inst.id)}
                  >
                    <td className="px-6 py-4">
                      {selectedInstanceId === inst.id ? <ChevronDown size={18} className="text-gray-600" /> : <ChevronRight size={18} className="text-gray-400" />}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-700 font-mono">{inst.id}</td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-700 font-medium">{inst.type}</td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600">{inst.az}</td>
                    <td className="px-6 py-4 whitespace-nowrap">
                       <span className={`inline-flex px-3 py-1 rounded-full text-xs font-medium ${inst.mode === 'ondemand' ? 'bg-red-100 text-red-700' : 'bg-green-100 text-green-700'}`}>
                         {inst.mode}
                       </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600 font-mono">{inst.poolId}</td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm">
                        <span className="font-bold text-gray-900">${inst.spotPrice.toFixed(4)}</span>
                        <span className="text-gray-500"> / ${inst.onDemandPrice.toFixed(4)}</span>
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="flex items-center">
                        <span className="text-sm font-bold text-green-600">
                          {(((inst.onDemandPrice - inst.spotPrice) / inst.onDemandPrice) * 100).toFixed(1)}%
                        </span>
                        <span className="text-xs text-gray-500 ml-2">
                          ${((inst.onDemandPrice - inst.spotPrice) * 24 * 30).toFixed(2)}/mo
                        </span>
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600">
                      {inst.lastSwitch ? new Date(inst.lastSwitch).toLocaleString() : 'Never'}
                    </td>
                  </tr>
                  {selectedInstanceId === inst.id && <InstanceDetailPanel instanceId={inst.id} />}
                </React.Fragment>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};

// ==============================================================================
// SAVINGS TAB
// ==============================================================================

const ClientSavingsTab = () => {
  const [savingsData, setSavingsData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [totalSavings, setTotalSavings] = useState(0);

  useEffect(() => {
    const loadData = async () => {
      setLoading(true);
      setError(null);
      try {
        const [data, clientData] = await Promise.all([
          api.getSavings('monthly'),
          api.getClientDetails()
        ]);
        setSavingsData(data);
        setTotalSavings(clientData.totalSavings);
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };
    loadData();
    
    const interval = setInterval(loadData, API_CONFIG.REFRESH_INTERVAL);
    return () => clearInterval(interval);
  }, []);

  if (loading) {
    return <div className="flex justify-center items-center h-64"><LoadingSpinner size="lg" /></div>;
  }

  if (error) {
    return <div className="bg-red-50 border border-red-200 text-red-700 p-4 rounded-lg">Error: {error}</div>;
  }
  
  const avgMonthlySavings = savingsData.length > 0 
    ? savingsData.reduce((sum, d) => sum + d.savings, 0) / savingsData.length 
    : 0;
  
  const totalBaseline = savingsData.reduce((sum, d) => sum + d.onDemandCost, 0);
  const totalActual = savingsData.reduce((sum, d) => sum + d.modelCost, 0);
  const totalSavingsPercent = totalBaseline > 0 ? ((totalBaseline - totalActual) / totalBaseline * 100) : 0;
  
  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <StatCard 
          title="Total Savings" 
          value={totalSavings.toLocaleString('en-US', { style: 'currency', currency: 'USD' })} 
          icon={<DollarSign size={28} />}
          subtitle="Lifetime cumulative"
        />
        <StatCard 
          title="Avg Monthly Savings" 
          value={avgMonthlySavings.toLocaleString('en-US', { style: 'currency', currency: 'USD' })} 
          icon={<TrendingUp size={28} />}
          subtitle="Over last 12 months"
        />
        <StatCard 
          title="Savings Rate" 
          value={`${totalSavingsPercent.toFixed(1)}%`}
          icon={<BarChart3 size={28} />}
          subtitle="vs always on-demand"
          trend={{ positive: true, value: 'Consistently high' }}
        />
      </div>
      
      <SavingsComparisonChart data={savingsData} />
      <MonthlySavingsChart data={savingsData} />
      
      {/* Monthly Breakdown Table */}
      <div className="bg-white rounded-lg shadow-md overflow-hidden">
        <div className="px-6 py-4 border-b border-gray-200">
          <h3 className="text-lg font-semibold text-gray-800">Monthly Breakdown</h3>
        </div>
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Month</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">On-Demand Cost</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Actual Cost</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Savings</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Savings %</th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {savingsData.length === 0 ? (
                <tr><td colSpan="5" className="text-center py-8 text-gray-500">No savings data available</td></tr>
              ) : (
                savingsData.map((month, idx) => {
                  const savingsPercent = month.onDemandCost > 0 
                    ? ((month.onDemandCost - month.modelCost) / month.onDemandCost * 100) 
                    : 0;
                  return (
                    <tr key={idx} className="hover:bg-gray-50 transition-colors">
                      <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">{month.name}</td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-700">${month.onDemandCost.toLocaleString()}</td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-700">${month.modelCost.toLocaleString()}</td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm font-bold text-green-600">${month.savings.toLocaleString()}</td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span className="inline-flex px-3 py-1 rounded-full text-xs font-medium bg-green-100 text-green-700">
                          {savingsPercent.toFixed(1)}%
                        </span>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

// ==============================================================================
// SWITCH HISTORY TAB
// ==============================================================================

const ClientSwitchHistoryTab = () => {
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [filterTrigger, setFilterTrigger] = useState('all');

  useEffect(() => {
    const loadData = async () => {
      setLoading(true);
      setError(null);
      try {
        const data = await api.getSwitchHistory();
        setHistory(data);
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };
    loadData();
    
    const interval = setInterval(loadData, API_CONFIG.REFRESH_INTERVAL);
    return () => clearInterval(interval);
  }, []);

  if (error) {
    return <div className="bg-red-50 border border-red-200 text-red-700 p-4 rounded-lg">Error: {error}</div>;
  }
  
  const filteredHistory = filterTrigger === 'all' 
    ? history 
    : history.filter(h => h.trigger === filterTrigger);
  
  const totalSwitches = history.length;
  const manualSwitches = history.filter(h => h.trigger === 'manual').length;
  const modelSwitches = history.filter(h => h.trigger === 'model').length;
  
  return (
    <div className="space-y-6">
      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <StatCard 
          title="Total Switches" 
          value={totalSwitches}
          icon={<RefreshCw size={28} />}
          subtitle="All time"
        />
        <StatCard 
          title="Model Switches" 
          value={modelSwitches}
          icon={<Zap size={28} />}
          subtitle="Automated by ML"
        />
        <StatCard 
          title="Manual Switches" 
          value={manualSwitches}
          icon={<Users size={28} />}
          subtitle="Dashboard initiated"
        />
      </div>
      
      {/* Filters */}
      <div className="bg-white p-4 rounded-lg shadow-md flex justify-between items-center">
        <h2 className="text-xl font-semibold text-gray-800">Complete Switch History</h2>
        <div className="flex space-x-2">
          <button 
            onClick={() => setFilterTrigger('all')}
            className={`px-4 py-2 rounded-md text-sm font-medium transition-colors ${
              filterTrigger === 'all' 
                ? 'bg-blue-500 text-white' 
                : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
            }`}
          >
            All ({totalSwitches})
          </button>
          <button 
            onClick={() => setFilterTrigger('model')}
            className={`px-4 py-2 rounded-md text-sm font-medium transition-colors ${
              filterTrigger === 'model' 
                ? 'bg-blue-500 text-white' 
                : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
            }`}
          >
            Model ({modelSwitches})
          </button>
          <button 
            onClick={() => setFilterTrigger('manual')}
            className={`px-4 py-2 rounded-md text-sm font-medium transition-colors ${
              filterTrigger === 'manual' 
                ? 'bg-blue-500 text-white' 
                : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
            }`}
          >
            Manual ({manualSwitches})
          </button>
        </div>
      </div>
      
      <SwitchHistoryTable history={filteredHistory} loading={loading} />
    </div>
  );
};

// ==============================================================================
// CLIENT SIDEBAR
// ==============================================================================

const ClientSidebar = ({ onSelectPage, activePage }) => {
  const menuItems = [
    { id: 'overview', label: 'Overview', icon: <LayoutDashboard size={18} /> },
    { id: 'instances', label: 'Instances', icon: <Zap size={18} /> },
    { id: 'agents', label: 'Agents', icon: <Server size={18} /> },
    { id: 'savings', label: 'Savings', icon: <BarChart3 size={18} /> },
    { id: 'switchhistory', label: 'Switch History', icon: <History size={18} /> },
  ];

  return (
    <div className="w-64 bg-gradient-to-b from-gray-900 to-gray-800 text-white h-screen flex flex-col fixed top-0 left-0 shadow-2xl">
      <div className="p-6 border-b border-gray-700">
        <h1 className="text-2xl font-bold text-white">Spot Optimizer</h1>
        <p className="text-xs text-gray-400 mt-1">Client Dashboard</p>
      </div>
      <nav className="flex-1 p-4">
        <ul className="space-y-2">
          {menuItems.map(item => {
            const isActive = activePage === item.id;
            return (
              <li key={item.id}>
                <button
                  onClick={() => onSelectPage(item.id)}
                  className={`flex items-center w-full px-4 py-3 rounded-lg text-sm font-medium transition-all ${
                    isActive 
                      ? 'bg-blue-600 text-white shadow-lg' 
                      : 'text-gray-300 hover:bg-gray-700 hover:text-white'
                  }`}
                >
                  {item.icon}
                  <span className="ml-3">{item.label}</span>
                </button>
              </li>
            );
          })}
        </ul>
      </nav>
      <div className="p-4 border-t border-gray-700">
        <div className="bg-gray-700 rounded-lg p-3">
          <p className="text-xs text-gray-400">Client ID</p>
          <p className="text-xs font-mono text-gray-300 mt-1">{API_CONFIG.CLIENT_ID}</p>
        </div>
      </div>
    </div>
  );
};

// ==============================================================================
// CLIENT HEADER
// ==============================================================================

const ClientHeader = ({ client, loading, error }) => (
  <header className="bg-white border-b border-gray-200 shadow-sm">
    {loading ? (
      <div className="flex justify-center p-6"><LoadingSpinner /></div>
    ) : error ? (
      <div className="text-red-600 p-6">Error loading client data</div>
    ) : client ? (
      <div className="p-6">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-2xl font-bold text-gray-900">{client.name}</h2>
            <p className="text-sm text-gray-500 font-mono mt-1">{client.id}</p>
          </div>
          <div className="flex items-center space-x-6">
            <div className="text-right">
              <p className="text-xs text-gray-500 uppercase tracking-wider">Instances</p>
              <p className="text-xl font-bold text-gray-900">{client.instances}</p>
            </div>
            <div className="h-12 w-px bg-gray-300"></div>
            <div className="text-right">
              <p className="text-xs text-gray-500 uppercase tracking-wider">Agents Online</p>
              <p className="text-xl font-bold text-gray-900">{client.agentsOnline} / {client.agentsTotal}</p>
            </div>
            <div className="h-12 w-px bg-gray-300"></div>
            <div className="text-right">
              <p className="text-xs text-gray-500 uppercase tracking-wider">Lifetime Savings</p>
              <p className="text-xl font-bold text-green-600">
                {client.totalSavings.toLocaleString('en-US', { style: 'currency', currency: 'USD' })}
              </p>
            </div>
            <div className="h-12 w-px bg-gray-300"></div>
            <div className="text-right">
              <p className="text-xs text-gray-500 uppercase tracking-wider">Last Sync</p>
              <p className="text-sm font-medium text-gray-900">
                {client.lastSync ? new Date(client.lastSync).toLocaleString() : 'Never'}
              </p>
            </div>
          </div>
        </div>
      </div>
    ) : (
       <div className="text-gray-500 p-6">No client data</div>
    )}
  </header>
);

// ==============================================================================
// CLIENT DASHBOARD APP
// ==============================================================================

const ClientDashboardApp = () => {
  const [client, setClient] = useState(null);
  const [activePage, setActivePage] = useState('overview');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const loadClient = async () => {
      setLoading(true);
      setError(null);
      try {
        const data = await api.getClientDetails();
        setClient(data);
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };
    loadClient();
    
    // Refresh client data every 30 seconds
    const interval = setInterval(loadClient, API_CONFIG.REFRESH_INTERVAL);
    return () => clearInterval(interval);
  }, []);
  
  const renderClientPage = () => {
    switch (activePage) {
      case 'overview':
        return <ClientOverviewTab />;
      case 'agents':
        return <ClientAgentsTab />;
      case 'instances':
        return <ClientInstancesTab />;
      case 'savings':
        return <ClientSavingsTab />;
      case 'switchhistory':
        return <ClientSwitchHistoryTab />;
      default:
        return <ClientOverviewTab />;
    }
  };

  return (
     <div className="flex h-screen bg-gray-100">
      <ClientSidebar 
        onSelectPage={setActivePage}
        activePage={activePage}
      />
      <div className="flex-1 flex flex-col ml-64">
        <ClientHeader client={client} loading={loading} error={error} />
        <main className="flex-1 p-6 overflow-y-auto">
          {renderClientPage()}
        </main>
      </div>
    </div>
  );
};

// ==============================================================================
// APP ROOT
// ==============================================================================

export default function App() {
  return (
    <div className="font-sans antialiased">
      <ClientDashboardApp />
    </div>
  );
}