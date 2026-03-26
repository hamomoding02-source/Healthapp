import React, { useState, useEffect } from 'react';
import { User } from 'firebase/auth';
import { collection, query, where, orderBy, onSnapshot, deleteDoc, doc } from 'firebase/firestore';
import { motion, AnimatePresence } from 'motion/react';
import { db, handleFirestoreError, OperationType } from '../firebase';
import { 
  History, 
  Search, 
  Trash2, 
  Calendar, 
  User as UserIcon, 
  ChevronRight, 
  MapPin, 
  Camera, 
  Stethoscope,
  X,
  ExternalLink
} from 'lucide-react';
import ReactMarkdown from 'react-markdown';
import { cn } from '../lib/utils';

interface Interaction {
  id: string;
  volunteerUid: string;
  type: 'malnutrition' | 'symptoms';
  patientName: string;
  symptoms?: string;
  image?: string;
  analysis: string;
  location?: { latitude: number; longitude: number };
  createdAt: any;
}

interface Props {
  user: User | null;
}

export const PatientHistory: React.FC<Props> = ({ user }) => {
  const [interactions, setInteractions] = useState<Interaction[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedInteraction, setSelectedInteraction] = useState<Interaction | null>(null);

  useEffect(() => {
    if (!user) return;

    const path = 'interactions';
    const q = query(
      collection(db, path),
      where('volunteerUid', '==', user.uid),
      orderBy('createdAt', 'desc')
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const data = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      })) as Interaction[];
      setInteractions(data);
      setLoading(false);
    }, (error) => {
      handleFirestoreError(error, OperationType.LIST, path);
    });

    return () => unsubscribe();
  }, [user]);

  const handleDelete = async (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (!window.confirm("Are you sure you want to delete this record?")) return;
    
    try {
      await deleteDoc(doc(db, 'interactions', id));
      if (selectedInteraction?.id === id) setSelectedInteraction(null);
    } catch (error) {
      console.error(error);
      alert("Failed to delete record.");
    }
  };

  const filteredInteractions = interactions.filter(i => 
    i.patientName.toLowerCase().includes(searchTerm.toLowerCase()) ||
    i.type.toLowerCase().includes(searchTerm.toLowerCase())
  );

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center py-20 text-slate-400">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-purple-600 mb-4"></div>
        <p>Loading patient records...</p>
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-4xl mx-auto p-4">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <h2 className="text-2xl font-bold flex items-center gap-2">
          <History className="w-6 h-6 text-purple-600" />
          Patient Interaction History
        </h2>
        
        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input 
            type="text"
            placeholder="Search by name or type..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="pl-10 pr-4 py-2 rounded-xl border border-slate-200 focus:ring-2 focus:ring-purple-500 outline-none transition-all text-sm w-full md:w-64"
          />
        </div>
      </div>

      {filteredInteractions.length === 0 ? (
        <div className="bg-white rounded-2xl border border-dashed border-slate-200 p-12 text-center">
          <div className="w-16 h-16 bg-slate-50 rounded-full flex items-center justify-center mx-auto mb-4 text-slate-300">
            <History className="w-8 h-8" />
          </div>
          <p className="text-slate-500">No records found. Start a new diagnostic session to record patient data.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filteredInteractions.map((interaction) => (
            <div 
              key={interaction.id}
              onClick={() => setSelectedInteraction(interaction)}
              className="bg-white rounded-2xl p-5 border border-slate-200 hover:border-purple-200 hover:shadow-md transition-all cursor-pointer group relative"
            >
              <div className="flex items-start justify-between mb-3">
                <div className={cn(
                  "w-10 h-10 rounded-xl flex items-center justify-center",
                  interaction.type === 'malnutrition' ? 'bg-blue-50 text-blue-600' : 'bg-emerald-50 text-emerald-600'
                )}>
                  {interaction.type === 'malnutrition' ? <Camera className="w-5 h-5" /> : <Stethoscope className="w-5 h-5" />}
                </div>
                <button 
                  onClick={(e) => handleDelete(interaction.id, e)}
                  className="p-2 text-slate-300 hover:text-red-600 transition-colors opacity-0 group-hover:opacity-100"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>

              <h3 className="font-bold text-slate-900 mb-1">{interaction.patientName}</h3>
              <div className="flex items-center gap-4 text-xs text-slate-500">
                <div className="flex items-center gap-1">
                  <Calendar className="w-3 h-3" />
                  {interaction.createdAt?.toDate().toLocaleDateString()}
                </div>
                <div className="flex items-center gap-1 capitalize">
                  {interaction.type}
                </div>
              </div>

              <div className="mt-4 flex items-center justify-between text-purple-600 font-medium text-sm">
                View Details
                <ChevronRight className="w-4 h-4" />
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Detail Modal */}
      <AnimatePresence>
        {selectedInteraction && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setSelectedInteraction(null)}
              className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm"
            />
            <motion.div 
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="bg-white rounded-3xl w-full max-w-2xl max-h-[90vh] overflow-hidden shadow-2xl relative z-10 flex flex-col"
            >
              <div className="p-6 border-b border-slate-100 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className={cn(
                    "w-10 h-10 rounded-xl flex items-center justify-center",
                    selectedInteraction.type === 'malnutrition' ? 'bg-blue-50 text-blue-600' : 'bg-emerald-50 text-emerald-600'
                  )}>
                    {selectedInteraction.type === 'malnutrition' ? <Camera className="w-5 h-5" /> : <Stethoscope className="w-5 h-5" />}
                  </div>
                  <div>
                    <h2 className="font-bold text-lg">{selectedInteraction.patientName}</h2>
                    <p className="text-xs text-slate-500">{selectedInteraction.createdAt?.toDate().toLocaleString()}</p>
                  </div>
                </div>
                <button 
                  onClick={() => setSelectedInteraction(null)}
                  className="p-2 hover:bg-slate-100 rounded-full transition-colors"
                >
                  <X className="w-6 h-6 text-slate-400" />
                </button>
              </div>

              <div className="flex-1 overflow-y-auto p-6 space-y-8">
                {selectedInteraction.image && (
                  <div className="rounded-2xl overflow-hidden border border-slate-100 aspect-video">
                    <img src={selectedInteraction.image} className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                  </div>
                )}

                {selectedInteraction.symptoms && (
                  <div className="space-y-2">
                    <h4 className="text-sm font-bold text-slate-400 uppercase tracking-wider">Recorded Symptoms</h4>
                    <p className="text-slate-700 bg-slate-50 p-4 rounded-xl border border-slate-100 italic">
                      "{selectedInteraction.symptoms}"
                    </p>
                  </div>
                )}

                <div className="space-y-2">
                  <h4 className="text-sm font-bold text-slate-400 uppercase tracking-wider">AI Diagnostic Analysis</h4>
                  <div className="markdown-body bg-white p-4 rounded-xl border border-slate-100">
                    <ReactMarkdown>{selectedInteraction.analysis}</ReactMarkdown>
                  </div>
                </div>

                {selectedInteraction.location && (
                  <div className="space-y-2">
                    <h4 className="text-sm font-bold text-slate-400 uppercase tracking-wider">Location Data</h4>
                    <a 
                      href={`https://www.google.com/maps?q=${selectedInteraction.location.latitude},${selectedInteraction.location.longitude}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center gap-2 text-sm text-blue-600 hover:underline"
                    >
                      <MapPin className="w-4 h-4" />
                      View on Google Maps ({selectedInteraction.location.latitude.toFixed(4)}, {selectedInteraction.location.longitude.toFixed(4)})
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  </div>
                )}
              </div>

              <div className="p-6 border-t border-slate-100 bg-slate-50 flex justify-end">
                <button 
                  onClick={() => setSelectedInteraction(null)}
                  className="px-6 py-2 bg-white border border-slate-200 rounded-xl font-medium text-slate-600 hover:bg-slate-100 transition-colors"
                >
                  Close
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};
