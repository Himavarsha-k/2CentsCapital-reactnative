import React from 'react';
import { NavigationContainer, DefaultTheme, Theme } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { QueryClientProvider } from '@tanstack/react-query';
import { queryClient } from './src/query/client';
import WatchlistScreen from './src/screens/WatchlistScreen';
import OrderBookScreen from './src/screens/OrderBookScreen';

export type RootStackParamList = {
  Watchlist: undefined;
  OrderBook: { symbol: string };
};

const Stack = createNativeStackNavigator<RootStackParamList>();

const navTheme: Theme = {
  ...DefaultTheme,
  colors: {
    ...DefaultTheme.colors,
    background: '#0a0a0a',
    text: '#ffffff',
    primary: '#22c55e',
    card: '#111111',
    border: '#222222',
    notification: '#ef4444',
  },
};

export default function App() {
  return (
    <SafeAreaProvider>
      <QueryClientProvider client={queryClient}>
        <NavigationContainer theme={navTheme}>
          <Stack.Navigator initialRouteName="Watchlist">
            <Stack.Screen name="Watchlist" component={WatchlistScreen} options={{ title: 'Watchlist' }} />
            <Stack.Screen name="OrderBook" component={OrderBookScreen} options={({ route }) => ({ title: route.params.symbol + ' Order Book' })} />
          </Stack.Navigator>
        </NavigationContainer>
      </QueryClientProvider>
    </SafeAreaProvider>
  );
}
