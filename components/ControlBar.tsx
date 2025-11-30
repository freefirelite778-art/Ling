import React from 'react';
import { AspectRatio, Resolution, GenerationConfig } from '../types';
import { Settings, LayoutTemplate, Zap, MonitorPlay } from 'lucide-react';

interface ControlBarProps {
  config: GenerationConfig;
  setConfig: React.Dispatch<React.SetStateAction<GenerationConfig>>;
  disabled: boolean;
}

const ControlBar: React.FC<ControlBarProps> = ({ config, setConfig, disabled }) => {
  
  const aspectRatios: AspectRatio[] = ['1:1', '3:4', '4:3', '9:16', '16:9'];
  const resolutions: Resolution[] = ['1K', '2K', '4K'];

  return (
    <div className="w-full lg:w-80 flex-shrink-0 bg-dark-800 border-r border-white/5 p-6 flex flex-col gap-8 h-auto lg:h-full overflow-y-auto">
      <div className="flex items-center gap-3 text-white mb-2">
        <div className="p-2 bg-indigo-600 rounded-lg">
          <Settings className="w-5 h-5 text-white" />
        </div>
        <h2 className="text-xl font-display font-bold tracking-tight">Configuration</h2>
      </div>

      {/* Aspect Ratio */}
      <div className="space-y-3">
        <label className="text-sm font-medium text-gray-400 flex items-center gap-2">
          <LayoutTemplate className="w-4 h-4" />
          Aspect Ratio
        </label>
        <div className="grid grid-cols-3 gap-2">
          {aspectRatios.map((ratio) => (
            <button
              key={ratio}
              disabled={disabled}
              onClick={() => setConfig((prev) => ({ ...prev, aspectRatio: ratio }))}
              className={`
                px-3 py-2 text-sm rounded-md transition-all border
                ${config.aspectRatio === ratio
                  ? 'bg-indigo-600 border-indigo-500 text-white shadow-lg shadow-indigo-900/20'
                  : 'bg-dark-700 border-dark-600 text-gray-400 hover:bg-dark-600 hover:text-gray-200'}
                ${disabled ? 'opacity-50 cursor-not-allowed' : ''}
              `}
            >
              {ratio}
            </button>
          ))}
        </div>
      </div>

      {/* Resolution */}
      <div className="space-y-3">
        <label className="text-sm font-medium text-gray-400 flex items-center gap-2">
          <MonitorPlay className="w-4 h-4" />
          Resolution
        </label>
        <div className="flex p-1 bg-dark-900 rounded-lg border border-dark-700">
          {resolutions.map((res) => (
            <button
              key={res}
              disabled={disabled}
              onClick={() => setConfig((prev) => ({ ...prev, resolution: res }))}
              className={`
                flex-1 py-2 text-sm font-medium rounded-md transition-all
                ${config.resolution === res
                  ? 'bg-indigo-600 text-white shadow-md'
                  : 'text-gray-500 hover:text-gray-300'}
                ${disabled ? 'opacity-50 cursor-not-allowed' : ''}
              `}
            >
              {res}
            </button>
          ))}
        </div>
        <p className="text-xs text-gray-500 px-1">
          {config.resolution === '1K' 
            ? 'Standard Quality (Flash Model). Fast.' 
            : 'High Quality (Pro Model). Requires Paid Key.'}
        </p>
      </div>

      {/* Info Box */}
      <div className="mt-auto p-4 rounded-xl bg-gradient-to-br from-indigo-900/20 to-purple-900/20 border border-indigo-500/20">
        <div className="flex items-start gap-3">
          <Zap className="w-5 h-5 text-yellow-400 mt-0.5" />
          <div className="text-xs text-indigo-100 leading-relaxed">
            <span className="font-bold block mb-1">Pro Tip:</span>
            1K resolution offers the fastest generation speeds. 2K and 4K provide higher detail but may take longer.
          </div>
        </div>
      </div>
    </div>
  );
};

export default ControlBar;