/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { 
  Camera, 
  Stethoscope, 
  MapPin, 
  ShieldAlert, 
  Heart,
  Menu,
  X,
  History,
  LogIn,
  LogOut,
  User as UserIcon,
  Wifi,
  WifiOff
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { onAuthStateChanged, User } from 'firebase/auth';
import { doc, getDoc, setDoc, serverTimestamp } from 'firebase/firestore';
import { auth, signIn, logout, db } from './firebase';
import { MalnutritionScanner } from './components/MalnutritionScanner';
import { SymptomChecker } from './components/SymptomChecker';
import { HealthMap } from './components/HealthMap';
import { OutbreakAlerts } from './components/OutbreakAlerts';
import { PatientHistory } from './components/PatientHistory';
import { cn } from './lib/utils';

type Tab = 'malnutrition' | 'symptoms' | 'map' | 'alerts' | 'history';

export default function App() {
  const [activeTab, setActiveTab] = useState<Tab>('malnutrition');
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [isOnline, setIsOnline] = useState(navigator.onLine);
  const [showConfirm, setShowConfirm] = useState<{
    isOpen: boolean;
    type: 'signin' | 'logout';
  }>({ isOpen: false, type: 'signin' });

  useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
      setUser(currentUser);
      if (currentUser) {
        // Ensure user profile exists in Firestore
        const userRef = doc(db, 'users', currentUser.uid);
        try {
          const userSnap = await getDoc(userRef);
          if (!userSnap.exists()) {
            await setDoc(userRef, {
              uid: currentUser.uid,
              email: currentUser.email,
              displayName: currentUser.displayName,
              photoURL: currentUser.photoURL,
              role: 'volunteer',
              createdAt: serverTimestamp()
            });
          }
        } catch (e) {
          console.warn("Could not sync user profile (offline)");
        }
      }
      setLoading(false);
    });
    return () => {
      unsubscribe();
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  const tabs = [
    { id: 'malnutrition', label: 'Malnutrition', icon: Camera, color: 'text-blue-600', bg: 'bg-blue-50' },
    { id: 'symptoms', label: 'Symptom Checker', icon: Stethoscope, color: 'text-emerald-600', bg: 'bg-emerald-50' },
    { id: 'map', label: 'Health Map', icon: MapPin, color: 'text-red-600', bg: 'bg-red-50' },
    { id: 'alerts', label: 'Outbreak Alerts', icon: ShieldAlert, color: 'text-orange-600', bg: 'bg-orange-50' },
    { id: 'history', label: 'History', icon: History, color: 'text-purple-600', bg: 'bg-purple-50', protected: true },
  ];

  const handleSignInClick = () => {
    setShowConfirm({ isOpen: true, type: 'signin' });
  };

  const handleLogoutClick = () => {
    setShowConfirm({ isOpen: true, type: 'logout' });
  };

  const confirmAction = () => {
    if (showConfirm.type === 'signin') {
      signIn();
    } else {
      logout();
    }
    setShowConfirm({ ...showConfirm, isOpen: false });
  };

  const renderContent = () => {
    if (!user && tabs.find(t => t.id === activeTab)?.protected) {
      return (
        <div className="flex flex-col items-center justify-center py-20 text-center space-y-4">
          <div className="w-16 h-16 bg-slate-100 rounded-full flex items-center justify-center text-slate-400">
            <LogIn className="w-8 h-8" />
          </div>
          <h2 className="text-xl font-bold">Sign in to view history</h2>
          <p className="text-slate-500 max-w-xs">You need to be logged in as a Community Health Volunteer to view patient records.</p>
          <button 
            onClick={handleSignInClick}
            className="px-6 py-2 bg-blue-600 text-white rounded-lg font-medium hover:bg-blue-700 transition-colors"
          >
            Sign in with Google
          </button>
        </div>
      );
    }

    switch (activeTab) {
      case 'malnutrition': return <MalnutritionScanner user={user} />;
      case 'symptoms': return <SymptomChecker user={user} />;
      case 'map': return <HealthMap />;
      case 'alerts': return <OutbreakAlerts />;
      case 'history': return <PatientHistory user={user} />;
      default: return null;
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      {/* Offline Banner */}
      <AnimatePresence>
        {!isOnline && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="bg-amber-500 text-white text-xs font-bold py-1 px-4 flex items-center justify-center gap-2 overflow-hidden"
          >
            <WifiOff className="w-3 h-3" />
            Offline Mode: Data will be saved locally and synced when online.
          </motion.div>
        )}
      </AnimatePresence>

      {/* Header */}
      <header className="bg-white border-b border-slate-200 sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-10 h-10 bg-blue-600 rounded-xl flex items-center justify-center">
              <Heart className="w-6 h-6 text-white" />
            </div>
            <div>
              <h1 className="font-bold text-lg leading-tight">HealthGuard AI</h1>
              <p className="text-[10px] text-slate-500 uppercase tracking-widest font-semibold">CHV Diagnostic Tool</p>
            </div>
          </div>

          {/* Desktop Nav */}
          <nav className="hidden md:flex items-center gap-1">
            {tabs.map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id as Tab)}
                className={cn(
                  "px-4 py-2 rounded-lg text-sm font-medium transition-all flex items-center gap-2",
                  activeTab === tab.id 
                    ? `${tab.bg} ${tab.color}`
                    : "text-slate-500 hover:bg-slate-50 hover:text-slate-700"
                )}
              >
                <tab.icon className="w-4 h-4" />
                {tab.label}
              </button>
            ))}
            <div className="w-px h-6 bg-slate-200 mx-2" />
            {user ? (
              <div className="flex items-center gap-3 pl-2">
                <img src={user.photoURL || ''} className="w-8 h-8 rounded-full border border-slate-200" referrerPolicy="no-referrer" />
                <button onClick={handleLogoutClick} className="p-2 text-slate-400 hover:text-red-600 transition-colors">
                  <LogOut className="w-5 h-5" />
                </button>
              </div>
            ) : (
              <button onClick={handleSignInClick} className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700 transition-colors">
                <LogIn className="w-4 h-4" />
                Sign In
              </button>
            )}
          </nav>

          {/* Mobile Menu Toggle */}
          <button 
            className="md:hidden p-2 text-slate-500"
            onClick={() => setIsMenuOpen(!isMenuOpen)}
          >
            {isMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
          </button>
        </div>

        {/* Mobile Nav */}
        <AnimatePresence>
          {isMenuOpen && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              className="md:hidden bg-white border-t border-slate-100 overflow-hidden"
            >
              <div className="p-4 space-y-2">
                {user && (
                  <div className="flex items-center gap-3 p-4 bg-slate-50 rounded-xl mb-4">
                    <img src={user.photoURL || ''} className="w-10 h-10 rounded-full" referrerPolicy="no-referrer" />
                    <div>
                      <p className="font-bold text-sm">{user.displayName}</p>
                      <p className="text-xs text-slate-500">{user.email}</p>
                    </div>
                  </div>
                )}
                {tabs.map((tab) => (
                  <button
                    key={tab.id}
                    onClick={() => {
                      setActiveTab(tab.id as Tab);
                      setIsMenuOpen(false);
                    }}
                    className={cn(
                      "w-full px-4 py-3 rounded-xl text-left font-medium flex items-center gap-3 transition-colors",
                      activeTab === tab.id 
                        ? `${tab.bg} ${tab.color}`
                        : "text-slate-600 hover:bg-slate-50"
                    )}
                  >
                    <tab.icon className="w-5 h-5" />
                    {tab.label}
                  </button>
                ))}
                {user ? (
                  <button onClick={handleLogoutClick} className="w-full px-4 py-3 rounded-xl text-left font-medium flex items-center gap-3 text-red-600 hover:bg-red-50 transition-colors">
                    <LogOut className="w-5 h-5" />
                    Sign Out
                  </button>
                ) : (
                  <button onClick={handleSignInClick} className="w-full px-4 py-3 rounded-xl text-left font-medium flex items-center gap-3 text-blue-600 hover:bg-blue-50 transition-colors">
                    <LogIn className="w-5 h-5" />
                    Sign In
                  </button>
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </header>

      {/* Main Content */}
      <main className="flex-1 overflow-y-auto pb-20 md:pb-8">
        <div className="max-w-7xl mx-auto px-4 py-8">
          <AnimatePresence mode="wait">
            <motion.div
              key={activeTab}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.2 }}
            >
              {renderContent()}
            </motion.div>
          </AnimatePresence>
        </div>
      </main>

      {/* Mobile Bottom Bar */}
      <div className="md:hidden fixed bottom-0 left-0 right-0 bg-white border-t border-slate-200 px-6 h-16 flex items-center justify-between z-50">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id as Tab)}
            className={cn(
              "flex flex-col items-center gap-1 transition-all",
              activeTab === tab.id ? tab.color : "text-slate-400"
            )}
          >
            <tab.icon className="w-5 h-5" />
            <span className="text-[10px] font-medium">{tab.label.split(' ')[0]}</span>
          </button>
        ))}
      </div>

      {/* Confirmation Modal */}
      <AnimatePresence>
        {showConfirm.isOpen && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="bg-white rounded-2xl shadow-xl max-w-sm w-full p-6 space-y-4"
            >
              <div className={cn(
                "w-12 h-12 rounded-full flex items-center justify-center mx-auto",
                showConfirm.type === 'signin' ? "bg-blue-100 text-blue-600" : "bg-red-100 text-red-600"
              )}>
                {showConfirm.type === 'signin' ? <LogIn className="w-6 h-6" /> : <LogOut className="w-6 h-6" />}
              </div>
              <div className="text-center">
                <h3 className="text-lg font-bold text-slate-900">
                  {showConfirm.type === 'signin' ? "Sign In to HealthGuard" : "Sign Out?"}
                </h3>
                <p className="text-sm text-slate-500 mt-1">
                  {showConfirm.type === 'signin' 
                    ? "You will be redirected to Google to securely sign in to your volunteer account." 
                    : "Are you sure you want to sign out? You will need to sign in again to access patient history."}
                </p>
              </div>
              <div className="flex gap-3 pt-2">
                <button
                  onClick={() => setShowConfirm({ ...showConfirm, isOpen: false })}
                  className="flex-1 px-4 py-2 rounded-lg border border-slate-200 text-slate-600 font-medium hover:bg-slate-50 transition-colors"
                >
                  Cancel
                </button>
                <button
                  onClick={confirmAction}
                  className={cn(
                    "flex-1 px-4 py-2 rounded-lg text-white font-medium transition-colors",
                    showConfirm.type === 'signin' ? "bg-blue-600 hover:bg-blue-700" : "bg-red-600 hover:bg-red-700"
                  )}
                >
                  {showConfirm.type === 'signin' ? "Sign In" : "Sign Out"}
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
