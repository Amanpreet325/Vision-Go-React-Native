import { Priority } from '../types/detection.types';

/**
 * Get numerical priority value for sorting
 */
export function getPriorityValue(priority: Priority): number {
  switch (priority) {
    case Priority.HIGH:
      return 3;
    case Priority.MEDIUM:
      return 2;
    case Priority.LOW:
      return 1;
    default:
      return 0;
  }
}

/**
 * Compare two priorities
 * Returns: -1 if p1 < p2, 0 if equal, 1 if p1 > p2
 */
export function comparePriority(p1: Priority, p2: Priority): number {
  const v1 = getPriorityValue(p1);
  const v2 = getPriorityValue(p2);
  
  if (v1 < v2) return -1;
  if (v1 > v2) return 1;
  return 0;
}

/**
 * Get cooldown duration based on priority (in seconds)
 */
export function getCooldownDuration(priority: Priority, baseCooldown: number): number {
  switch (priority) {
    case Priority.HIGH:
      return baseCooldown * 0.5;  // High priority: shorter cooldown (e.g., 1.5s)
    case Priority.MEDIUM:
      return baseCooldown;         // Medium: normal cooldown (e.g., 3s)
    case Priority.LOW:
      return baseCooldown * 2;     // Low: longer cooldown (e.g., 6s)
    default:
      return baseCooldown;
  }
}
