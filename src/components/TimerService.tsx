'use client';

import { useEffect } from 'react';
import { useStore } from '../store';

export function TimerService() {
  const { isRunning, timeLeft, mode, config, setTimeLeft, completeSession, soundEnabled, dispatchWorldEvent } = useStore();
  
  useEffect(() => {
    let interval: NodeJS.Timeout;
    
    if (isRunning && timeLeft > 0) {
      interval = setInterval(() => {
        setTimeLeft(timeLeft - 1);
      }, 1000);
    } else if (isRunning && timeLeft === 0) {
      // Trigger cinematic stinger
      if (soundEnabled) {
        if (mode === 'pomodoro') {
          dispatchWorldEvent('STINGER_FOCUS_COMPLETE');
        } else {
          dispatchWorldEvent('STINGER_BREAK_COMPLETE');
        }
      }
      
      // Determine duration passed
      const durationPassed = mode === 'pomodoro' ? config.pomodoro : (mode === 'shortBreak' ? config.shortBreak : config.longBreak);
      completeSession(durationPassed);
    }
    
    return () => clearInterval(interval);
  }, [isRunning, timeLeft, mode, config, setTimeLeft, completeSession, soundEnabled, dispatchWorldEvent]);

  return null;
}

