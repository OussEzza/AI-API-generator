import React, { useState } from 'react';
import { X, Play, Terminal, Copy, Clock, Database, AlertCircle } from 'lucide-react';
import axios from 'axios';
import { ApiEndpoint, RunApiResponse } from '../types';
import Button from './ui/Button';
import { copyToClipboard } from '../utils';

interface TestApiModalProps {
  api: ApiEndpoint;
  onClose: () => void;
}

const TestApiModal: React.FC<TestApiModalProps> = ({ api, onClose }) => {
  const [inputs, setInputs] = useState<Record<string, any>>({});
  const [isRunning, setIsRunning] = useState(false);
  const [result, setResult] = useState<RunApiResponse | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleInputChange = (name: string, value: any, type: string) => {
    let finalValue = value;
    
    if (type === 'number') {
      finalValue = value === '' ? '' : Number(value);
    } else if (type === 'boolean') {
      finalValue = value === 'true';
    } else if (type === 'array' || type === 'object') {
      // Keep as string for now, will parse on submit
      finalValue = value;
    }
    
    setInputs(prev => ({ ...prev, [name]: finalValue }));
  };

  const handleRun = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsRunning(true);
    setError(null);
    setResult(null);

    try {
      // Parse array and object types from JSON strings
      const processedInputs: Record<string, any> = {};
      
      for (const [key, value] of Object.entries(inputs)) {
        const param = parameters.find(p => p.name === key);
        
        if (param && (param.type === 'array' || param.type === 'object')) {
          try {
            processedInputs[key] = JSON.parse(value as string);
          } catch (parseError) {
            setError(`Invalid JSON for "${key}". Please use valid JSON format (e.g., [1, 2, 3] or {"key": "value"})`);
            setIsRunning(false);
            return;
          }
        } else {
          processedInputs[key] = value;
        }
      }

      const response = await axios.post(`http://localhost:5000/api/run/${api.name}`, {
        args: processedInputs
      });
      setResult(response.data);
    } catch (err: any) {
      setError(err.response?.data?.error || 'Execution failed');
    } finally {
      setIsRunning(false);
    }
  };

  const parameters = api.schema?.parameters || [];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-gray-900/60 backdrop-blur-sm">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-3xl max-h-[90vh] flex flex-col overflow-hidden animate-in fade-in zoom-in duration-300">
        <div className="px-6 py-4 bg-white border-b border-gray-100 flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 bg-blue-100 rounded-lg flex items-center justify-center text-blue-600">
              <Play className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-xl font-bold text-gray-900">Test API: {api.name}</h2>
              <p className="text-xs text-gray-500">Internal test runner (token-free environment)</p>
            </div>
          </div>
          <button onClick={onClose} className="p-2 text-gray-400 hover:text-gray-600 transition-colors">
            <X className="w-6 h-6" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            <div className="space-y-6">
              <div className="flex items-center space-x-2 text-gray-700">
                <Database className="w-4 h-4 text-blue-500" />
                <h3 className="font-semibold text-sm">Input Parameters</h3>
              </div>
              
              <form onSubmit={handleRun} className="space-y-4">
                {parameters.length === 0 ? (
                  <p className="text-sm text-gray-500 italic">No parameters defined for this API.</p>
                ) : (
                  parameters.map((param) => (
                    <div key={param.name}>
                      <label className="block text-xs font-bold text-gray-600 mb-1 uppercase tracking-wider">
                        {param.name} {param.required && <span className="text-red-500">*</span>}
                        <span className="ml-2 font-normal text-gray-400 normal-case">({param.type})</span>
                      </label>
                      {param.type === 'boolean' ? (
                        <select
                          className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
                          onChange={(e) => handleInputChange(param.name, e.target.value, 'boolean')}
                          required={param.required}
                        >
                          <option value="true">True</option>
                          <option value="false">False</option>
                        </select>
                      ) : param.type === 'array' || param.type === 'object' ? (
                        <div>
                          <textarea
                            className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none font-mono"
                            placeholder={param.type === 'array' ? '[1, 2, 3]' : '{"key": "value"}'}
                            required={param.required}
                            rows={3}
                            onChange={(e) => handleInputChange(param.name, e.target.value, param.type)}
                          />
                          <p className="text-xs text-gray-500 mt-1">
                            {param.description} • Use valid JSON format
                          </p>
                        </div>
                      ) : (
                        <input
                          type={param.type === 'number' ? 'number' : 'text'}
                          className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
                          placeholder={param.description}
                          required={param.required}
                          onChange={(e) => handleInputChange(param.name, e.target.value, param.type)}
                        />
                      )}
                    </div>
                  ))
                )}

                <Button type="submit" variant="primary" className="w-full" isLoading={isRunning}>
                  <Play className="w-4 h-4 mr-2" />
                  Execute Request
                </Button>
              </form>
            </div>

            <div className="space-y-6">
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-2 text-gray-700">
                  <Terminal className="w-4 h-4 text-emerald-500" />
                  <h3 className="font-semibold text-sm">Execution Result</h3>
                </div>
                {result && (
                  <button 
                    onClick={() => copyToClipboard(JSON.stringify(result, null, 2), 'Result')}
                    className="p-1.5 text-gray-400 hover:text-blue-600 transition-colors"
                    title="Copy Result"
                  >
                    <Copy className="w-4 h-4" />
                  </button>
                )}
              </div>

              <div className="relative min-h-[200px] h-full flex flex-col">
                {!isRunning && !result && !error && (
                  <div className="flex-1 flex flex-col items-center justify-center border-2 border-dashed border-gray-100 rounded-xl p-8 text-center text-gray-400">
                    <Terminal className="w-8 h-8 mb-2 opacity-30" />
                    <p className="text-sm">Click execute to see output</p>
                  </div>
                )}

                {isRunning && (
                  <div className="flex-1 flex flex-col items-center justify-center bg-gray-50 rounded-xl p-8 animate-pulse">
                    <div className="w-12 h-12 border-4 border-blue-500 border-t-transparent rounded-full animate-spin mb-4"></div>
                    <p className="text-sm font-medium text-blue-600">Generating AI response...</p>
                  </div>
                )}

                {error && (
                  <div className="flex-1 bg-red-50 border border-red-100 rounded-xl p-4 text-red-600">
                    <div className="flex items-center mb-2">
                      <AlertCircle className="w-4 h-4 mr-2" />
                      <span className="font-bold text-sm">Error Occurred</span>
                    </div>
                    <p className="text-sm font-mono whitespace-pre-wrap">{error}</p>
                  </div>
                )}

                {result && (
                  <div className="flex-1 bg-gray-900 rounded-xl p-4 flex flex-col overflow-hidden">
                    <div className="flex items-center justify-between mb-2 text-[10px] text-gray-500 uppercase tracking-widest font-bold">
                      <span>Status: Success</span>
                      <div className="flex items-center space-x-3">
                        {result.execution_time && (
                          <span className="flex items-center"><Clock className="w-3 h-3 mr-1" /> {result.execution_time.toFixed(3)}s</span>
                        )}
                      </div>
                    </div>
                    <pre className="flex-1 overflow-auto text-emerald-400 font-mono text-xs leading-relaxed custom-scrollbar">
                      {JSON.stringify(result, null, 2)}
                    </pre>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default TestApiModal;