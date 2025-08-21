import React, { useEffect, useState } from 'react';
import { StyleSheet, View, FlatList, RefreshControl } from 'react-native';
import { Card, List, Button } from 'react-native-paper';
import NotificationStore, { AppNotification } from '@/services/NotificationStore';

export default function NotificationsScreen() {
  const [items, setItems] = useState<AppNotification[]>([]);
  const [refreshing, setRefreshing] = useState(false);

  const load = async () => {
    setItems(await NotificationStore.getAll());
  };

  useEffect(() => {
    load();
    const sub = (list: AppNotification[]) => setItems(list);
    NotificationStore.subscribe(sub);
    return () => NotificationStore.unsubscribe(sub);
  }, []);

  return (
    <View style={styles.container}>
      <FlatList
        data={items}
        keyExtractor={(item) => item.id}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={load} />}
        ListHeaderComponent={
          <View style={styles.headerRow}>
            <Button mode="outlined" onPress={load}>Refresh</Button>
            <Button mode="outlined" onPress={() => NotificationStore.clear()}>Clear All</Button>
          </View>
        }
        renderItem={({ item }) => (
          <Card style={styles.card}>
            <Card.Content>
              <List.Item
                title={item.title}
                description={new Date(item.timestamp).toLocaleString() + '\n' + item.body}
                left={(props) => <List.Icon {...props} icon={item.type === 'alert' ? 'alert' : 'information-outline'} />}
              />
            </Card.Content>
          </Card>
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 16,
  },
  card: {
    marginBottom: 12,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
});


