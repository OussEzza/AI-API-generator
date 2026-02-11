
import React, { useState } from 'react';
import { 
  Activity, 
  ExternalLink, 
  Settings, 
  Trash2, 
  Play, 
  Clock, 
  Shield, 
  Box,
  ChevronRight,
  MoreVertical
} from 'lucide-react';
import { ApiEndpoint } from '../types';
import { formatDate } from '../utils';
import Button from './ui/Button';

interface ApiCardProps {
  api: ApiEndpoint;
  onView: (api: ApiEndpoint) => void;
  onTest: (api: ApiEndpoint) => void;
  onDelete: (api: ApiEndpoint) => void;
}

const ApiCard: React.FC<ApiCardProps> = ({ api, onView, onTest, onDelete }) => {
  return (
    <div className="bg-white border border-gray-200 rounded-xl p-5 hover:shadow-lg transition-all group">
      <div className="flex items-start justify-between mb-4">
        <div className="flex items-center space-x-3">
          <div className="w-12 h-12 bg-blue-50 rounded-lg flex items-center justify-center text-blue-600 group-hover:bg-blue-600 group-hover:text-white transition-colors">
            <Box className="w-6 h-6" />
          </div>
          <div>
            <h3 className="font-bold text-gray-900 flex items-center">
              {api.name}
              <span className="ml-2 inline-flex items-center px-2 py-0.5 rounded text-[10px] font-medium bg-emerald-100 text-emerald-800">
                Active
              </span>
            </h3>
            <p className="text-sm text-gray-500 line-clamp-1">{api.description}</p>
          </div>
        </div>
        <div className="flex items-center space-x-1">
          <button className="p-1.5 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-md">
            <MoreVertical className="w-4 h-4" />
          </button>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4 mb-6">
        <div className="flex items-center space-x-2 text-gray-600">
          <Activity className="w-4 h-4 text-blue-500" />
          <div className="flex flex-col">
            <span className="text-xs text-gray-400 font-medium uppercase">Requests</span>
            <span className="text-sm font-bold">{api.usage_count}</span>
          </div>
        </div>
        <div className="flex items-center space-x-2 text-gray-600">
          <Clock className="w-4 h-4 text-amber-500" />
          <div className="flex flex-col">
            <span className="text-xs text-gray-400 font-medium uppercase">Last Used</span>
            <span className="text-sm font-bold truncate">{formatDate(api.last_used)}</span>
          </div>
        </div>
      </div>

      <div className="pt-4 border-t border-gray-50 flex items-center justify-between">
        <div className="flex space-x-2">
          <Button variant="primary" size="sm" onClick={() => onTest(api)}>
            <Play className="w-3 h-3 mr-1.5" />
            Test
          </Button>
          <Button variant="secondary" size="sm" onClick={() => onView(api)}>
            <ExternalLink className="w-3 h-3 mr-1.5" />
            Details
          </Button>
        </div>
      </div>
    </div>
  );
};

export default ApiCard;
