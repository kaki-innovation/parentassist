import { useEffect, useRef } from 'react';
import { View, Animated, StyleSheet } from 'react-native';
import { spacing, radii } from '@parentassist/config';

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
    borderRadius: radii['2xl'],
    backgroundColor: '#EAE0D8',
    paddingHorizontal: spacing[4],
    paddingVertical: spacing[3],
    justifyContent: 'flex-end',
    gap: spacing[2],
  },
  labelBar: {
    width: 64,
    height: 10,
    borderRadius: radii.sm,
    backgroundColor: '#D4C4B8',
    position: 'absolute',
    top: spacing[3],
    left: spacing[4],
  },
  titleBar: {
    width: '60%',
    height: 16,
    borderRadius: radii.sm,
    backgroundColor: '#D4C4B8',
  },
  hintBar: {
    width: '40%',
    height: 11,
    borderRadius: radii.sm,
    backgroundColor: '#D4C4B8',
  },
});
