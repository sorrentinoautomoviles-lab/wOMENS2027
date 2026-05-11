'use client';

import React, { createContext, useContext, useState, ReactNode, useEffect } from 'react';
import { translations, Language } from '@/lib/translations';
import { useUser, useDoc, useMemoFirebase, useFirebase } from '@/firebase';
import { doc } from 'firebase/firestore';
import type { UserProfile } from '@/lib/types';

interface TranslationContextType {
  language: Language;
  setLanguage: (lang: Language) => void;
  t: (path: string) => any;
}

const TranslationContext = createContext<TranslationContextType | undefined>(undefined);

const spanishSpeakingCountries = ['AR', 'ES', 'MX', 'CO', 'CL', 'UY', 'PE', 'VE', 'EC', 'PY', 'BO'];

export const useTranslation = () => {
  const context = useContext(TranslationContext);
  if (!context) {
    throw new Error('useTranslation must be used within a TranslationProvider');
  }
  return context;
};

export const TranslationProvider = ({ children }: { children: ReactNode }) => {
  const { user } = useUser();
  const { firestore } = useFirebase();
  // Configuración genérica inicial: Inglés
  const [language, setLanguage] = useState<Language>('en');

  const userProfileRef = useMemoFirebase(() => {
    if (!firestore || !user) return null;
    return doc(firestore, 'user_profiles', user.uid);
  }, [firestore, user]);
  
  const { data: userProfile } = useDoc<UserProfile>(userProfileRef);

  useEffect(() => {
    if (userProfile?.language) {
      setLanguage(userProfile.language);
    } else if (userProfile?.countryCode) {
      // Detección automática por país si no hay idioma configurado
      const isSpanish = spanishSpeakingCountries.includes(userProfile.countryCode.toUpperCase());
      setLanguage(isSpanish ? 'es' : 'en');
    } else {
      // Por defecto para cualquier otro caso
      setLanguage('en');
    }
  }, [userProfile]);

  const t = (path: string) => {
    const keys = path.split('.');
    let result: any = translations[language];
    
    for (const key of keys) {
      if (result && result[key]) {
        result = result[key];
      } else {
        // Fallback robusto a Inglés (lenguaje genérico)
        let fallback: any = translations['en'];
        for (const fKey of keys) {
            if (fallback && fallback[fKey]) fallback = fallback[fKey];
            else return path; 
        }
        return fallback;
      }
    }
    return result;
  };

  return (
    <TranslationContext.Provider value={{ language, setLanguage, t }}>
      {children}
    </TranslationContext.Provider>
  );
};
