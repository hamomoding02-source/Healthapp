import React, { useState, useEffect } from 'react';
import { ShieldAlert, RefreshCw, ExternalLink, Loader2 } from 'lucide-react';
import ReactMarkdown from 'react-markdown';
import { getOutbreakAlerts } from '../services/gemini';
import { cn } from '../lib/utils';

export const OutbreakAlerts: React.FC = () => {
  const [loading, setLoading] = useState(false);
  const [results, setResults] = useState<{ text: string; sources: { title: string; uri: string }[] } | null>(null);

  const fetchAlerts = async () => {
    setLoading(true);
    try {
      const data = await getOutbreakAlerts();
      setResults(data);
    } catch (error) {
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAlerts();
  }, []);

  return (
    <div className="space-y-6 max-w-2xl mx-auto p-4">
      <div className="flex items-center justify-between mb-2">
        <h2 className="text-xl font-bold flex items-center gap-2">
          <ShieldAlert className="w-5 h-5 text-orange-600" />
          Real-time Outbreak Alerts
        </h2>
        <button 
          onClick={fetchAlerts}
          disabled={loading}
          className="p-2 text-slate-400 hover:text-orange-600 transition-colors"
        >
          <RefreshCw className={cn("w-5 h-5", loading && "animate-spin")} />
        </button>
      </div>

      {loading && !results && (
        <div className="flex flex-col items-center justify-center py-20 text-slate-400">
          <Loader2 className="w-10 h-10 animate-spin mb-4" />
          <p>Scanning global health news...</p>
        </div>
      )}

      {results && (
        <div className="space-y-6">
          <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6">
            <div className="markdown-body">
              <ReactMarkdown>{results.text}</ReactMarkdown>
            </div>
          </div>

          <div className="space-y-3">
            <h3 className="text-sm font-semibold text-slate-500 uppercase tracking-wider">Verified Sources</h3>
            {results.sources.map((source, i) => (
              <a
                key={i}
                href={source.uri}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center justify-between p-4 rounded-xl bg-white border border-slate-200 hover:border-orange-200 hover:bg-orange-50 transition-all group"
              >
                <span className="text-sm font-medium text-slate-700 group-hover:text-orange-700">{source.title}</span>
                <ExternalLink className="w-4 h-4 text-slate-400 group-hover:text-orange-400" />
              </a>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
