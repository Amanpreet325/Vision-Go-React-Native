import * as Speech from 'expo-speech';
import * as Haptics from 'expo-haptics';
import { AudioAlert, Priority } from '../types/detection.types';
import { getCooldownDuration } from '../utils/priorities';

class AudioService {
  private cooldownMap: Map<string, number> = new Map(); // cooldownKey -> timestamp
  private isSpeaking: boolean = false;
  private audioQueue: AudioAlert[] = [];
  private volume: number = 1.0;
  private speechRate: number = 1.0;
  private baseCooldown: number = 3; // seconds
  private enableHaptics: boolean = true;

  /**
   * Configure audio settings
   */
  configure(settings: {
    volume?: number;
    speechRate?: number;
    baseCooldown?: number;
    enableHaptics?: boolean;
  }): void {
    if (settings.volume !== undefined) this.volume = settings.volume;
    if (settings.speechRate !== undefined) this.speechRate = settings.speechRate;
    if (settings.baseCooldown !== undefined) this.baseCooldown = settings.baseCooldown;
    if (settings.enableHaptics !== undefined) this.enableHaptics = settings.enableHaptics;
  }

  /**
   * Check if a message is in cooldown period
   */
  private isInCooldown(cooldownKey: string, priority: Priority): boolean {
    const lastAnnouncement = this.cooldownMap.get(cooldownKey);
    if (!lastAnnouncement) return false;

    const cooldownDuration = getCooldownDuration(priority, this.baseCooldown) * 1000; // Convert to ms
    const timeSinceLastAnnouncement = Date.now() - lastAnnouncement;

    return timeSinceLastAnnouncement < cooldownDuration;
  }

  /**
   * Add message to cooldown tracking
   */
  private addToCooldown(cooldownKey: string): void {
    this.cooldownMap.set(cooldownKey, Date.now());

    // Clean up old entries (older than 1 minute)
    const oneMinuteAgo = Date.now() - 60000;
    for (const [key, timestamp] of this.cooldownMap.entries()) {
      if (timestamp < oneMinuteAgo) {
        this.cooldownMap.delete(key);
      }
    }
  }

  /**
   * Generate a unique cooldown key for an alert
   * e.g., "car_LEFT_CLOSE" to prevent repeated alerts for same situation
   */
  private generateCooldownKey(className: string, direction: string, distance: string): string {
    return `${className}_${direction}_${distance}`;
  }

  /**
   * Trigger haptic feedback based on priority
   */
  private async triggerHaptic(priority: Priority): Promise<void> {
    if (!this.enableHaptics) return;

    try {
      switch (priority) {
        case Priority.HIGH:
          await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
          // Double vibration for high priority
          setTimeout(() => {
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
          }, 150);
          break;
        case Priority.MEDIUM:
          await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
          break;
        case Priority.LOW:
          await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
          break;
      }
    } catch (error) {
      console.error('Haptic feedback error:', error);
    }
  }

  /**
   * Speak a message using TTS
   */
  private async speakMessage(message: string, priority: Priority): Promise<void> {
    if (!message || message.trim().length === 0) return;

    // Trigger haptic feedback
    await this.triggerHaptic(priority);

    // Configure speech options based on priority
    const options: Speech.SpeechOptions = {
      language: 'en-US',
      pitch: priority === Priority.HIGH ? 1.1 : 1.0, // Slightly higher pitch for urgent messages
      rate: this.speechRate * (priority === Priority.HIGH ? 1.1 : 1.0), // Faster for urgent
      volume: this.volume,
      onDone: () => {
        this.isSpeaking = false;
        this.processQueue(); // Process next message in queue
      },
      onError: (error) => {
        console.error('Speech error:', error);
        this.isSpeaking = false;
        this.processQueue();
      },
    };

    this.isSpeaking = true;
    Speech.speak(message, options);
  }

  /**
   * Add alert to queue with priority sorting
   */
  async announceAlert(
    message: string,
    className: string,
    priority: Priority,
    direction: string,
    distance: string
  ): Promise<void> {
    if (!message || message.trim().length === 0) return;

    const cooldownKey = this.generateCooldownKey(className, direction, distance);

    // Check cooldown
    if (this.isInCooldown(cooldownKey, priority)) {
      console.log(`Skipping announcement (cooldown): ${message}`);
      return;
    }

    const alert: AudioAlert = {
      message,
      priority,
      timestamp: Date.now(),
      className,
      cooldownKey,
    };

    // Add to queue
    this.audioQueue.push(alert);

    // Sort queue by priority (high to low)
    this.audioQueue.sort((a, b) => {
      if (a.priority === b.priority) {
        return a.timestamp - b.timestamp; // FIFO for same priority
      }
      const priorityOrder = { HIGH: 3, MEDIUM: 2, LOW: 1 };
      return priorityOrder[b.priority] - priorityOrder[a.priority];
    });

    // Mark as announced for cooldown
    this.addToCooldown(cooldownKey);

    // Start processing if not already speaking
    if (!this.isSpeaking) {
      this.processQueue();
    }
  }

  /**
   * Process the audio queue
   */
  private processQueue(): void {
    if (this.isSpeaking || this.audioQueue.length === 0) return;

    // Get next alert
    const alert = this.audioQueue.shift();
    if (!alert) return;

    // Speak it
    this.speakMessage(alert.message, alert.priority);
  }

  /**
   * Stop all audio playback
   */
  async stop(): Promise<void> {
    try {
      await Speech.stop();
      this.isSpeaking = false;
      this.audioQueue = [];
    } catch (error) {
      console.error('Error stopping speech:', error);
    }
  }

  /**
   * Clear the audio queue
   */
  clearQueue(): void {
    this.audioQueue = [];
  }

  /**
   * Get queue status
   */
  getStatus(): { isSpeaking: boolean; queueLength: number } {
    return {
      isSpeaking: this.isSpeaking,
      queueLength: this.audioQueue.length,
    };
  }

  /**
   * Reset cooldown tracking (useful when detection restarts)
   */
  resetCooldowns(): void {
    this.cooldownMap.clear();
  }

  /**
   * Speak a simple message immediately (for UI feedback, settings changes, etc.)
   */
  async speakImmediate(message: string): Promise<void> {
    if (!message) return;

    const options: Speech.SpeechOptions = {
      language: 'en-US',
      pitch: 1.0,
      rate: this.speechRate,
      volume: this.volume,
    };

    await Speech.speak(message, options);
  }

  /**
   * Check if speech is available on the device
   */
  async isSpeechAvailable(): Promise<boolean> {
    try {
      const voices = await Speech.getAvailableVoicesAsync();
      return voices.length > 0;
    } catch {
      return false;
    }
  }

  /**
   * Announce multiple detections at once
   * Groups by priority and announces in order
   */
  async announceDetections(detections: import('../types/detection.types').Detection[]): Promise<void> {
    if (!detections || detections.length === 0) return;

    // Sort by priority and announce each one
    const sortedDetections = [...detections].sort((a, b) => {
      const priorityOrder = { HIGH: 3, MEDIUM: 2, LOW: 1 };
      return priorityOrder[b.priority] - priorityOrder[a.priority];
    });

    for (const detection of sortedDetections) {
      const { className, direction, distanceLevel, priority } = detection;
      const message = `${className} ${direction.toLowerCase()} ${distanceLevel.toLowerCase().replace('_', ' ')}`;
      
      await this.announceAlert(
        message,
        className,
        priority,
        direction,
        distanceLevel
      );
    }
  }
}

export default new AudioService();
