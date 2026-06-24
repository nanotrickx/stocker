'use client';

import { useState, useEffect, useCallback } from 'react';

export type NotifPermission = 'granted' | 'denied' | 'default' | 'unsupported';

const STORAGE_KEY = 'stocker-desktop-notif-enabled';

export function useDesktopNotifications() {
  const [permission, setPermission] = useState<NotifPermission>('default');
  const [enabled, setEnabled] = useState(false);

  // Hydrate on mount
  useEffect(() => {
    if (typeof window === 'undefined' || !('Notification' in window)) {
      setPermission('unsupported');
      return;
    }
    const saved = localStorage.getItem(STORAGE_KEY);
    const currentPerm = Notification.permission as NotifPermission;
    setPermission(currentPerm);
    // Only enable if previously opted-in AND browser still grants
    setEnabled(saved === 'true' && currentPerm === 'granted');
  }, []);

  /**
   * Request browser permission then persist opt-in.
   * Calling this when already granted just sets enabled=true.
   */
  const requestAndEnable = useCallback(async () => {
    if (typeof window === 'undefined' || !('Notification' in window)) return;

    if (Notification.permission === 'granted') {
      setEnabled(true);
      localStorage.setItem(STORAGE_KEY, 'true');
      setPermission('granted');
      return;
    }

    const result = await Notification.requestPermission();
    setPermission(result as NotifPermission);
    if (result === 'granted') {
      setEnabled(true);
      localStorage.setItem(STORAGE_KEY, 'true');
    }
  }, []);

  /** Disable – does NOT revoke browser permission (can't do that programmatically). */
  const disable = useCallback(() => {
    setEnabled(false);
    localStorage.setItem(STORAGE_KEY, 'false');
  }, []);

  /** Toggle helper for UI switches */
  const toggle = useCallback(() => {
    if (enabled) {
      disable();
    } else {
      requestAndEnable();
    }
  }, [enabled, disable, requestAndEnable]);

  /**
   * Fire a desktop notification when the feature is enabled + permission granted.
   */
  const notify = useCallback(
    (
      title: string,
      options?: {
        body?: string;
        icon?: string;
        tag?: string;
        badge?: string;
      }
    ) => {
      if (!enabled || permission !== 'granted') return;
      try {
        const n = new Notification(title, {
          body: options?.body,
          icon: options?.icon ?? '/favicon.ico',
          tag: options?.tag,
          badge: options?.badge,
          silent: false,
        });
        // Auto-close after 6 seconds
        setTimeout(() => n.close(), 6000);
      } catch (e) {
        console.warn('[Stocker] Desktop notification failed:', e);
      }
    },
    [enabled, permission]
  );

  return { permission, enabled, toggle, requestAndEnable, disable, notify };
}
