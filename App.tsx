import React from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createStackNavigator } from '@react-navigation/stack';
import { StatusBar } from 'expo-status-bar';
import { View, ActivityIndicator } from 'react-native';
import { useAuth } from './src/hooks/useAuth';
import { AuthContainer } from './src/components/auth/AuthContainer';
import { CustomerDashboard } from './src/components/customer/Dashboard';
import { AdminDashboard } from './src/components/admin/Dashboard';
import { SalesMetrics } from './src/components/admin/SalesMetrics'; 

const Stack = createStackNavigator();

const LoadingScreen = () => (
  <View
    style={{
      flex: 1,
      justifyContent: 'center',
      alignItems: 'center',
      backgroundColor: '#f9fafb',
    }}
  >
    <ActivityIndicator size="large" color="#2563eb" />
  </View>
);

export default function App() {
  const { user, authUser, loading, refreshUserData } = useAuth();

  console.log(
    'App render - loading:',
    loading,
    'user:',
    !!user,
    'authUser:',
    !!authUser
  );

  if (loading) {
    return <LoadingScreen />;
  }

  return (
    <NavigationContainer>
      <StatusBar style="light" backgroundColor="#2563eb" />
      <Stack.Navigator screenOptions={{ headerShown: false }}>
        {!user || !authUser ? (
          <Stack.Screen name="Auth" component={AuthContainer} />
        ) : authUser.user.role === 'admin' ? (
          <>
            <Stack.Screen name="AdminDashboard">
              {(props) => (
                <AdminDashboard
                  {...props}
                  authUser={authUser}
                  onUserDataUpdate={refreshUserData}
                />
              )}
            </Stack.Screen>
            <Stack.Screen name="SalesMetrics" component={SalesMetrics} /> 
            {/* 👆 new screen only visible in admin branch */}
          </>
        ) : (
          <Stack.Screen name="CustomerDashboard">
            {(props) => (
              <CustomerDashboard
                {...props}
                authUser={authUser}
                onUserDataUpdate={refreshUserData}
              />
            )}
          </Stack.Screen>
        )}
      </Stack.Navigator>
    </NavigationContainer>
  );
}
