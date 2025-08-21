import React from 'react';
import { StyleSheet, View, Text, Linking } from 'react-native';
import { Card, Title, Paragraph, Button, List } from 'react-native-paper';

export default function AboutScreen() {
  return (
    <View style={styles.container}>
      <Card style={styles.card}>
        <Card.Content>
          <Title style={styles.title}>About</Title>
          <Paragraph>ESP32 IoT Energy Monitor</Paragraph>
          <List.Item title="Version" description="1.0.0" left={(p) => <List.Icon {...p} icon="tag" />} />
          <List.Item title="Author" description="Anks Tech" left={(p) => <List.Icon {...p} icon="account" />} />
          <List.Item title="Year" description="2025" left={(p) => <List.Icon {...p} icon="calendar" />} />
        </Card.Content>
      </Card>
      <Button mode="outlined" onPress={() => Linking.openURL('https://ankstech.com')}>Website</Button>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 16,
    gap: 12,
  },
  card: {
    backgroundColor: '#fff',
  },
  title: {
    marginBottom: 8,
  },
});


