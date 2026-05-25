import { useState, useEffect } from 'react';

const STORAGE_KEY = 'neofocus_hide_intro';

export function useFirstLaunch() {
  const [shouldShow, setShouldShow] = useState(false);
  const [initialized, setInitialized] = useState(false);

  useEffect(() => {
    const hidden = localStorage.getItem(STORAGE_KEY);
    if (!hidden) {
      setShouldShow(true);
    }
    setInitialized(true);
  }, []);

  const hidePermanently = () => {
    localStorage.setItem(STORAGE_KEY, 'true');
    setShouldShow(false);
  };

  const dismiss = () => {
    setShouldShow(false);
  };

  return { shouldShow, dismiss, hidePermanently, initialized };
}
