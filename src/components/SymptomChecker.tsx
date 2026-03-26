import React, { useState, useEffect } from 'react';
import { Stethoscope, Send, Loader2, Info, Save, CheckCircle2 } from 'lucide-react';
import ReactMarkdown from 'react-markdown';
import { User } from 'firebase/auth';
import { collection, addDoc, serverTimestamp } from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase';
import { diagnoseSymptoms } from '../services/gemini';
import { cn } from '../lib/utils';

interface Props {
  user: User | null;
}

export const SymptomChecker: React.FC<Props> = ({ user }) => {
  const [symptoms, setSymptoms] = useState('');
  const [patientName, setPatientName] = useState('');
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [result, setResult] = useState<string | null>(null);
  const [isOnline, setIsOnline] = useState(navigator.onLine);

  useEffect(() => {
    const handleStatus = () => setIsOnline(navigator.onLine);
    window.addEventListener('online', handleStatus);
    window.addEventListener('offline', handleStatus);
    return () => {
      window.removeEventListener('online', handleStatus);
      window.removeEventListener('offline', handleStatus);
    };
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!symptoms.trim()) return;
    
    setLoading(true);
    setResult(null);
    setSaved(false);
    try {
      const diagnosis = await diagnoseSymptoms(symptoms);
      setResult(diagnosis);
    } catch (error) {
      console.error(error);
      setResult("Error analyzing symptoms. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async () => {
    if (!user || !result || !symptoms) return;
    setSaving(true);
    try {
      let location = null;
      if (navigator.geolocation) {
        const pos = await new Promise<GeolocationPosition>((resolve, reject) => {
          navigator.geolocation.getCurrentPosition(resolve, reject);
        }).catch(() => null);
        if (pos) {
          location = {
            latitude: pos.coords.latitude,
            longitude: pos.coords.longitude
          };
        }
      }

      const path = 'interactions';
      await addDoc(collection(db, path), {
        volunteerUid: user.uid,
        type: 'symptoms',
        patientName: patientName || 'Anonymous Patient',
        symptoms: symptoms,
        analysis: result,
        location: location,
        createdAt: serverTimestamp()
      }).catch(e => handleFirestoreError(e, OperationType.CREATE, path));
      
      setSaved(true);
    } catch (error) {
      console.error(error);
      alert("Failed to save record.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6 max-w-2xl mx-auto p-4">
      <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6">
        <h2 className="text-xl font-bold mb-4 flex items-center gap-2">
          <Stethoscope className="w-5 h-5 text-emerald-600" />
          Symptom Diagnostic Tool
        </h2>
        
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Patient Name (Optional)</label>
            <input 
              type="text"
              value={patientName}
              onChange={(e) => setPatientName(e.target.value)}
              placeholder="Enter patient name..."
              className="w-full p-3 rounded-lg border border-slate-200 focus:ring-2 focus:ring-emerald-500 outline-none transition-all text-sm"
            />
          </div>

          <textarea
            value={symptoms}
            onChange={(e) => {
              setSymptoms(e.target.value);
              setSaved(false);
            }}
            placeholder="Describe the symptoms in detail (e.g., high fever, persistent cough, skin rash...)"
            className="w-full h-32 p-4 rounded-xl border border-slate-200 focus:ring-2 focus:ring-emerald-500 focus:border-transparent outline-none transition-all resize-none text-sm"
          />
          <button
            type="submit"
            disabled={!symptoms.trim() || loading || !isOnline}
            className="w-full py-3 px-4 rounded-lg bg-emerald-600 text-white font-medium hover:bg-emerald-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors flex items-center justify-center gap-2"
          >
            {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : (
              <>
                <Send className="w-4 h-4" />
                {isOnline ? "Analyze Symptoms" : "Offline - Cannot Analyze"}
              </>
            )}
          </button>
          {!isOnline && (
            <p className="text-[10px] text-amber-600 font-medium text-center">
              AI Analysis requires an internet connection.
            </p>
          )}
        </form>
      </div>

      {result && (
        <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6 animate-in fade-in slide-in-from-bottom-4">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2 text-emerald-600">
              <Info className="w-5 h-5" />
              <h3 className="font-bold">Diagnostic Advice</h3>
            </div>
            {user && (
              <button
                onClick={handleSave}
                disabled={saving || saved}
                className={cn(
                  "flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-all",
                  saved 
                    ? "bg-emerald-50 text-emerald-600 border border-emerald-100" 
                    : "bg-emerald-600 text-white hover:bg-emerald-700"
                )}
              >
                {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : (
                  saved ? <CheckCircle2 className="w-4 h-4" /> : <Save className="w-4 h-4" />
                )}
                {saved ? "Saved to History" : "Save Record"}
              </button>
            )}
          </div>
          <div className="markdown-body">
            <ReactMarkdown>{result}</ReactMarkdown>
          </div>
        </div>
      )}
    </div>
  );
};
