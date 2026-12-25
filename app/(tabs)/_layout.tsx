import { Tabs } from 'expo-router';
import React from 'react';

import { NeonWaveTabBar } from '@/components/NeonWaveTabBar';

export default function TabsLayout() {
  return (
    <Tabs
      initialRouteName="index"
      tabBar={(props) => <NeonWaveTabBar {...props} />}
      screenOptions={{
        headerShown: false,
        animation: 'fade',
      }}
    >
      <Tabs.Screen name="tasks" options={{ title: 'Tugas' }} />
      <Tabs.Screen name="budget" options={{ title: 'Anggaran' }} />
      <Tabs.Screen name="index" options={{ title: 'Beranda' }} />
      <Tabs.Screen name="vendors" options={{ title: 'Vendor' }} />
      <Tabs.Screen name="profile" options={{ title: 'Profil' }} />
    </Tabs>
  );
}
