import React, { useState } from 'react';
import { MapPin, Navigation, Loader2, ExternalLink, Info } from 'lucide-react';
import ReactMarkdown from 'react-markdown';
import { findHealthCenters } from '../services/gemini';

export const HealthMap: React.FC = () => {
  const [loading, setLoading] = useState(false);
  const [results, setResults] = useState<{ text: string; links: { title: string; uri: string }[] } | null>(null);

  const handleLocate = () => {
    setLoading(true);
    setResults(null);
    
    if (!navigator.geolocation) {
      alert("Geolocation is not supported by your browser");
      setLoading(false);
      return;
    }

    navigator.geolocation.getCurrentPosition(
      async (position) => {
        try {
          const data = await findHealthCenters(position.coords.latitude, position.coords.longitude);
          setResults(data);
        } catch (error) {
          console.error(error);
          alert("Error finding health centers");
        } finally {
          setLoading(false);
        }
      },
      (error) => {
        console.error(error);
        alert("Unable to retrieve your location");
        setLoading(false);
      }
    );
  };

  return (
    <div className="space-y-6 max-w-3xl mx-auto p-4">
      <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-8 text-center">
        <div className="w-20 h-20 bg-red-50 rounded-full flex items-center justify-center mx-auto mb-6">
          <MapPin className="w-10 h-10 text-red-600" />
        </div>
        <h2 className="text-2xl font-bold mb-3">Health Facility Locator</h2>
        <p className="text-slate-500 text-sm mb-8 max-w-md mx-auto">
          Find the closest clinics and hospitals with detailed information on operating hours, contact details, and available services.
        </p>
        <button
          onClick={handleLocate}
          disabled={loading}
          className="w-full md:w-auto px-12 py-4 rounded-xl bg-red-600 text-white font-bold hover:bg-red-700 disabled:opacity-50 disabled:cursor-not-allowed transition-all shadow-lg shadow-red-200 flex items-center justify-center gap-3 mx-auto"
        >
          {loading ? <Loader2 className="w-5 h-5 animate-spin" /> : (
            <>
              <Navigation className="w-5 h-5" />
              Find Nearby Centers
            </>
          )}
        </button>
      </div>

      {results && (
        <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4">
          <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-8">
            <div className="flex items-center gap-3 mb-6 text-red-600">
              <Info className="w-6 h-6" />
              <h3 className="text-xl font-bold">Facility Details & Services</h3>
            </div>
            
            <div className="markdown-body prose prose-slate max-w-none">
              <ReactMarkdown>{results.text}</ReactMarkdown>
            </div>
          </div>

          {results.links.length > 0 && (
            <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-8">
              <h3 className="text-lg font-bold mb-6 flex items-center gap-2">
                <MapPin className="w-5 h-5 text-slate-400" />
                Quick Navigation Links
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {results.links.map((link, i) => (
                  <a
                    key={i}
                    href={link.uri}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center justify-between p-5 rounded-2xl border border-slate-100 hover:border-red-200 hover:bg-red-50/30 transition-all group"
                  >
                    <div className="flex items-center gap-4">
                      <div className="w-10 h-10 bg-slate-50 rounded-xl flex items-center justify-center text-slate-400 group-hover:bg-red-100 group-hover:text-red-600 transition-colors">
                        <MapPin className="w-5 h-5" />
                      </div>
                      <span className="font-bold text-slate-800 group-hover:text-red-700 transition-colors">{link.title}</span>
                    </div>
                    <ExternalLink className="w-4 h-4 text-slate-300 group-hover:text-red-400 transition-colors" />
                  </a>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
