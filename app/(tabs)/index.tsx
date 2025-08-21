import React from 'react';
import { StyleSheet } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import Dashboard from '@/components/Dashboard';

export default function TabOneScreen() {
  const navigation = useNavigation();

  return (
    <Dashboard navigation={navigation} />
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
});
