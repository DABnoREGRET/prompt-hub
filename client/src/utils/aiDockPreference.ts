export type AiDockPosition = 'right' | 'left' | 'bottom';

export const AI_DOCK_STORAGE_KEY = 'prompthub_ai_dock';
export const AI_DOCK_EVENT = 'prompthub:ai-dock-change';

export function getAiDockPreference(): AiDockPosition {
  if (typeof localStorage === 'undefined') return 'right';
  try {
    const saved = localStorage.getItem(AI_DOCK_STORAGE_KEY);
    if (saved === 'left' || saved === 'right' || saved === 'bottom') {
      return saved;
    }
  } catch {
    // Ignore storage access errors
  }
  return 'right';
}

export function setAiDockPreference(position: AiDockPosition): void {
  if (typeof localStorage !== 'undefined') {
    try {
      localStorage.setItem(AI_DOCK_STORAGE_KEY, position);
    } catch {
      // Ignore storage access errors
    }
  }
  if (typeof window !== 'undefined') {
    window.dispatchEvent(
      new CustomEvent<AiDockPosition>(AI_DOCK_EVENT, { detail: position }),
    );
  }
}
