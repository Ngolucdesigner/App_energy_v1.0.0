import React from 'react';
import { StyleSheet } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import MQTTConfig from '@/components/MQTTConfig';

export default function MQTTConfigScreen() {
  const navigation = useNavigation();

  return (
    <MQTTConfig navigation={navigation} />
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
}); 