import { Tabs } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { Theme } from '../../constants/theme';

export default function TabsLayout() {
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarStyle: {
          backgroundColor: Theme.surface,
          borderTopColor: Theme.border,
          borderTopWidth: 1,
          height: 64,
          paddingBottom: 8,
          paddingTop: 6,
        },
        tabBarActiveTintColor: Theme.emerald,
        tabBarInactiveTintColor: Theme.textDim,
        tabBarLabelStyle: { fontSize: 11, fontWeight: '600' },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: 'Overview',
          tabBarIcon: ({ color, size }) => (
            <Ionicons name="grid" size={size - 1} color={String(color)} />
          ),
        }}
      />
      <Tabs.Screen
        name="transactions"
        options={{
          title: 'Transactions',
          tabBarIcon: ({ color, size }) => (
            <Ionicons name="swap-horizontal" size={size} color={String(color)} />
          ),
        }}
      />
      <Tabs.Screen
        name="emis"
        options={{
          title: 'EMIs',
          tabBarIcon: ({ color, size }) => (
            <Ionicons name="calendar" size={size - 1} color={String(color)} />
          ),
        }}
      />
      <Tabs.Screen
        name="reports"
        options={{
          title: 'Statements',
          tabBarIcon: ({ color, size }) => (
            <Ionicons name="document-text" size={size - 1} color={String(color)} />
          ),
        }}
      />
        <Tabs.Screen
          name="goals"
          options={{
            title: 'Goals',
            tabBarIcon: ({ color, size }) => (
              <Ionicons name="flag" size={size - 1} color={String(color)} />
            ),
          }}
      />
    </Tabs>
  );
}