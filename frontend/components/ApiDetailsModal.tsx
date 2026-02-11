import React, { useState, useEffect } from 'react';
import { 
  X, Copy, Eye, EyeOff, RefreshCw, 
  Code2, BarChart3, Info, Terminal, BookOpen, Clock, Trash2, AlertTriangle,
  Activity
} from 'lucide-react';
import axios from 'axios';
import { ApiEndpoint } from '../types';
import Button from './ui/Button';
import { copyToClipboard, maskToken, formatDate } from '../utils';
import { useApiStore } from '../store';
import { toast } from 'react-hot-toast';

interface ApiDetailsModalProps {
  apiName: string;
  onClose: () => void;
}

const ApiDetailsModal: React.FC<ApiDetailsModalProps> = ({ apiName, onClose }) => {
  const [activeTab, setActiveTab] = useState<'overview' | 'code' | 'analytics'>('overview');
  const [details, setDetails] = useState<ApiEndpoint | null>(null);
  const [loading, setLoading] = useState(true);
  const [showToken, setShowToken] = useState(false);
  const [codeLang, setCodeLang] = useState<'curl' | 'js' | 'py'>('curl');
  const { regenerateToken, deleteApi } = useApiStore();

  useEffect(() => {
    const fetchDetails = async () => {
      setLoading(true);
      try {
        const response = await axios.get(`http://localhost:5000/api/details/${apiName}`);
        setDetails(response.data);
      } catch (err) {
        toast.error('Failed to load API details');
        onClose();
      } finally {
        setLoading(false);
      }
    };
    fetchDetails();
  }, [apiName, onClose]);

  const handleRegenerate = async () => {
    if (!details) return;
    if (!window.confirm('Are you sure you want to regenerate the token? Current token will be immediately invalidated.')) return;
    
    try {
      const newToken = await regenerateToken(details.name);
      if (newToken) {
        setDetails({ ...details, api_token: newToken });
        toast.success('Token regenerated successfully');
      } else {
        const response = await axios.get(`http://localhost:5000/api/details/${details.name}`);
        setDetails(response.data);
        toast.success('Token regenerated successfully');
      }
    } catch (err: any) {
      toast.error(err.message);
    }
  };

  const handleDelete = async () => {
    if (!details) return;
    if (!window.confirm('This action cannot be undone. Are you sure you want to delete this API?')) return;
    
    try {
      await deleteApi(details.name);
      toast.success('API Deleted');
      onClose();
    } catch (err: any) {
      toast.error(err.message);
    }
  };

  if (loading || !details) {
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-gray-900/40 backdrop-blur-sm">
        <div className="bg-white rounded-2xl p-12 text-center">
          <div className="w-12 h-12 border-4 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-gray-500">Loading API Blueprint...</p>
        </div>
      </div>
    );
  }

  const curlCode = `curl -X POST ${details.endpoint_url} \\
  -H "Content-Type: application/json" \\
  -H "X-API-Token: ${details.api_token}" \\
  -d '{"args": ${JSON.stringify(Object.fromEntries((details.schema?.parameters || []).map(p => [p.name, `<${p.type}>`])))}}'`;

  const jsCode = `const response = await fetch('${details.endpoint_url}', {
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
    'X-API-Token': '${details.api_token}'
  },
  body: JSON.stringify({
    args: ${JSON.stringify(Object.fromEntries((details.schema?.parameters || []).map(p => [p.name, p.type === 'number' ? 0 : ''])), null, 2)}
  })
});
const data = await response.json();
console.log(data);`;

  const pyCode = `import requests

response = requests.post(
    '${details.endpoint_url}',
    headers={
        'Content-Type': 'application/json',
        'X-API-Token': '${details.api_token}'
    },
    json={
        'args': ${JSON.stringify(Object.fromEntries((details.schema?.parameters || []).map(p => [p.name, p.type === 'number' ? 0 : ''])), null, 2).replace(/: null/g, ': None')}
    }
)
print(response.json())`;

  const getActiveCode = () => {
    if (codeLang === 'curl') return curlCode;
    if (codeLang === 'js') return jsCode;
    return pyCode;
  };

  const tabs = [
    { id: 'overview', icon: BookOpen, label: 'Overview' },
    { id: 'code', icon: Terminal, label: 'Code Examples' },
    { id: 'analytics', icon: BarChart3, label: 'Analytics' }
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-gray-900/60 backdrop-blur-sm">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-6xl h-[90vh] flex overflow-hidden animate-in fade-in slide-in-from-bottom-4 duration-300">
        
        {/* Left Sidebar */}
        <div className="w-64 bg-gradient-to-b from-gray-50 to-white border-r border-gray-200 flex flex-col">
          <div className="p-6 border-b border-gray-200">
            <div className="flex items-center space-x-3 mb-4">
              <div className="w-10 h-10 bg-blue-600 rounded-lg flex items-center justify-center text-white shadow-lg">
                <Code2 className="w-5 h-5" />
              </div>
              <div className="flex-1 min-w-0">
                <h2 className="text-lg font-bold text-gray-900 truncate">{details.name}</h2>
                <p className="text-xs text-gray-500 flex items-center">
                  <Clock className="w-3 h-3 mr-1" />
                  {formatDate(details.created_at)}
                </p>
              </div>
            </div>
          </div>

          <nav className="flex-1 p-4 space-y-1">
            {tabs.map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id as any)}
                className={`w-full flex items-center space-x-3 px-4 py-3 rounded-lg text-sm font-medium transition-all ${
                  activeTab === tab.id
                    ? 'bg-blue-600 text-white shadow-lg shadow-blue-600/30'
                    : 'text-gray-600 hover:bg-gray-100 hover:text-gray-900'
                }`}
              >
                <tab.icon className="w-5 h-5" />
                <span>{tab.label}</span>
              </button>
            ))}
          </nav>

          <div className="p-4 border-t border-gray-200">
            <button 
              onClick={handleDelete}
              className="w-full flex items-center justify-center space-x-2 px-4 py-2.5 bg-red-50 text-red-600 rounded-lg text-sm font-medium hover:bg-red-100 transition-colors"
            >
              <Trash2 className="w-4 h-4" />
              <span>Delete API</span>
            </button>
          </div>
        </div>

        {/* Main Content */}
        <div className="flex-1 flex flex-col">
          {/* Header */}
          <div className="px-8 py-6 bg-white border-b border-gray-100 flex items-center justify-between">
            <div>
              <h3 className="text-2xl font-bold text-gray-900">
                {activeTab === 'overview' && 'API Overview'}
                {activeTab === 'code' && 'Code Examples'}
                {activeTab === 'analytics' && 'Analytics & Logs'}
              </h3>
              <p className="text-sm text-gray-500 mt-1">
                {activeTab === 'overview' && 'Authentication details and parameter schema'}
                {activeTab === 'code' && 'Integration examples in multiple languages'}
                {activeTab === 'analytics' && 'Usage statistics and recent activity'}
              </p>
            </div>
            <button onClick={onClose} className="p-2 text-gray-400 hover:text-gray-600 transition-colors rounded-lg hover:bg-gray-100">
              <X className="w-6 h-6" />
            </button>
          </div>

          {/* Content Area */}
          <div className="flex-1 overflow-y-auto p-8 custom-scrollbar">
            {activeTab === 'overview' && (
              <div className="space-y-8">
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  {/* Authentication Section */}
                  <div className="space-y-4">
                    <h4 className="text-xs font-bold text-gray-400 uppercase tracking-widest">Authentication</h4>
                    <div className="bg-gradient-to-br from-blue-50 to-indigo-50 border border-blue-100 rounded-xl p-6 space-y-4">
                      <div>
                        <label className="block text-xs font-bold text-gray-600 mb-2 uppercase">Endpoint URL</label>
                        <div className="flex items-center bg-white border border-gray-200 rounded-lg overflow-hidden">
                          <code className="flex-1 px-3 py-2.5 text-xs font-mono text-blue-600 truncate">{details.endpoint_url}</code>
                          <button onClick={() => copyToClipboard(details.endpoint_url, 'URL')} className="p-2.5 border-l border-gray-200 hover:bg-gray-50 text-gray-400 hover:text-blue-600 transition-colors">
                            <Copy className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                      <div>
                        <label className="block text-xs font-bold text-gray-600 mb-2 uppercase">API Token</label>
                        <div className="flex items-center bg-white border border-gray-200 rounded-lg overflow-hidden">
                          <code className="flex-1 px-3 py-2.5 text-xs font-mono text-emerald-600 truncate">
                            {showToken ? details.api_token : maskToken(details.api_token)}
                          </code>
                          <div className="flex divide-x divide-gray-200">
                            <button 
                              onClick={() => setShowToken(!showToken)} 
                              className="p-2.5 hover:bg-gray-50 text-gray-400 transition-colors"
                            >
                              {showToken ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                            </button>
                            <button onClick={() => copyToClipboard(details.api_token, 'Token')} className="p-2.5 hover:bg-gray-50 text-gray-400 hover:text-blue-600 transition-colors">
                              <Copy className="w-4 h-4" />
                            </button>
                          </div>
                        </div>
                      </div>
                      <div className="pt-2">
                        <button onClick={handleRegenerate} className="w-full flex items-center justify-center space-x-2 px-4 py-2 bg-white border border-gray-200 text-gray-700 rounded-lg text-sm font-medium hover:bg-gray-50 transition-colors">
                          <RefreshCw className="w-3.5 h-3.5" />
                          <span>Regenerate Token</span>
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* Danger Zone */}
                  <div className="space-y-4">
                    <h4 className="text-xs font-bold text-gray-400 uppercase tracking-widest">Danger Zone</h4>
                    <div className="bg-gradient-to-br from-red-50 to-orange-50 border border-red-100 rounded-xl p-6 space-y-4">
                      <div className="flex items-start space-x-3 text-red-700">
                        <AlertTriangle className="w-5 h-5 flex-shrink-0 mt-0.5" />
                        <div>
                          <p className="text-sm font-bold">Delete Endpoint</p>
                          <p className="text-xs opacity-90 mt-1">Permanently remove this API and all associated data. This action cannot be undone.</p>
                        </div>
                      </div>
                      <button onClick={handleDelete} className="w-full flex items-center justify-center space-x-2 px-4 py-2.5 bg-red-600 text-white rounded-lg text-sm font-medium hover:bg-red-700 transition-colors shadow-lg shadow-red-600/20">
                        <Trash2 className="w-4 h-4" />
                        <span>Delete "{details.name}"</span>
                      </button>
                    </div>
                  </div>
                </div>

                {/* Parameters Schema */}
                <div className="space-y-4">
                  <h4 className="text-xs font-bold text-gray-400 uppercase tracking-widest">Parameters Schema</h4>
                  <div className="bg-white border border-gray-200 rounded-xl overflow-hidden shadow-sm">
                    <table className="w-full text-left text-sm">
                      <thead className="bg-gradient-to-r from-gray-50 to-gray-100 text-gray-600 font-semibold">
                        <tr>
                          <th className="px-6 py-3">Parameter</th>
                          <th className="px-6 py-3">Type</th>
                          <th className="px-6 py-3">Required</th>
                          <th className="px-6 py-3">Description</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-gray-100">
                        {(details.schema?.parameters || []).map((param) => (
                          <tr key={param.name} className="hover:bg-blue-50/50 transition-colors">
                            <td className="px-6 py-4 font-mono font-medium text-blue-600">{param.name}</td>
                            <td className="px-6 py-4">
                              <span className="inline-flex items-center px-2.5 py-1 rounded-md text-xs font-bold bg-gray-100 text-gray-700">
                                {param.type}
                              </span>
                            </td>
                            <td className="px-6 py-4">
                              {param.required ? 
                                <span className="inline-flex items-center px-2 py-1 rounded-md text-xs font-bold bg-red-100 text-red-700">Required</span> : 
                                <span className="text-gray-400 text-xs">Optional</span>
                              }
                            </td>
                            <td className="px-6 py-4 text-gray-600">{param.description}</td>
                          </tr>
                        ))}
                        {(!details.schema?.parameters || details.schema.parameters.length === 0) && (
                          <tr>
                            <td colSpan={4} className="px-6 py-12 text-center text-gray-500 italic">No parameters defined for this API</td>
                          </tr>
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            )}

            {activeTab === 'code' && (
              <div className="space-y-6">
                <div className="flex items-center justify-between">
                  <div className="flex bg-gray-100 p-1 rounded-lg">
                    {[
                      { id: 'curl', label: 'cURL' },
                      { id: 'js', label: 'JavaScript' },
                      { id: 'py', label: 'Python' }
                    ].map(l => (
                      <button
                        key={l.id}
                        onClick={() => setCodeLang(l.id as any)}
                        className={`px-4 py-2 rounded-md text-sm font-bold transition-all ${
                          codeLang === l.id ? 'bg-white text-blue-600 shadow-sm' : 'text-gray-500 hover:text-gray-700'
                        }`}
                      >
                        {l.label}
                      </button>
                    ))}
                  </div>
                  <button onClick={() => copyToClipboard(getActiveCode(), 'Code snippet')} className="flex items-center space-x-2 px-4 py-2 bg-gray-900 text-white rounded-lg text-sm font-medium hover:bg-gray-800 transition-colors">
                    <Copy className="w-4 h-4" />
                    <span>Copy Code</span>
                  </button>
                </div>
                <div className="bg-gray-900 rounded-xl p-6 overflow-hidden shadow-2xl">
                  <pre className="text-emerald-400 font-mono text-sm leading-relaxed overflow-x-auto custom-scrollbar">
                    {getActiveCode()}
                  </pre>
                </div>
              </div>
            )}

            {activeTab === 'analytics' && (
              <div className="space-y-8">
                {/* Stats Grid */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                  <div className="bg-white border border-gray-100 p-6 rounded-2xl shadow-sm hover:shadow-md transition-shadow">
                    <div className="flex items-center justify-between mb-3">
                      <span className="text-xs font-bold text-gray-400 uppercase tracking-widest">Total Calls</span>
                      <div className="w-10 h-10 bg-gradient-to-br from-blue-500 to-indigo-600 rounded-lg flex items-center justify-center text-white shadow-lg">
                        <BarChart3 className="w-5 h-5" />
                      </div>
                    </div>
                    <span className="text-3xl font-bold text-gray-900">{details.usage_count || 0}</span>
                  </div>
                  
                  <div className="bg-white border border-gray-100 p-6 rounded-2xl shadow-sm hover:shadow-md transition-shadow">
                    <div className="flex items-center justify-between mb-3">
                      <span className="text-xs font-bold text-gray-400 uppercase tracking-widest">Last Used</span>
                      <div className="w-10 h-10 bg-gradient-to-br from-emerald-500 to-teal-600 rounded-lg flex items-center justify-center text-white shadow-lg">
                        <Clock className="w-5 h-5" />
                      </div>
                    </div>
                    <span className="text-lg font-bold text-gray-900">
                      {details.last_used ? formatDate(details.last_used) : 'Never'}
                    </span>
                  </div>
                  
                  <div className="bg-white border border-gray-100 p-6 rounded-2xl shadow-sm hover:shadow-md transition-shadow">
                    <div className="flex items-center justify-between mb-3">
                      <span className="text-xs font-bold text-gray-400 uppercase tracking-widest">Total Logs</span>
                      <div className="w-10 h-10 bg-gradient-to-br from-amber-500 to-orange-600 rounded-lg flex items-center justify-center text-white shadow-lg">
                        <Activity className="w-5 h-5" />
                      </div>
                    </div>
                    <span className="text-3xl font-bold text-gray-900">{details.recent_logs?.length || 0}</span>
                  </div>
                </div>

                {/* Activity Logs */}
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <h4 className="text-xs font-bold text-gray-400 uppercase tracking-widest">Recent Activity Logs</h4>
                    <span className="text-xs text-gray-500">Last 10 executions</span>
                  </div>
                  
                  {(!details.recent_logs || details.recent_logs.length === 0) ? (
                    <div className="bg-white border border-gray-100 rounded-xl p-12 text-center shadow-sm">
                      <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
                        <Activity className="w-8 h-8 text-gray-400" />
                      </div>
                      <p className="text-gray-500 font-medium">No execution logs found</p>
                      <p className="text-xs text-gray-400 mt-1">Logs will appear here after API calls</p>
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {details.recent_logs.map((log, i) => (
                        <div 
                          key={i} 
                          className="bg-white border border-gray-200 rounded-xl p-5 hover:shadow-md hover:border-blue-200 transition-all group"
                        >
                          <div className="flex items-start justify-between gap-4">
                            <div className="flex-1 min-w-0 space-y-3">
                              <div className="flex items-center gap-3 flex-wrap">
                                <div className="flex items-center gap-2">
                                  <Clock className="w-4 h-4 text-gray-400" />
                                  <span className="text-sm font-mono text-gray-600">{formatDate(log.created_at)}</span>
                                </div>
                                <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-bold bg-emerald-100 text-emerald-700">
                                  {log.execution_time.toFixed(3)}s
                                </span>
                                {log.error ? (
                                  <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-bold bg-red-100 text-red-700">
                                    Error
                                  </span>
                                ) : (
                                  <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-bold bg-green-100 text-green-700">
                                    Success
                                  </span>
                                )}
                              </div>
                              
                              <div className="space-y-2">
                                <div>
                                  <label className="text-xs font-bold text-gray-500 uppercase tracking-wider mb-1 block">Request Payload</label>
                                  <div className="bg-gray-50 border border-gray-200 rounded-lg p-3 overflow-x-auto">
                                    <code className="text-xs text-gray-700 font-mono whitespace-pre-wrap break-all">
                                      {log.args_json}
                                    </code>
                                  </div>
                                </div>
                                
                                {log.result_json && (
                                  <div>
                                    <label className="text-xs font-bold text-gray-500 uppercase tracking-wider mb-1 block">Response</label>
                                    <div className="bg-emerald-50 border border-emerald-200 rounded-lg p-3 overflow-x-auto">
                                      <code className="text-xs text-emerald-800 font-mono whitespace-pre-wrap break-all">
                                        {log.result_json}
                                      </code>
                                    </div>
                                  </div>
                                )}
                                
                                {log.error && (
                                  <div>
                                    <label className="text-xs font-bold text-red-500 uppercase tracking-wider mb-1 block">Error</label>
                                    <div className="bg-red-50 border border-red-200 rounded-lg p-3 overflow-x-auto">
                                      <code className="text-xs text-red-800 font-mono whitespace-pre-wrap break-all">
                                        {log.error}
                                      </code>
                                    </div>
                                  </div>
                                )}
                              </div>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default ApiDetailsModal;