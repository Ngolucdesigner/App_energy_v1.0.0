import React from 'react';
import { StyleSheet } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import Settings from '@/components/Settings';

export default function SettingsScreen() {
  const navigation = useNavigation();

  return (
    <Settings navigation={navigation} />
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
}); 