import { FontAwesome } from '@expo/vector-icons';
import { Tabs } from 'expo-router';
import { View } from 'react-native';

export default function TabLayout() {
  return (
    <Tabs 
      screenOptions={{ 
        tabBarActiveTintColor: '#2E86DE',
        tabBarInactiveTintColor: '#95a5a6',
        tabBarStyle: {
          backgroundColor: '#ffffff',
          borderTopWidth: 1,
          borderTopColor: '#ecf0f1',
          height: 60,
          paddingBottom: 5,
        },
        headerShown: false 
      }}
    >
      <Tabs.Screen 
        name="index" 
        options={{ 
          title: 'Home',
          tabBarIcon: ({ color, size }) => (
            <View style={{ paddingTop: 5 }}>
              <FontAwesome name="home" size={size} color={color} />
            </View>
          ) 
        }} 
      />
      
      <Tabs.Screen 
        name="wifi-connection" 
        options={{ 
          title: 'Connect',
          tabBarIcon: ({ color, size }) => (
            <View style={{ paddingTop: 5 }}>
              <FontAwesome name="wifi" size={size} color={color} />
            </View>
          )
        }} 
      />
      
      <Tabs.Screen 
        name="auto-clean" 
        options={{ 
          title: 'Auto Clean',
          tabBarIcon: ({ color, size }) => (
            <View style={{ paddingTop: 5 }}>
              <FontAwesome name="cogs" size={size} color={color} />
            </View>
          )
        }} 
      />
      
      <Tabs.Screen 
        name="manual-clean" 
        options={{ 
          title: 'Manual',
          tabBarIcon: ({ color, size }) => (
            <View style={{ paddingTop: 5 }}>
              <FontAwesome name="hand-paper-o" size={size} color={color} />
            </View>
          )
        }} 
      />
      
      <Tabs.Screen 
        name="settings" 
        options={{ 
          title: 'Settings',
          tabBarIcon: ({ color, size }) => (
            <View style={{ paddingTop: 5 }}>
              <FontAwesome name="gear" size={size} color={color} />
            </View>
          )
        }} 
      />
    </Tabs>
  );
}