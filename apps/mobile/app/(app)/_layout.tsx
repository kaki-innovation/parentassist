import { Tabs } from 'expo-router';
import { Platform, View, StyleSheet } from 'react-native';
import { colors, fonts, fontSizes, radius } from '@parentassist/config';
import { Ionicons } from '@expo/vector-icons';
import { useUserProfile } from '../../src/hooks/useUserProfile';

type IconName = React.ComponentProps<typeof Ionicons>['name'];

interface TabConfig {
  name: string;
  title: string;
  icon: IconName;
  iconFocused: IconName;
}

const TABS: TabConfig[] = [
  { name: 'index',     title: 'Home',      icon: 'home-outline',      iconFocused: 'home' },
  { name: 'today',    title: 'Today',     icon: 'calendar-outline',  iconFocused: 'calendar' },
  { name: 'festivals', title: 'Festivals', icon: 'sparkles-outline',  iconFocused: 'sparkles' },
  { name: 'me',       title: 'Me',        icon: 'person-outline',    iconFocused: 'person' },
];

export default function AppLayout() {
  useUserProfile();

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.navActive,
        tabBarInactiveTintColor: colors.navInactive,
        tabBarStyle: {
          backgroundColor: colors.navBackground,
          borderTopWidth: 0,
          paddingTop: 7,
          paddingBottom: Platform.OS === 'ios' ? 20 : 5,
          height: Platform.OS === 'ios' ? 80 : 60,
          // Seamless shadow instead of border
          shadowColor: colors.textPrimary,
          shadowOffset: { width: 0, height: -1 },
          shadowOpacity: 0.04,
          shadowRadius: 4,
          elevation: 0,
        },
        tabBarLabelStyle: {
          fontFamily: fonts.bodyMed,
          fontSize: fontSizes.xs,
          marginTop: 2,
        },
      }}
    >
      {TABS.map((tab) => (
        <Tabs.Screen
          key={tab.name}
          name={tab.name}
          options={{
            title: tab.title,
            tabBarIcon: ({ focused, color, size }) => (
              <View style={styles.iconWrap}>
                {focused ? (
                  <View style={styles.activeDot} />
                ) : null}
                <Ionicons
                  name={focused ? tab.iconFocused : tab.icon}
                  size={size ?? 22}
                  color={color}
                />
              </View>
            ),
          }}
        />
      ))}
      <Tabs.Screen
        name="kids"
        options={{ href: null, title: 'Kids' }}
      />
      <Tabs.Screen
        name="voice"
        options={{ href: null, title: 'Voice', tabBarStyle: { display: 'none' } }}
      />
      <Tabs.Screen
        name="recipe-detail"
        options={{ href: null, title: 'Recipe', tabBarStyle: { display: 'none' } }}
      />
      <Tabs.Screen
        name="activity-detail"
        options={{ href: null, title: 'Activity', tabBarStyle: { display: 'none' } }}
      />
    </Tabs>
  );
}

const styles = StyleSheet.create({
  iconWrap: {
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
  },
  activeDot: {
    width: 4,
    height: 4,
    borderRadius: radius.full,
    backgroundColor: colors.navActiveDot,
    position: 'absolute',
    top: -6,
  },
});
