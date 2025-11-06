import { AudioAlert, Priority } from '../../types/detection.types';

/**
 * Priority queue for managing audio alerts
 * Ensures high-priority alerts are spoken first
 */
export class PriorityQueue {
  private queue: AudioAlert[] = [];

  /**
   * Add an alert to the queue
   */
  enqueue(alert: AudioAlert): void {
    this.queue.push(alert);
    this.sort();
  }

  /**
   * Remove and return the highest priority alert
   */
  dequeue(): AudioAlert | undefined {
    return this.queue.shift();
  }

  /**
   * Get the next alert without removing it
   */
  peek(): AudioAlert | undefined {
    return this.queue[0];
  }

  /**
   * Check if queue is empty
   */
  isEmpty(): boolean {
    return this.queue.length === 0;
  }

  /**
   * Get queue size
   */
  size(): number {
    return this.queue.length;
  }

  /**
   * Clear all alerts
   */
  clear(): void {
    this.queue = [];
  }

  /**
   * Sort queue by priority and timestamp
   */
  private sort(): void {
    this.queue.sort((a, b) => {
      // First by priority
      const priorityOrder: Record<Priority, number> = {
        [Priority.HIGH]: 3,
        [Priority.MEDIUM]: 2,
        [Priority.LOW]: 1,
      };

      const priorityDiff = priorityOrder[b.priority] - priorityOrder[a.priority];
      if (priorityDiff !== 0) {
        return priorityDiff;
      }

      // Then by timestamp (FIFO for same priority)
      return a.timestamp - b.timestamp;
    });
  }

  /**
   * Get all alerts (for debugging/display)
   */
  getAll(): AudioAlert[] {
    return [...this.queue];
  }

  /**
   * Remove alerts by cooldown key
   */
  removeByCooldownKey(cooldownKey: string): void {
    this.queue = this.queue.filter(alert => alert.cooldownKey !== cooldownKey);
  }
}
