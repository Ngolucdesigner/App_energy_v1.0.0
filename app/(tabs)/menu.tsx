import React from 'react';
import { StyleSheet, View, ScrollView } from 'react-native';
import { List, Card, Title } from 'react-native-paper';
import { useRouter } from 'expo-router';

export default function MenuScreen() {
  const router = useRouter();

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <Card style={styles.card}>
        <Card.Content>
          <Title style={styles.title}>Menu</Title>
          <List.Section>
            <List.Item
              title="Dashboard"
              description="Realtime monitoring overview"
              left={(props) => <List.Icon {...props} icon="view-dashboard" />}
              onPress={() => router.push('/(tabs)')}
            />
            <List.Item
              title="MQTT Config"
              description="Broker settings & connection"
              left={(props) => <List.Icon {...props} icon="server" />}
              onPress={() => router.push('/mqtt-config')}
            />
            <List.Item
              title="Energy History"
              description="Daily and monthly energy data"
              left={(props) => <List.Icon {...props} icon="chart-line" />}
              onPress={() => router.push('/energy-history')}
            />
            <List.Item
              title="Settings"
              description="App preferences"
              left={(props) => <List.Icon {...props} icon="cog" />}
              onPress={() => router.push('/settings')}
            />
            <List.Item
              title="Demo"
              description="Components showcase"
              left={(props) => <List.Icon {...props} icon="play-circle" />}
              onPress={() => router.push('/demo')}
            />
            <List.Item
              title="About"
              description="App information"
              left={(props) => <List.Icon {...props} icon="information" />}
              onPress={() => router.push('/about')}
            />
          </List.Section>
        </Card.Content>
      </Card>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  content: {
    padding: 16,
  },
  card: {
    backgroundColor: '#fff',
  },
  title: {
    marginBottom: 8,
  },
});


