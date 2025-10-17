// Este archivo se llama _layout.tsx (/tabs) y define el diseño principal de la aplicación, incluyendo la configuración de temas y la navegación entre pantallas.

import { HapticTab } from '@/components/haptic-tab';
import { IconSymbol } from '@/components/ui/icon-symbol';
import { Colors } from '@/constants/theme';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { Ionicons } from '@expo/vector-icons';
import { Tabs } from 'expo-router';
import React from 'react';
import { Platform } from 'react-native';

export default function TabLayout() {
  const colorScheme = useColorScheme();
  
  return (
    <Tabs
      screenOptions={{
        tabBarActiveTintColor: Colors[colorScheme ?? 'light'].tint,
        headerShown: false,
        tabBarButton: HapticTab,
        tabBarStyle:{
          backgroundColor: '#705efbff',
          position: 'absolute',
          borderTopWidth: 0,
          elevation: 0,
          paddingBottom: 8,
          height: 100,
        },
        // Animaciones según plataforma
        animation: Platform.OS === 'ios' ? 'shift' : 'fade',
      }}>
      <Tabs.Screen
        name="index"
        options={{
          title: 'Home',
          tabBarActiveTintColor: '#ffffffff',
          tabBarInactiveTintColor: '#ffffffff',
          tabBarIcon: ({ color }) => <IconSymbol size={28} name="house.fill" color={color} />,
        }}
      />
      <Tabs.Screen
        name="iaScreen"
        options={{
          title: 'IA',
          tabBarActiveTintColor: '#ffffffff',
          tabBarInactiveTintColor: '#ffffffff',
          tabBarIcon: ({ color }) => <Ionicons name="sparkles" size={28} color={color} />,
        }}
      />
    </Tabs>
  );
}