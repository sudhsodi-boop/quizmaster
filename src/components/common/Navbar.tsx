import React, { useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { sfx } from '../../services/audio';
import { 
  Zap, 
  PlusCircle, 
  LayoutDashboard, 
  Volume2, 
  VolumeX, 
  LogIn, 
  LogOut, 
  User as UserIcon,
  Sparkles,
  Play,
  Shield
} from 'lucide-react';

interface NavbarProps {
  currentView: 'dashboard' | 'editor' | 'preview' | 'join';
  onNavigate: (view: 'dashboard' | 'editor' | 'preview' | 'join') => void;
  onOpenLogin: () => void;
  onOpenAccount?: () => void;
  onCreateNewQuiz: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  currentView,
  onNavigate,
  onOpenLogin,
  onOpenAccount,
  onCreateNewQuiz,
}) => {
  const { user, isAuthenticated, logout, isFirebaseActive, loginAsDemo } = useAuth();
  const [muted, setMuted] = useState(sfx.getMuted());
  const [showUserDropdown, setShowUserDropdown] = useState(false);

  const toggleSound = () => {
    const next = !muted;
    sfx.setMuted(next);
    setMuted(next);
  };

  return (
    <>
    <header className="sticky top-0 z-40 bg-white border-b border-slate-200/80 shadow-xs backdrop-blur-md bg-white/95">
      <div className="app-header max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 h-14 sm:h-16 flex items-center justify-between gap-2">
        {/* Brand / Logo */}
        <div className="flex items-center space-x-3 min-w-0">
          <button
            onClick={() => onNavigate('dashboard')}
            className="flex items-center space-x-2 sm:space-x-2.5 text-left group transition min-w-0"
          >
            <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-gradient-to-tr from-brand-600 to-indigo-600 flex items-center justify-center text-white shadow-md shadow-brand-500/20 group-hover:scale-105 transition-transform shrink-0">
              <Zap className="w-5 h-5 sm:w-6 sm:h-6 fill-amber-300 text-amber-300" />
            </div>
            <div className="min-w-0">
              <span className="block text-lg sm:text-xl font-extrabold tracking-tight text-slate-900 group-hover:text-brand-600 transition-colors truncate">
                Quiz<span className="text-brand-600">Master</span>
              </span>
              <div className="hidden sm:flex items-center space-x-1.5 -mt-1">
                <span className="text-[0.625rem] font-bold uppercase tracking-wider text-slate-400">
                  Live Quiz Engine
                </span>
                <span className="inline-block w-1.5 h-1.5 rounded-full bg-emerald-500" />
              </div>
            </div>
          </button>
        </div>

        {/* Center Nav Navigation */}
        <nav className="hidden md:flex items-center space-x-1 bg-slate-100/80 p-1 rounded-xl border border-slate-200/60">
          <button
            onClick={() => onNavigate('dashboard')}
            className={`flex items-center space-x-2 px-3.5 py-1.5 rounded-lg text-sm font-semibold transition ${
              currentView === 'dashboard'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900 hover:bg-white/50'
            }`}
          >
            <LayoutDashboard className="w-4 h-4 text-brand-600" />
            <span>Dashboard</span>
          </button>

          <button
            onClick={() => onNavigate('join')}
            className={`flex items-center space-x-2 px-3.5 py-1.5 rounded-lg text-sm font-semibold transition ${
              currentView === 'join'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900 hover:bg-white/50'
            }`}
          >
            <Play className="w-4 h-4 text-emerald-600" />
            <span>Join PIN</span>
          </button>
        </nav>

        {/* Right Side Actions & Auth */}
        <div className="flex items-center space-x-1.5 sm:space-x-3 shrink-0">
          {/* Sound FX Toggle */}
          <button
            onClick={toggleSound}
            title={muted ? 'Unmute Game SFX' : 'Mute Game SFX'}
            aria-label={muted ? 'Unmute game sound effects' : 'Mute game sound effects'}
            className="p-2 rounded-lg text-slate-500 hover:text-slate-800 hover:bg-slate-100 transition tap-target"
          >
            {muted ? (
              <VolumeX className="w-5 h-5 text-rose-500" />
            ) : (
              <Volume2 className="w-5 h-5 text-slate-600" />
            )}
          </button>

          {/* Quick Create Quiz Button */}
          <button
            onClick={onCreateNewQuiz}
            className="hidden sm:inline-flex items-center space-x-2 px-4 py-2 bg-brand-600 hover:bg-brand-700 text-white text-sm font-semibold rounded-xl shadow-sm hover:shadow-md transition active:scale-95"
          >
            <PlusCircle className="w-4 h-4" />
            <span>Create Quiz</span>
          </button>

          {/* User Profile / Login */}
          {isAuthenticated && user ? (
            <div className="relative">
              <button
                onClick={() => setShowUserDropdown(!showUserDropdown)}
                className="flex items-center space-x-2 p-1.5 pl-2.5 rounded-xl border border-slate-200 hover:border-slate-300 hover:bg-slate-50 transition"
              >
                <div className="flex flex-col text-right">
                  <span className="text-xs font-bold text-slate-800 max-w-[7.5rem] truncate">
                    {user.displayName}
                  </span>
                  <span className="text-[0.625rem] font-semibold text-brand-600 uppercase">
                    {user.role}
                  </span>
                </div>
                {user.photoURL ? (
                  <img
                    src={user.photoURL}
                    alt={user.displayName}
                    className="w-8 h-8 rounded-lg object-cover ring-2 ring-brand-500/20"
                  />
                ) : (
                  <div className="w-8 h-8 rounded-lg bg-brand-100 text-brand-700 flex items-center justify-center font-bold text-xs">
                    {user.displayName.charAt(0).toUpperCase()}
                  </div>
                )}
              </button>

              {showUserDropdown && (
                <div className="absolute right-0 mt-2 w-56 bg-white rounded-2xl shadow-xl border border-slate-200/80 py-2 z-50 animate-in fade-in zoom-in-95 duration-100">
                  <div className="px-4 py-2 border-b border-slate-100">
                    <p className="text-xs font-bold text-slate-800 truncate">{user.displayName}</p>
                    <p className="text-[0.6875rem] text-slate-500 truncate">{user.email}</p>
                    <div className="mt-1.5 flex items-center space-x-1.5">
                      <span className="inline-block w-2 h-2 rounded-full bg-emerald-500" />
                      <span className="text-[0.625rem] font-medium text-slate-500">
                        {isFirebaseActive ? 'Firebase Auth' : 'Local Storage Mode'}
                      </span>
                    </div>
                  </div>

                  <div className="p-1">
                    <p className="px-3 py-1 text-[0.625rem] font-bold uppercase text-slate-400">Switch Demo Role</p>
                    <button
                      onClick={() => { loginAsDemo('admin'); setShowUserDropdown(false); }}
                      className="w-full text-left px-3 py-1.5 text-xs text-slate-700 hover:bg-slate-100 rounded-lg flex items-center justify-between"
                    >
                      <span>Admin Mode</span>
                      <span className="text-[0.625rem] bg-purple-100 text-purple-700 font-semibold px-1.5 py-0.5 rounded">All Access</span>
                    </button>
                    <button
                      onClick={() => { loginAsDemo('host'); setShowUserDropdown(false); }}
                      className="w-full text-left px-3 py-1.5 text-xs text-slate-700 hover:bg-slate-100 rounded-lg flex items-center justify-between"
                    >
                      <span>Host Mode</span>
                      <span className="text-[0.625rem] bg-blue-100 text-blue-700 font-semibold px-1.5 py-0.5 rounded">Host Games</span>
                    </button>
                  </div>

                  <div className="border-t border-slate-100 p-1 mt-1">
                    {onOpenAccount && (
                      <button
                        onClick={() => { onOpenAccount(); setShowUserDropdown(false); }}
                        className="w-full text-left px-3 py-2 text-xs text-slate-700 hover:bg-slate-100 rounded-lg font-semibold flex items-center space-x-2"
                      >
                        <Shield className="w-4 h-4 text-slate-500" />
                        <span>Account & workspace</span>
                      </button>
                    )}
                    <button
                      onClick={() => { logout(); setShowUserDropdown(false); }}
                      className="w-full text-left px-3 py-2 text-xs text-rose-600 hover:bg-rose-50 rounded-lg font-semibold flex items-center space-x-2"
                    >
                      <LogOut className="w-4 h-4" />
                      <span>Log Out</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          ) : (
            <button
              onClick={onOpenLogin}
              className="inline-flex items-center space-x-1.5 px-3 sm:px-3.5 py-2 bg-slate-900 hover:bg-slate-800 text-white text-xs sm:text-sm font-semibold rounded-xl transition shadow-xs tap-target"
            >
              <LogIn className="w-4 h-4" />
              <span className="hidden sm:inline">Sign In</span>
            </button>
          )}
        </div>
      </div>
    </header>

      {/* Mobile bottom tab bar */}
      <nav
        className="md:hidden fixed bottom-0 inset-x-0 z-40 bg-white/95 backdrop-blur border-t border-slate-200 safe-bottom qm-tabbar"
        aria-label="Primary"
      >
        <div className="grid grid-cols-4">
          <button
            onClick={() => onNavigate('dashboard')}
            aria-current={currentView === 'dashboard' ? 'page' : undefined}
            className={`flex flex-col items-center justify-center tabbar-item gap-0.5 py-2 min-h-[52px] text-[0.625rem] font-bold transition ${
              currentView === 'dashboard' ? 'text-brand-600' : 'text-slate-500'
            }`}
          >
            <LayoutDashboard className="w-5 h-5" />
            Dashboard
          </button>
          <button
            onClick={() => onNavigate('join')}
            aria-current={currentView === 'join' ? 'page' : undefined}
            className={`flex flex-col items-center justify-center tabbar-item gap-0.5 py-2 min-h-[52px] text-[0.625rem] font-bold transition ${
              currentView === 'join' ? 'text-emerald-600' : 'text-slate-500'
            }`}
          >
            <Play className="w-5 h-5" />
            Join
          </button>
          <button
            onClick={onCreateNewQuiz}
            className="flex flex-col items-center justify-center tabbar-item gap-0.5 py-2 min-h-[52px] text-[0.625rem] font-bold text-slate-500"
          >
            <PlusCircle className="w-5 h-5" />
            Create
          </button>
          <button
            onClick={toggleSound}
            aria-pressed={!muted}
            className="flex flex-col items-center justify-center tabbar-item gap-0.5 py-2 min-h-[52px] text-[0.625rem] font-bold text-slate-500"
          >
            {muted ? <VolumeX className="w-5 h-5 text-rose-500" /> : <Volume2 className="w-5 h-5" />}
            Sound
          </button>
        </div>
      </nav>
      <div className="tabbar-spacer md:hidden h-[52px] safe-bottom qm-tabbar-spacer" aria-hidden="true" />
    </>
  );
};
