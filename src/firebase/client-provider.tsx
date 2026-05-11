'use client';

import React, { useMemo, type ReactNode, createContext, useState, useContext } from 'react';
import { FirebaseProvider } from '@/firebase/provider';
import { initializeFirebase } from '@/firebase';
import { cn } from '@/lib/utils';

// --- Screen Simulator Context ---
export type ScreenMode = 'default' | 'mobile' | 'tablet-portrait' | 'tablet-landscape' | 'desktop';

interface ScreenSimulatorContextValue {
  screenMode: ScreenMode;
  setScreenMode: (mode: ScreenMode) => void;
}

const ScreenSimulatorContext = createContext<ScreenSimulatorContextValue | undefined>(undefined);

export function useScreenSimulator() {
  const context = useContext(ScreenSimulatorContext);
  if (context === undefined) {
    throw new Error('useScreenSimulator must be used within a ScreenSimulatorProvider');
  }
  return context;
}
// --- End Screen Simulator Context ---

// --- Screen Simulator Wrapper ---
function ScreenSimulatorWrapper({ children }: { children: React.ReactNode }) {
  const { screenMode } = useScreenSimulator();

  if (screenMode === 'default') {
    return <>{children}</>;
  }
  
  let width = 0;
  let height = 0;
  let containerClassName = 'mx-auto border-4 border-neutral-700 rounded-lg shadow-2xl overflow-hidden transform-gpu bg-background';

  switch (screenMode) {
    case 'mobile':
      width = 360;
      height = 800;
      break;
    case 'tablet-portrait':
      width = 768;
      height = 1024;
      break;
    case 'tablet-landscape':
      width = 1024;
      height = 768;
      break;
    case 'desktop':
       width = 1920;
       height = 1080;
      containerClassName = 'mx-auto border-8 border-neutral-800 rounded-xl shadow-2xl overflow-hidden transform-gpu bg-background';
      break;
  }
  
  return (
    <div className="w-full min-h-screen flex items-center justify-center bg-neutral-900 p-4 overflow-auto">
        <div
            className={cn(containerClassName, 'origin-center transition-all duration-300')}
            style={{
                width: `${width}px`,
                height: `${height}px`,
                transform: `scale(min(1, calc(90vw / ${width}px), calc(90vh / ${height}px)))`,
            }}
        >
            <div className="w-full h-full overflow-y-auto">
                {children}
            </div>
        </div>
    </div>
  );
}
// --- End Screen Simulator Wrapper ---


interface FirebaseClientProviderProps {
  children: ReactNode;
}

// This component will now also act as the ScreenSimulatorProvider
export function FirebaseClientProvider({ children }: FirebaseClientProviderProps) {
  const firebaseServices = useMemo(() => {
    return initializeFirebase();
  }, []);

  const [screenMode, setScreenMode] = useState<ScreenMode>('default');
  const simulatorValue = useMemo(() => ({
    screenMode,
    setScreenMode,
  }), [screenMode]);

  return (
    <FirebaseProvider
      firebaseApp={firebaseServices.firebaseApp}
      auth={firebaseServices.auth}
      firestore={firebaseServices.firestore}
    >
      <ScreenSimulatorContext.Provider value={simulatorValue}>
        <ScreenSimulatorWrapper>
          {children}
        </ScreenSimulatorWrapper>
      </ScreenSimulatorContext.Provider>
    </FirebaseProvider>
  );
}
