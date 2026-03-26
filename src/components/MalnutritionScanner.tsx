import React, { useState, useRef, useEffect } from 'react';
import { Camera, Upload, Loader2, AlertCircle, Save, CheckCircle2 } from 'lucide-react';
import ReactMarkdown from 'react-markdown';
import { User } from 'firebase/auth';
import { collection, addDoc, serverTimestamp } from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase';
import { analyzeMalnutrition } from '../services/gemini';
import { cn } from '../lib/utils';

interface Props {
  user: User | null;
}

export const MalnutritionScanner: React.FC<Props> = ({ user }) => {
  const [image, setImage] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [result, setResult] = useState<string | null>(null);
  const [patientName, setPatientName] = useState('');
  const [isOnline, setIsOnline] = useState(navigator.onLine);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const handleStatus = () => setIsOnline(navigator.onLine);
    window.addEventListener('online', handleStatus);
    window.addEventListener('offline', handleStatus);
    return () => {
      window.removeEventListener('online', handleStatus);
      window.removeEventListener('offline', handleStatus);
    };
  }, []);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setImage(reader.result as string);
        setSaved(false);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleAnalyze = async () => {
    if (!image) return;
    setLoading(true);
    setResult(null);
    setSaved(false);
    try {
      const base64 = image.split(',')[1];
      const analysis = await analyzeMalnutrition(base64);
      setResult(analysis);
    } catch (error) {
      console.error(error);
      setResult("Error analyzing image. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async () => {
    if (!user || !result || !image) return;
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
        type: 'malnutrition',
        patientName: patientName || 'Anonymous Patient',
        image: image,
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
          <Camera className="w-5 h-5 text-blue-600" />
          Malnutrition Scanner
        </h2>
        
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Patient Name (Optional)</label>
            <input 
              type="text"
              value={patientName}
              onChange={(e) => setPatientName(e.target.value)}
              placeholder="Enter patient name..."
              className="w-full p-3 rounded-lg border border-slate-200 focus:ring-2 focus:ring-blue-500 outline-none transition-all text-sm"
            />
          </div>

          <div 
            className={cn(
              "aspect-square rounded-xl border-2 border-dashed border-slate-200 flex flex-col items-center justify-center overflow-hidden bg-slate-50 relative",
              image && "border-none"
            )}
          >
            {image ? (
              <img src={image} alt="Preview" className="w-full h-full object-cover" referrerPolicy="no-referrer" />
            ) : (
              <div className="text-center p-4">
                <Upload className="w-10 h-10 text-slate-300 mx-auto mb-2" />
                <p className="text-slate-400 text-sm">Click to upload or drag image</p>
              </div>
            )}
            <input 
              type="file" 
              accept="image/*" 
              capture="environment"
              className="absolute inset-0 opacity-0 cursor-pointer" 
              onChange={handleFileChange}
              ref={fileInputRef}
            />
          </div>

          <div className="flex gap-3">
            <button
              onClick={() => {
                setImage(null);
                setResult(null);
                setSaved(false);
              }}
              className="flex-1 py-2 px-4 rounded-lg border border-slate-200 text-slate-600 font-medium hover:bg-slate-50 transition-colors"
            >
              Reset
            </button>
            <button
              onClick={handleAnalyze}
              disabled={!image || loading || !isOnline}
              className="flex-[2] py-2 px-4 rounded-lg bg-blue-600 text-white font-medium hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors flex items-center justify-center gap-2"
            >
              {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : (isOnline ? "Analyze Photo" : "Offline - Cannot Analyze")}
            </button>
          </div>
          {!isOnline && (
            <p className="text-[10px] text-amber-600 font-medium text-center">
              AI Analysis requires an internet connection.
            </p>
          )}
        </div>
      </div>

      {result && (
        <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6 animate-in fade-in slide-in-from-bottom-4">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2 text-blue-600">
              <AlertCircle className="w-5 h-5" />
              <h3 className="font-bold">Analysis Results</h3>
            </div>
            {user && (
              <button
                onClick={handleSave}
                disabled={saving || saved}
                className={cn(
                  "flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-all",
                  saved 
                    ? "bg-emerald-50 text-emerald-600 border border-emerald-100" 
                    : "bg-blue-600 text-white hover:bg-blue-700"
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
          <div className="mt-6 p-4 bg-amber-50 border border-amber-100 rounded-lg text-amber-800 text-xs">
            <strong>Disclaimer:</strong> This is an AI-generated prototype analysis. Always consult a qualified medical professional for diagnosis and treatment.
          </div>
        </div>
      )}
    </div>
  );
};
