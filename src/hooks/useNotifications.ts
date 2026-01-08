import { useEffect, useRef } from 'react';
import { BuildStatus } from '@/lib/github';

export function useNotifications() {
  const permissionRef = useRef<NotificationPermission | null>(null);

  useEffect(() => {
    if ('Notification' in window) {
      permissionRef.current = Notification.permission;
      
      if (Notification.permission === 'default') {
        Notification.requestPermission().then((permission) => {
          permissionRef.current = permission;
        });
      }
    }
  }, []);

  const requestPermission = async (): Promise<boolean> => {
    if (!('Notification' in window)) {
      return false;
    }

    if (Notification.permission === 'granted') {
      return true;
    }

    if (Notification.permission === 'default') {
      const permission = await Notification.requestPermission();
      permissionRef.current = permission;
      return permission === 'granted';
    }

    return false;
  };

  const notify = (title: string, options?: NotificationOptions) => {
    if (!('Notification' in window) || Notification.permission !== 'granted') {
      return;
    }

    try {
      new Notification(title, {
        icon: '/github.svg',
        badge: '/github.svg',
        ...options,
      });
    } catch (error) {
      console.error('Error showing notification:', error);
    }
  };

  return { requestPermission, notify, hasPermission: permissionRef.current === 'granted' };
}

export function useBuildStatusNotifications(
  previousStatus: BuildStatus | null,
  currentStatus: BuildStatus | null,
  config: { owner: string; repo: string } | null = null
) {
  const { notify, requestPermission } = useNotifications();
  const previousStatusRef = useRef<BuildStatus | null>(null);

  useEffect(() => {
    // Update ref after checking for transitions
    if (previousStatusRef.current !== previousStatus) {
      previousStatusRef.current = previousStatus;
    }
  }, [previousStatus]);

  useEffect(() => {
    if (!previousStatusRef.current || !currentStatus) return;

    const repoName = config ? `${config.owner}/${config.repo}` : 'repository';

    // Check for transition from pending to failure
    if (
      (previousStatusRef.current === 'success' || previousStatusRef.current === 'pending') &&
      currentStatus === 'failure'
    ) {
      requestPermission().then((hasPermission) => {
        if (hasPermission) {
          notify('Build Failed', {
            body: `${repoName}: Your CI/CD pipeline has failed. Check the workflow for details.`,
            tag: 'build-failure',
            requireInteraction: false,
          });
        }
      });
    }

    // Check for transition from pending to success
    if (
      previousStatusRef.current === 'pending' &&
      currentStatus === 'success'
    ) {
      requestPermission().then((hasPermission) => {
        if (hasPermission) {
          notify('Build Succeeded', {
            body: `${repoName}: Your CI/CD pipeline completed successfully!`,
            tag: 'build-success',
            requireInteraction: false,
          });
        }
      });
    }

    previousStatusRef.current = currentStatus;
  }, [currentStatus, notify, requestPermission, config]);
}





