import { useEffect, useRef } from 'react';
import { View, Animated, StyleSheet } from 'react-native';
import { colors, radius } from '@parentassist/config';

export function SkeletonFlowCard() {
  const opacity = useRef(new Animated.Value(0.5)).current;

  useEffect(() => {
    const pulse = Animated.loop(
      Animated.sequence([
        Animated.timing(opacity, { toValue: 1, duration: 700, useNativeDriver: true }),
        Animated.timing(opacity, { toValue: 0.5, duration: 700, useNativeDriver: true }),
      ]),
    );
    pulse.start();
    return () => pulse.stop();
  }, [opacity]);

  return (
    <Animated.View style={[styles.card, { opacity }]}>
      <View style={styles.labelBar} />
      <View style={styles.titleBar} />
      <View style={styles.hintBar} />
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  card: {
    height: 130,
    borderRadius: radius['2xl'],
    backgroundColor: colors.borderChip,
    paddingHorizontal: 16,
    paddingVertical: 12,
    justifyContent: 'flex-end',
    gap: 8,
  },
  labelBar: {
    width: 64,
    height: 10,
    borderRadius: radius.sm,
    backgroundColor: colors.borderDefault,
    position: 'absolute',
    top: 12,
    left: 16,
  },
  titleBar: {
    width: '60%',
    height: 16,
    borderRadius: radius.sm,
    backgroundColor: colors.borderDefault,
  },
  hintBar: {
    width: '40%',
    height: 11,
    borderRadius: radius.sm,
    backgroundColor: colors.borderDefault,
  },
});
