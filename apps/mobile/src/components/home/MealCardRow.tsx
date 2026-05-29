import { useEffect, useRef } from 'react';
import { ScrollView, View, Animated, StyleSheet } from 'react-native';
import { space, shadows } from '@parentassist/config';
import { MealCard, type DishData } from './MealCard';
import { SkeletonCard } from './SkeletonCard';

interface MealCardRowProps {
  dishes: DishData[];
  count?: number;
  isLoading?: boolean;
  onCardPress?: (dish: DishData) => void;
}

export function MealCardRow({ dishes, count = 4, isLoading = false, onCardPress }: MealCardRowProps) {
  const fadeAnim = useRef(new Animated.Value(1)).current;
  const prevDishesRef = useRef<DishData[]>(dishes);

  useEffect(() => {
    if (prevDishesRef.current !== dishes && !isLoading) {
      prevDishesRef.current = dishes;
      fadeAnim.setValue(0);
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 220,
        useNativeDriver: true,
      }).start();
    }
  }, [dishes, isLoading, fadeAnim]);

  if (isLoading) {
    return (
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.scroll}
      >
        {Array.from({ length: count }).map((_, i) => (
          <View key={i} style={styles.cardWrap}>
            <SkeletonCard />
          </View>
        ))}
      </ScrollView>
    );
  }

  return (
    <Animated.View style={{ opacity: fadeAnim }}>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.scroll}
      >
        {dishes.map((dish) => (
          <View key={dish.name} style={styles.cardWrap}>
            <MealCard dish={dish} onPress={() => onCardPress?.(dish)} />
          </View>
        ))}
      </ScrollView>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  scroll: {
    paddingHorizontal: space.pagePad,
    gap: space.gap,
    paddingVertical: 4,
  },
  cardWrap: {
    ...shadows.card,
  },
});
