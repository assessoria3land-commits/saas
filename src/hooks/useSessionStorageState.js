
import { useState, useEffect } from 'react';

/**
 * A hook that works like useState but persists the value to sessionStorage.
 * @param {string} key - The key to store the value under in sessionStorage.
 * @param {any} defaultValue - The initial value to use if no value is found in storage.
 * @returns {[any, Function]} - A tuple containing the stored value and a setter function.
 */
export function useSessionStorageState(key, defaultValue) {
  // Lazy initialization to read from storage only once
  const [state, setState] = useState(() => {
    // Check for window to support static generation/SSR safety
    if (typeof window === 'undefined') {
      return defaultValue;
    }
    try {
      const storedValue = window.sessionStorage.getItem(key);
      if (storedValue !== null) {
        return JSON.parse(storedValue);
      }
    } catch (error) {
      console.warn(`Error reading sessionStorage key "${key}":`, error);
    }
    return defaultValue;
  });

  // Use useEffect to update sessionStorage whenever state changes
  useEffect(() => {
    if (typeof window !== 'undefined') {
      try {
        if (state === undefined) {
           window.sessionStorage.removeItem(key);
        } else {
           window.sessionStorage.setItem(key, JSON.stringify(state));
        }
      } catch (error) {
        console.warn(`Error writing sessionStorage key "${key}":`, error);
      }
    }
  }, [key, state]);

  return [state, setState];
}
