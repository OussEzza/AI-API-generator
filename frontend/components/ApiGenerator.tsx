
import React, { useState } from 'react';
import { useForm } from 'react-hook-form';
import axios from 'axios';
import { Sparkles, Terminal, Copy, Check, ExternalLink } from 'lucide-react';
import { toast } from 'react-hot-toast';
import Button from './ui/Button';
import ArgumentBuilder from './ArgumentBuilder';
import { GenerateApiResponse } from '../types';
import { copyToClipboard } from '../utils';
import { useApiStore } from '../store';

interface ApiGeneratorProps {
  onSuccess?: () => void;
}

const ApiGenerator: React.FC<ApiGeneratorProps> = ({ onSuccess }) => {
  const [isGenerating, setIsGenerating] = useState(false);
  const [result, setResult] = useState<GenerateApiResponse | null>(null);
  const { addApiToList } = useApiStore();

  const {
    register,
    handleSubmit,
    control,
    reset,
    formState: { errors },
  } = useForm({
    defaultValues: {
      name: '',
      prompt: '',
      arguments: [] as { name: string; type: string; description: string; required: boolean }[],
    },
  });

  const onSubmit = async (data: any) => {
    setIsGenerating(true);
    try {
      const response = await axios.post('http://localhost:5000/api/generate', data);
      setResult(response.data);
      toast.success('API Generated Successfully!');
      
      // Fetch full API details including schema to ensure all data is available
      const detailsResponse = await axios.get(`http://localhost:5000/api/details/${response.data.name}`);
      addApiToList(detailsResponse.data);
    } catch (err: any) {
      toast.error(err.response?.data?.error || 'Failed to generate API');
    } finally {
      setIsGenerating(false);
    }
  };

  const resetForm = () => {
    setResult(null);
    reset();
    onSuccess?.();
  };

  if (result) {
    return (
      <div className="bg-white rounded-xl shadow-lg border border-gray-100 overflow-hidden animate-in zoom-in duration-300">
        <div className="bg-emerald-500 px-6 py-8 text-white text-center">
          <div className="mx-auto w-16 h-16 bg-white/20 rounded-full flex items-center justify-center mb-4">
            <Check className="w-10 h-10" />
          </div>
          <h2 className="text-2xl font-bold">API Created Successfully!</h2>
          <p className="text-emerald-50 opacity-90">Your new endpoint is ready for integration.</p>
        </div>

        <div className="p-6 space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">Endpoint URL</label>
              <div className="flex group">
                <code className="flex-1 p-2 bg-gray-50 border border-gray-200 rounded-l-md text-xs font-mono text-blue-600 truncate">
                  {result.endpoint_url}
                </code>
                <button
                  onClick={() => copyToClipboard(result.endpoint_url, 'Endpoint URL')}
                  className="px-4 bg-gray-100 border border-l-0 border-gray-200 rounded-r-md hover:bg-gray-200 transition-colors"
                >
                  <Copy className="w-4 h-4 text-gray-600" />
                </button>
              </div>
            </div>

            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">API Token</label>
              <div className="flex group">
                <code className="flex-1 p-2 bg-gray-50 border border-gray-200 rounded-l-md text-xs font-mono text-emerald-600 truncate">
                  {result.api_token}
                </code>
                <button
                  onClick={() => copyToClipboard(result.api_token, 'API Token')}
                  className="px-4 bg-gray-100 border border-l-0 border-gray-200 rounded-r-md hover:bg-gray-200 transition-colors"
                >
                  <Copy className="w-4 h-4 text-gray-600" />
                </button>
              </div>
            </div>
          </div>

          <div className="space-y-2">
            <label className="block text-sm font-semibold text-gray-700">cURL Example</label>
            <div className="relative">
              <pre className="p-4 bg-gray-900 rounded-lg text-gray-300 text-xs font-mono overflow-x-auto">
                {result.documentation.curl_example}
              </pre>
              <button
                onClick={() => copyToClipboard(result.documentation.curl_example, 'cURL command')}
                className="absolute top-2 right-2 p-2 bg-white/10 hover:bg-white/20 text-white rounded transition-colors"
              >
                <Copy className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className="flex justify-center pt-4 border-t border-gray-100">
            <Button variant="primary" onClick={resetForm} className="px-8">
              Generate Another API
            </Button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-2xl shadow-lg border border-gray-200 overflow-hidden">
      <div className="px-8 py-6 bg-gradient-to-r from-blue-50 to-blue-100/50 border-b border-gray-200 flex items-center space-x-3">
        <div className="w-10 h-10 bg-blue-600 rounded-lg flex items-center justify-center text-white">
          <Sparkles className="w-5 h-5" />
        </div>
        <div>
          <h2 className="font-bold text-lg text-gray-900">Generate New API</h2>
          <p className="text-xs text-gray-600 mt-0.5">Create a powerful AI-powered endpoint with natural language</p>
        </div>
      </div>

      <form onSubmit={handleSubmit(onSubmit)} className="p-8 space-y-8">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          <div className="space-y-3">
            <label className="block text-sm font-bold text-gray-900">API Name</label>
            <p className="text-xs text-gray-500 mb-2">Used as the URL slug /api/execute/{"{name}"}</p>
            <div className="relative">
              <span className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400">
                <Terminal className="w-4 h-4" />
              </span>
              <input
                {...register('name', { 
                  required: 'API Name is required',
                  pattern: { value: /^[a-z0-9_]+$/, message: 'Only lowercase letters, numbers, and underscores' }
                })}
                placeholder="e.g. data_summarizer"
                className={`w-full pl-11 pr-4 py-3 text-sm border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition-all ${errors.name ? 'border-red-500 bg-red-50' : 'border-gray-300 bg-gray-50 hover:bg-white'}`}
              />
            </div>
            {errors.name && <p className="text-xs text-red-600 mt-2">{errors.name.message as string}</p>}
          </div>

          <div className="space-y-3">
            <label className="block text-sm font-bold text-gray-900">Core Prompt / Task</label>
            <p className="text-xs text-gray-500 mb-2">Describe what this API should do in natural language</p>
            <textarea
              {...register('prompt', { required: 'Prompt is required' })}
              rows={4}
              placeholder="e.g., Summarize text content into 3 bullet points, analyze sentiment, extract keywords..."
              className={`w-full px-4 py-3 text-sm border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition-all resize-none ${errors.prompt ? 'border-red-500 bg-red-50' : 'border-gray-300 bg-gray-50 hover:bg-white'}`}
            />
            {errors.prompt && <p className="text-xs text-red-600 mt-2">{errors.prompt.message as string}</p>}
          </div>
        </div>

        <div className="border-t border-gray-200 pt-8">
          <ArgumentBuilder control={control} register={register} errors={errors} />
        </div>

        <div className="flex justify-end gap-4 pt-6 border-t border-gray-200">
          <Button
            type="submit"
            size="lg"
            isLoading={isGenerating}
            className="px-8 py-3"
          >
            <Sparkles className="w-4 h-4 mr-2" />
            Generate AI API
          </Button>
        </div>
      </form>
    </div>
  );
};

export default ApiGenerator;
