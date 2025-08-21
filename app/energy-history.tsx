import React from 'react';
import { StyleSheet } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import EnergyHistory from '@/components/EnergyHistory';

export default function EnergyHistoryScreen() {
  const navigation = useNavigation();

  return (
    <EnergyHistory navigation={navigation} />
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
}); 