import React, { useState } from 'react';
import { CheckCircle2, Info, AlertTriangle } from 'lucide-react';
import { AppProvider, useApp } from './store/AppContext';
import { WelcomeScreen } from './components/WelcomeScreen';
import { AdminPortal } from './components/admin/AdminPortal';
import { TeacherPortal } from './components/teacher/TeacherPortal';
import { StudentParentPortal } from './components/student/StudentParentPortal';

const AppShell: React.FC = () => {
  const { role, setRole, loaded, toast } = useApp();
  const [studentStartTab, setStudentStartTab] = useState<'home' | 'scan'>('home');

  if (!loaded) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center gap-3">
        <div
          className="w-10 h-10 rounded-full border-4 border-t-transparent animate-spin"
          style={{ borderColor: 'var(--accent)', borderTopColor: 'transparent' }}
        />
        <p className="text-xs font-semibold" style={{ color: 'var(--text-muted)' }}>
          Loading ClassPulse offline database...
        </p>
      </div>
    );
  }

  return (
    <>
      {role === 'welcome' && (
        <WelcomeScreen
          onOpenStudentPortal={(startOnScanner) => {
            setStudentStartTab(startOnScanner ? 'scan' : 'home');
            setRole('student_parent');
          }}
        />
      )}
      {role === 'admin' && <AdminPortal />}
      {role === 'teacher' && <TeacherPortal />}
      {role === 'student_parent' && <StudentParentPortal initialTab={studentStartTab} />}

      {/* Floating Android Snackbar Toast */}
      {toast && (
        <div className="fixed bottom-20 left-1/2 -translate-x-1/2 z-50 w-[calc(100%-2rem)] max-w-sm pointer-events-none no-print">
          <div
            className="px-4 py-3 rounded-2xl shadow-xl text-xs font-bold flex items-center gap-2.5 text-white"
            style={{
              backgroundColor:
                toast.tone === 'error'
                  ? '#e11d48'
                  : toast.tone === 'info'
                  ? '#334155'
                  : '#0f172a',
            }}
          >
            {toast.tone === 'error' ? (
              <AlertTriangle size={16} className="shrink-0" />
            ) : toast.tone === 'info' ? (
              <Info size={16} className="shrink-0" />
            ) : (
              <CheckCircle2 size={16} className="text-emerald-400 shrink-0" />
            )}
            <span>{toast.text}</span>
          </div>
        </div>
      )}
    </>
  );
};

export default function App() {
  return (
    <AppProvider>
      <AppShell />
    </AppProvider>
  );
}
