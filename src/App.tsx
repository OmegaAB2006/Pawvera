/*import React, { useState } from 'react';
import { SafeAreaView, StatusBar, StyleSheet } from 'react-native';
import { LoginScreen } from './screens/LandingHomeScreen';
import { CitizenHomeScreen } from './screens/citizen/CitizenHomeScreen';
import { NgoDashboardScreen } from './screens/ngo/NgoDashboardScreen';
import { pawveraTheme } from './theme/pawvera';
import { UserRole } from './types/app';


export default function App() {
  const [portal, setPortal] = useState<'auth' | 'citizen' | 'ngo'>('auth');
  const [role, setRole] = useState<UserRole>('citizen');

  const handleSelectPortal = (target: 'citizen' | 'ngo', chosenRole: UserRole) => {
    setRole(chosenRole);
    setPortal(target);
  };

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="dark-content" />

      {portal === 'auth' && <LoginScreen onSelectPortal={handleSelectPortal} />}
      {portal === 'citizen' && (
        <CitizenHomeScreen onSwitchPortal={() => setPortal('auth')} />
      )}
      {portal === 'ngo' && (
        <NgoDashboardScreen onSwitchPortal={() => setPortal('auth')} />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: pawveraTheme.colors.cream,
  },
});
*/