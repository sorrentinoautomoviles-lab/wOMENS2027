'use client';

import React, { createContext, useContext, useState, useCallback, ReactNode, useRef, useEffect } from 'react';

type BattleSFXType = 'draw' | 'victory' | 'explosion' | 'domination';
type MusicType = 'strategy' | 'battle' | 'ambient' | 'none';

interface SoundContextType {
  isSoundEnabled: boolean;
  volume: number;
  setVolume: (value: number) => void;
  toggleSound: () => void;
  playSound: (type?: 'click' | 'tap') => void;
  playBattleSFX: (type: BattleSFXType) => void;
  playCoinSFX: () => void;
  playJokerSFX: () => void;
  playAnnouncerVoice: (phrase: string, isThrilled?: boolean) => void;
  playBattleStartVoice: () => void;
  playRouletteSpin: () => void;
  playWindSFX: () => void;
  startMusic: (type?: MusicType) => void;
  stopMusic: () => void;
  playMusicFile: (url: string, loop?: boolean) => void;
}

const SoundContext = createContext<SoundContextType | undefined>(undefined);

export const useSound = () => {
  const context = useContext(SoundContext);
  if (!context) {
    throw new Error('useSound must be used within a SoundProvider');
  }
  return context;
};

export const SoundProvider = ({ children }: { children: ReactNode }) => {
  const [isSoundEnabled, setIsSoundEnabled] = useState(true);
  const [volume, setVolumeState] = useState(70); // 0 to 100
  const audioCtxRef = useRef<AudioContext | null>(null);
  const masterGainRef = useRef<GainNode | null>(null);
  const musicNodesRef = useRef<{ oscillators: (OscillatorNode | AudioBufferSourceNode)[], gain: GainNode, intervals: (NodeJS.Timeout | number)[], type: MusicType } | null>(null);
  const bgAudioFileRef = useRef<HTMLAudioElement | null>(null);

  const initAudioContext = useCallback(() => {
    if (typeof window === 'undefined') return null;
    
    if (!audioCtxRef.current) {
      try {
        const Ctx = window.AudioContext || (window as any).webkitAudioContext;
        if (Ctx) {
          audioCtxRef.current = new Ctx();
          
          masterGainRef.current = audioCtxRef.current.createGain();
          const targetGain = isSoundEnabled ? volume / 100 : 0;
          masterGainRef.current.gain.setValueAtTime(0, audioCtxRef.current.currentTime);
          masterGainRef.current.connect(audioCtxRef.current.destination);
          
          masterGainRef.current.gain.linearRampToValueAtTime(targetGain, audioCtxRef.current.currentTime + 0.2);
        }
      } catch (e) {
        return null;
      }
    }
    
    if (audioCtxRef.current && audioCtxRef.current.state === 'suspended') {
      audioCtxRef.current.resume().catch(() => {});
    }
    return audioCtxRef.current;
  }, [isSoundEnabled, volume]);

  const setVolume = useCallback((val: number) => {
    setVolumeState(val);
    if (masterGainRef.current && audioCtxRef.current && isSoundEnabled) {
      const now = audioCtxRef.current.currentTime;
      masterGainRef.current.gain.cancelScheduledValues(now);
      masterGainRef.current.gain.linearRampToValueAtTime(val / 100, now + 0.1);
    }
  }, [isSoundEnabled]);

  const stopMusic = useCallback(() => {
    if (musicNodesRef.current) {
        const { gain, oscillators, intervals } = musicNodesRef.current;
        intervals.forEach(id => {
            if (typeof id === 'number') clearInterval(id);
            else if (typeof id === 'object') clearTimeout(id);
        });
        
        if (audioCtxRef.current) {
          const now = audioCtxRef.current.currentTime;
          try {
            gain.gain.cancelScheduledValues(now);
            gain.gain.linearRampToValueAtTime(0, now + 0.15); 
            oscillators.forEach(osc => {
              try { 
                osc.stop(now + 0.2); 
              } catch(e) {}
            });
          } catch(e) {}
        }
        musicNodesRef.current = null;
    }

    if (bgAudioFileRef.current) {
      bgAudioFileRef.current.pause();
      bgAudioFileRef.current.currentTime = 0;
      bgAudioFileRef.current = null;
    }
  }, []);

  const startMusic = useCallback((type: MusicType = 'ambient') => {
    if (!isSoundEnabled || type === 'none') {
      stopMusic();
      return;
    }

    if (musicNodesRef.current?.type === type) return;
    
    const audioCtx = initAudioContext();
    if (!audioCtx || !masterGainRef.current) return;

    stopMusic();

    const now = audioCtx.currentTime;
    const mainGain = audioCtx.createGain();
    mainGain.gain.setValueAtTime(0, now);
    mainGain.connect(masterGainRef.current);

    if (type === 'strategy') {
      mainGain.gain.linearRampToValueAtTime(0.65, now + 1.5);
      
      const playDrum = (time: number, freq: number, dType: 'kick' | 'snare' | 'hihat') => {
        if (!audioCtxRef.current) return;
        const osc = audioCtxRef.current.createOscillator();
        const g = audioCtxRef.current.createGain();
        osc.frequency.setValueAtTime(freq, time);
        g.gain.setValueAtTime(0, time);
        
        if (dType === 'kick') {
            osc.frequency.exponentialRampToValueAtTime(0.01, time + 0.15);
            g.gain.linearRampToValueAtTime(0.8, time + 0.01);
        } else if (dType === 'snare') {
            osc.type = 'square';
            g.gain.linearRampToValueAtTime(0.3, time + 0.01);
        } else {
            osc.type = 'sine';
            g.gain.linearRampToValueAtTime(0.15, time + 0.01);
        }
        
        g.gain.exponentialRampToValueAtTime(0.001, time + 0.15);
        osc.connect(g);
        g.connect(mainGain);
        osc.start(time);
        osc.stop(time + 0.15);
      };

      let step = 0;
      const interval = setInterval(() => {
        if (!audioCtxRef.current) return;
        const drumNow = audioCtxRef.current.currentTime;
        if (step % 4 === 0) playDrum(drumNow, 100, 'kick');
        if (step % 8 === 4) playDrum(drumNow, 220, 'snare');
        if (step % 2 === 0) playDrum(drumNow, 8000, 'hihat');
        step = (step + 1) % 16;
      }, 140);

      musicNodesRef.current = { oscillators: [], gain: mainGain, intervals: [interval], type };

    } else if (type === 'battle') {
      mainGain.gain.linearRampToValueAtTime(0.35, now + 1.5);
      musicNodesRef.current = { oscillators: [], gain: mainGain, intervals: [], type };

    } else {
      mainGain.gain.linearRampToValueAtTime(0.05, now + 2);
      const osc1 = audioCtx.createOscillator();
      const osc2 = audioCtx.createOscillator();
      osc1.type = 'sine';
      osc1.frequency.value = 110;
      osc2.type = 'sine';
      osc2.frequency.value = 164.81;
      osc1.connect(mainGain);
      osc2.connect(mainGain);
      osc1.start(now);
      osc2.start(now);
      musicNodesRef.current = { oscillators: [osc1, osc2], gain: mainGain, intervals: [], type };
    }
  }, [isSoundEnabled, initAudioContext, stopMusic]);

  const toggleSound = useCallback(() => {
    if (isSoundEnabled) {
      if (masterGainRef.current && audioCtxRef.current) {
        const now = audioCtxRef.current.currentTime;
        masterGainRef.current.gain.cancelScheduledValues(now);
        masterGainRef.current.gain.linearRampToValueAtTime(0, now + 0.2);
        
        setTimeout(() => {
           setIsSoundEnabled(false);
           stopMusic();
        }, 200);
      } else {
        setIsSoundEnabled(false);
        stopMusic();
      }
    } else {
      setIsSoundEnabled(true);
      if (masterGainRef.current && audioCtxRef.current) {
         const now = audioCtxRef.current.currentTime;
         masterGainRef.current.gain.setValueAtTime(0, now);
         masterGainRef.current.gain.linearRampToValueAtTime(volume / 100, now + 0.3);
      }
    }
  }, [isSoundEnabled, stopMusic, volume]);

  const playMusicFile = useCallback((url: string, loop: boolean = true) => {
    if (!isSoundEnabled) return;
    stopMusic();
    const audio = new Audio(url);
    audio.loop = loop;
    audio.volume = (volume / 100) * 0.4;
    bgAudioFileRef.current = audio;
    audio.play().catch(() => {});
  }, [isSoundEnabled, stopMusic, volume]);
  
  const playSound = useCallback((type: 'click' | 'tap' = 'click') => {
    if (!isSoundEnabled) return;
    const audioCtx = initAudioContext();
    if (!audioCtx || !masterGainRef.current) return;
    try {
      const now = audioCtx.currentTime;
      const oscillator = audioCtx.createOscillator();
      const gainNode = audioCtx.createGain();
      oscillator.connect(gainNode);
      gainNode.connect(masterGainRef.current);
      const frequency = type === 'click' ? 440 : 554;
      const duration = 0.1;
      oscillator.type = 'triangle';
      oscillator.frequency.setValueAtTime(frequency, now);
      gainNode.gain.setValueAtTime(0, now);
      gainNode.gain.linearRampToValueAtTime(0.2, now + 0.01);
      gainNode.gain.exponentialRampToValueAtTime(0.001, now + duration);
      oscillator.start(now);
      oscillator.stop(now + duration);
    } catch(e) {}
  }, [isSoundEnabled, initAudioContext]);

  const playCoinSFX = useCallback(() => {
    if (!isSoundEnabled) return;
    const audioCtx = initAudioContext();
    if (!audioCtx || !masterGainRef.current) return;
    const now = audioCtx.currentTime;
    [950, 1900, 2850].forEach((freq, i) => {
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = 'square';
      osc.frequency.setValueAtTime(freq, now);
      gain.gain.setValueAtTime(0, now);
      gain.gain.linearRampToValueAtTime(0.15 / (i + 1), now + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.12);
      osc.connect(gain);
      gain.connect(masterGainRef.current!);
      osc.start(now);
      osc.stop(now + 0.15);
    });
  }, [isSoundEnabled, initAudioContext]);

  const playAnnouncerVoice = useCallback((phrase: string, isThrilled = false) => {
    if (!isSoundEnabled || !('speechSynthesis' in window)) return;
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(phrase);
    utterance.lang = 'en-US';
    const voices = window.speechSynthesis.getVoices();
    // Prefer higher quality female voices for that "sensual/professional" announcer feel
    const announcerVoice = voices.find(v => 
        (v.name.toLowerCase().includes('samantha') || 
         v.name.toLowerCase().includes('victoria') || 
         v.name.toLowerCase().includes('female')) && 
        (v.lang.startsWith('en'))
    );
    if (announcerVoice) utterance.voice = announcerVoice;
    
    // FAST AND SENSUAL: Higher rate and pitch
    utterance.rate = isThrilled ? 1.4 : 1.2; 
    utterance.pitch = isThrilled ? 1.3 : 1.1;
    utterance.volume = volume / 100;
    window.speechSynthesis.speak(utterance);
  }, [isSoundEnabled, volume]);

  const playBattleStartVoice = useCallback(() => {
    if (!isSoundEnabled || !('speechSynthesis' in window)) return;
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance("COME ON!!");
    utterance.lang = 'en-US';
    const voices = window.speechSynthesis.getVoices();
    const maleVoice = voices.find(v => v.name.toLowerCase().includes('male') && v.lang.startsWith('en'));
    if (maleVoice) utterance.voice = maleVoice;
    utterance.pitch = 1.4; 
    utterance.rate = 1.2;  
    utterance.volume = volume / 100;
    window.speechSynthesis.speak(utterance);
  }, [isSoundEnabled, volume]);

  const playRouletteSpin = useCallback(() => {
      if (!isSoundEnabled) return;
      const audioCtx = initAudioContext();
      if (!audioCtx || !masterGainRef.current) return;
      let clickCount = 0;
      let delay = 50;
      const maxClicks = 15;
      const runSpin = () => {
          if (!audioCtxRef.current || !masterGainRef.current) return;
          const now = audioCtxRef.current.currentTime;
          const osc = audioCtxRef.current.createOscillator();
          const g = audioCtxRef.current.createGain();
          osc.type = 'square';
          osc.frequency.setValueAtTime(3000, now);
          g.gain.setValueAtTime(0, now);
          g.gain.linearRampToValueAtTime(0.05, now + 0.01);
          g.gain.exponentialRampToValueAtTime(0.001, now + 0.03);
          osc.connect(g);
          g.connect(masterGainRef.current);
          osc.start(now);
          osc.stop(now + 0.03);
          clickCount++;
          if (clickCount < maxClicks) {
              delay *= 1.1;
              setTimeout(runSpin, delay);
          }
      };
      runSpin();
  }, [isSoundEnabled, initAudioContext]);

  const playWindSFX = useCallback(() => {
    if (!isSoundEnabled) return;
    const audioCtx = initAudioContext();
    if (!audioCtx || !masterGainRef.current) return;
    const now = audioCtx.currentTime;
    const duration = 0.8;
    const bufferSize = audioCtx.sampleRate * duration;
    const buffer = audioCtx.createBuffer(1, bufferSize, audioCtx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) data[i] = Math.random() * 2 - 1;
    const noise = audioCtx.createBufferSource();
    noise.buffer = buffer;
    const filter = audioCtx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(200, now);
    filter.frequency.exponentialRampToValueAtTime(2000, now + 0.2);
    filter.frequency.exponentialRampToValueAtTime(200, now + duration);
    const gain = audioCtx.createGain();
    gain.gain.setValueAtTime(0, now);
    gain.gain.linearRampToValueAtTime(0.2, now + 0.1);
    gain.gain.linearRampToValueAtTime(0, now + duration);
    noise.connect(filter);
    filter.connect(gain);
    gain.connect(masterGainRef.current);
    noise.start(now);
    noise.stop(now + duration);
  }, [isSoundEnabled, initAudioContext]);

  const playJokerSFX = useCallback(() => {
    if (!isSoundEnabled) return;
    const audioCtx = initAudioContext();
    if (!audioCtx || !masterGainRef.current) return;
    const now = audioCtx.currentTime;
    [3200, 4500, 5800].forEach((freq, i) => {
        const osc = audioCtx.createOscillator();
        const gain = audioCtx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, now + i * 0.02);
        gain.gain.setValueAtTime(0, now + i * 0.02);
        gain.gain.linearRampToValueAtTime(0.1, now + i * 0.02 + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.02 + 0.4);
        osc.connect(gain);
        gain.connect(masterGainRef.current!);
        osc.start(now + i * 0.02);
        osc.stop(now + i * 0.02 + 0.4);
    });
  }, [isSoundEnabled, initAudioContext]);

  const playBattleSFX = useCallback((type: BattleSFXType) => {
    if (!isSoundEnabled) return;
    const audioCtx = initAudioContext();
    if (!audioCtx || !masterGainRef.current) return;
    const now = audioCtx.currentTime;
    if (type === 'draw') {
      for (let i = 0; i < 8; i++) {
        const osc = audioCtx.createOscillator();
        const gain = audioCtx.createGain();
        osc.type = 'square';
        osc.frequency.setValueAtTime(800 + i * 150, now + i * 0.1);
        gain.gain.setValueAtTime(0, now + i * 0.1);
        gain.gain.linearRampToValueAtTime(0.05, now + i * 0.1 + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.1 + 0.08);
        osc.connect(gain);
        gain.connect(masterGainRef.current!);
        osc.start(now + i * 0.1);
        osc.stop(now + i * 0.1 + 0.08);
      }
    } else if (type === 'victory') {
      [261, 329, 392, 523].forEach((freq, i) => {
        const osc = audioCtx.createOscillator();
        const gain = audioCtx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq, now + i * 0.2);
        gain.gain.setValueAtTime(0, now + i * 0.2);
        gain.gain.linearRampToValueAtTime(0.15, now + i * 0.2 + 0.05);
        gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.2 + 0.8);
        osc.connect(gain);
        gain.connect(masterGainRef.current!);
        osc.start(now + i * 0.2);
        osc.stop(now + i * 0.2 + 0.8);
      });
    } else if (type === 'explosion') {
      const duration = 1.5;
      const bufferSize = audioCtx.sampleRate * duration;
      const buffer = audioCtx.createBuffer(1, bufferSize, audioCtx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) data[i] = Math.random() * 2 - 1;
      const noise = audioCtx.createBufferSource();
      noise.buffer = buffer;
      const filter = audioCtx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(800, now);
      filter.frequency.exponentialRampToValueAtTime(10, now + duration);
      const noiseGain = audioCtx.createGain();
      noiseGain.gain.setValueAtTime(0, now);
      noiseGain.gain.linearRampToValueAtTime(0.3, now + 0.01);
      noiseGain.gain.exponentialRampToValueAtTime(0.001, now + duration);
      noise.connect(filter);
      filter.connect(noiseGain);
      noiseGain.connect(masterGainRef.current!);
      noise.start(now);
      noise.stop(now + duration);
    }
  }, [isSoundEnabled, initAudioContext]);

  useEffect(() => {
      return () => {
          stopMusic();
      }
  }, [stopMusic]);

  return (
    <SoundContext.Provider value={{ isSoundEnabled, volume, setVolume, toggleSound, playSound, playBattleSFX, playCoinSFX, playJokerSFX, playAnnouncerVoice, playBattleStartVoice, playRouletteSpin, playWindSFX, startMusic, stopMusic, playMusicFile }}>
      {children}
    </SoundContext.Provider>
  );
};
