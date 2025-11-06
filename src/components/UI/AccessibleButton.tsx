import React from 'react';
import { TouchableOpacity, Text, StyleSheet, AccessibilityProps, ViewStyle, TextStyle } from 'react-native';
import * as Haptics from 'expo-haptics';

interface AccessibleButtonProps extends AccessibilityProps {
  onPress: () => void;
  title: string;
  variant?: 'primary' | 'secondary' | 'danger';
  size?: 'small' | 'medium' | 'large';
  disabled?: boolean;
  style?: ViewStyle;
  textStyle?: TextStyle;
  enableHaptics?: boolean;
}

/**
 * Fully accessible button component optimized for visually impaired users
 * Features:
 * - Large touch targets
 * - High contrast colors
 * - Screen reader support
 * - Haptic feedback
 */
export const AccessibleButton: React.FC<AccessibleButtonProps> = ({
  onPress,
  title,
  variant = 'primary',
  size = 'large',
  disabled = false,
  style,
  textStyle,
  enableHaptics = true,
  accessibilityLabel,
  accessibilityHint,
  ...accessibilityProps
}) => {
  const handlePress = async () => {
    if (disabled) return;

    // Haptic feedback
    if (enableHaptics) {
      await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    }

    onPress();
  };

  const buttonStyle = [
    styles.button,
    styles[`${size}Button`],
    styles[`${variant}Button`],
    disabled && styles.disabledButton,
    style,
  ];

  const labelStyle = [
    styles.text,
    styles[`${size}Text`],
    styles[`${variant}Text`],
    disabled && styles.disabledText,
    textStyle,
  ];

  return (
    <TouchableOpacity
      style={buttonStyle}
      onPress={handlePress}
      disabled={disabled}
      accessible={true}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel || title}
      accessibilityHint={accessibilityHint}
      accessibilityState={{ disabled }}
      {...accessibilityProps}
    >
      <Text style={labelStyle}>{title}</Text>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  button: {
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
  },
  
  // Size variants
  smallButton: {
    paddingVertical: 12,
    paddingHorizontal: 20,
    minHeight: 48,
  },
  mediumButton: {
    paddingVertical: 16,
    paddingHorizontal: 32,
    minHeight: 56,
  },
  largeButton: {
    paddingVertical: 20,
    paddingHorizontal: 40,
    minHeight: 64,
  },

  // Color variants
  primaryButton: {
    backgroundColor: '#007AFF',
    borderColor: '#0051D5',
  },
  secondaryButton: {
    backgroundColor: '#5856D6',
    borderColor: '#4139C8',
  },
  dangerButton: {
    backgroundColor: '#FF3B30',
    borderColor: '#D70015',
  },

  disabledButton: {
    backgroundColor: '#666',
    borderColor: '#444',
    opacity: 0.5,
  },

  // Text styles
  text: {
    fontWeight: '700',
    color: '#FFF',
    textAlign: 'center',
  },
  smallText: {
    fontSize: 16,
  },
  mediumText: {
    fontSize: 18,
  },
  largeText: {
    fontSize: 22,
  },

  primaryText: {
    color: '#FFF',
  },
  secondaryText: {
    color: '#FFF',
  },
  dangerText: {
    color: '#FFF',
  },

  disabledText: {
    color: '#CCC',
  },
});

export default AccessibleButton;
