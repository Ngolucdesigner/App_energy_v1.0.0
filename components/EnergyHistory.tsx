import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Dimensions,
  Alert,
} from "react-native";
import {
  Card,
  Title,
  Paragraph,
  Button,
  TextInput as PaperTextInput,
} from "react-native-paper";
import { LineChart, BarChart } from "react-native-chart-kit";
import IoTDataService from "../services/IoTDataService";

interface EnergyHistoryProps {
  navigation: any;
}

const EnergyHistory: React.FC<EnergyHistoryProps> = ({ navigation }) => {
  const [energyHistory, setEnergyHistory] = useState<any>(null);
  const [filteredHistory, setFilteredHistory] = useState<any>(null);
  const [filterMin, setFilterMin] = useState("");
  const [filterMax, setFilterMax] = useState("");
  const [activeChart, setActiveChart] = useState<"daily" | "monthly">("daily");

  useEffect(() => {
    loadEnergyHistory();

    // Subscribe to energy data updates
    IoTDataService.subscribe("energy", loadEnergyHistory);

    return () => {
      IoTDataService.unsubscribe("energy", loadEnergyHistory);
    };
  }, []);

  const loadEnergyHistory = () => {
    const history = IoTDataService.getEnergyHistory();
    setEnergyHistory(history);
    applyFilter(history);
  };

  const applyFilter = (history: any) => {
    if (!history) return;

    const minKwh = filterMin ? parseFloat(filterMin) : undefined;
    const maxKwh = filterMax ? parseFloat(filterMax) : undefined;

    if (minKwh !== undefined || maxKwh !== undefined) {
      const filtered = IoTDataService.filterEnergyData(minKwh, maxKwh);
      setFilteredHistory(filtered);
    } else {
      setFilteredHistory(history);
    }
  };

  const handleFilterChange = () => {
    if (energyHistory) {
      applyFilter(energyHistory);
    }
  };

  const clearFilter = () => {
    setFilterMin("");
    setFilterMax("");
    if (energyHistory) {
      setFilteredHistory(energyHistory);
    }
  };

  const exportCSV = () => {
    try {
      const csv = IoTDataService.exportEnergyDataCSV();

      // For web, create download link
      if (typeof window !== "undefined" && 'Blob' in globalThis) {
        const blob = new Blob([csv], { type: "text/csv" });
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = "energy_data.csv";
        a.click();
        window.URL.revokeObjectURL(url);
      } else {
        // For mobile, show alert with data
        Alert.alert("CSV Data", "Copy this data to a .csv file:\n\n" + csv);
      }
    } catch (error) {
      console.error("Failed to export CSV:", error);
      Alert.alert("Error", "Failed to export data");
    }
  };

  const clearData = () => {
    Alert.alert(
      "Clear All Data",
      "Are you sure you want to clear all energy history data? This action cannot be undone.",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Clear",
          style: "destructive",
          onPress: async () => {
            try {
              await IoTDataService.clearAllData();
              loadEnergyHistory();
              Alert.alert("Success", "All energy data cleared");
            } catch (error) {
              console.error("Failed to clear data:", error);
              Alert.alert("Error", "Failed to clear data");
            }
          },
        },
      ]
    );
  };

  const resetCounters = () => {
    Alert.alert(
      "Reset Counters",
      "Are you sure you want to reset today and this month energy counters?",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Reset",
          onPress: () => {
            IoTDataService.resetEnergyCounters();
            loadEnergyHistory();
            Alert.alert("Success", "Energy counters reset");
          },
        },
      ]
    );
  };

  const prepareChartData = (data: any[], type: "daily" | "monthly") => {
    if (!data || data.length === 0) {
      return {
        labels: [],
        datasets: [{ data: [] }],
      };
    }

    const labels = data.map((item) =>
      type === "daily" ? item.date : item.month
    );
    const values = data.map((item) => item.kwh);

    return {
      labels: labels.slice(-10), // Show last 10 items
      datasets: [
        {
          data: values.slice(-10),
          color: (opacity = 1) => `rgba(59, 130, 246, ${opacity})`,
          strokeWidth: 2,
        },
      ],
    };
  };

  const chartConfig = {
    backgroundColor: "#ffffff",
    backgroundGradientFrom: "#ffffff",
    backgroundGradientTo: "#ffffff",
    decimalPlaces: 3,
    color: (opacity = 1) => `rgba(59, 130, 246, ${opacity})`,
    labelColor: (opacity = 1) => `rgba(0, 0, 0, ${opacity})`,
    style: {
      borderRadius: 16,
    },
    propsForDots: {
      r: "6",
      strokeWidth: "2",
      stroke: "#59a6ff",
    },
  };

  const barChartConfig = {
    ...chartConfig,
    barPercentage: 0.7,
    decimalPlaces: 3,
  };

  if (!energyHistory) {
    return (
      <View style={styles.container}>
        <Text style={styles.loadingText}>Loading energy data...</Text>
      </View>
    );
  }

  return (
    <ScrollView style={styles.container}>
      <Card style={styles.card}>
        <Card.Content>
          <Title>Energy Consumption History</Title>
          <Paragraph>
            Monitor daily and monthly energy consumption patterns.
          </Paragraph>
        </Card.Content>
      </Card>

      {/* Summary */}
      <Card style={styles.card}>
        <Card.Content>
          <Title>Current Period</Title>
          <View style={styles.summaryGrid}>
            <View style={styles.summaryItem}>
              <Text style={styles.summaryLabel}>Today</Text>
              <Text style={styles.summaryValue}>
                {energyHistory.today.toFixed(3)} kWh
              </Text>
            </View>
            <View style={styles.summaryItem}>
              <Text style={styles.summaryLabel}>This Month</Text>
              <Text style={styles.summaryValue}>
                {energyHistory.thisMonth.toFixed(3)} kWh
              </Text>
            </View>
          </View>
        </Card.Content>
      </Card>

      {/* Filter Controls */}
      <Card style={styles.card}>
        <Card.Content>
          <Title>Data Filter</Title>
          <View style={styles.filterRow}>
            <View style={styles.filterInput}>
              <Text style={styles.filterLabel}>Min (kWh)</Text>
              <PaperTextInput
                mode="outlined"
                value={filterMin}
                onChangeText={setFilterMin}
                placeholder="0"
                keyboardType="numeric"
                style={styles.input}
              />
            </View>
            <View style={styles.filterInput}>
              <Text style={styles.filterLabel}>Max (kWh)</Text>
              <PaperTextInput
                mode="outlined"
                value={filterMax}
                onChangeText={setFilterMax}
                placeholder="∞"
                keyboardType="numeric"
                style={styles.input}
              />
            </View>
          </View>
          <View style={styles.filterButtons}>
            <Button
              mode="outlined"
              onPress={handleFilterChange}
              style={styles.filterButton}
            >
              Apply Filter
            </Button>
            <Button
              mode="outlined"
              onPress={clearFilter}
              style={styles.filterButton}
            >
              Clear Filter
            </Button>
          </View>
        </Card.Content>
      </Card>

      {/* Chart Tabs */}
      <Card style={styles.card}>
        <Card.Content>
          <View style={styles.tabRow}>
            <Button
              mode={activeChart === "daily" ? "contained" : "outlined"}
              onPress={() => setActiveChart("daily")}
              style={styles.tabButton}
            >
              Daily
            </Button>
            <Button
              mode={activeChart === "monthly" ? "contained" : "outlined"}
              onPress={() => setActiveChart("monthly")}
              style={styles.tabButton}
            >
              Monthly
            </Button>
          </View>

          {activeChart === "daily" && (
            <View>
              <Title style={styles.chartTitle}>Daily Energy Consumption</Title>
              {filteredHistory?.daily && filteredHistory.daily.length > 0 ? (
                <BarChart
                  data={prepareChartData(filteredHistory.daily, "daily")}
                  width={Dimensions.get("window").width - 64}
                  height={220}
                  yAxisLabel="kWh "
                  yAxisSuffix=""
                  chartConfig={barChartConfig}
                  style={styles.chart}
                  showBarTops
                  showValuesOnTopOfBars
                />
              ) : (
                <Text style={styles.noDataText}>No daily data available</Text>
              )}
            </View>
          )}

          {activeChart === "monthly" && (
            <View>
              <Title style={styles.chartTitle}>
                Monthly Energy Consumption
              </Title>
              {filteredHistory?.monthly &&
              filteredHistory.monthly.length > 0 ? (
                <BarChart
                  data={prepareChartData(filteredHistory.monthly, "monthly")}
                  width={Dimensions.get("window").width - 64}
                  height={220}
                  yAxisLabel="kWh "
                  yAxisSuffix=""
                  chartConfig={barChartConfig}
                  style={styles.chart}
                  showBarTops
                  showValuesOnTopOfBars
                />
              ) : (
                <Text style={styles.noDataText}>No monthly data available</Text>
              )}
            </View>
          )}
        </Card.Content>
      </Card>

      {/* Action Buttons */}
      <Card style={styles.card}>
        <Card.Content>
          <Title>Data Management</Title>
          <View style={styles.actionButtons}>
            <Button
              mode="contained"
              onPress={exportCSV}
              style={styles.actionButton}
            >
              Export CSV
            </Button>
            <Button
              mode="outlined"
              onPress={resetCounters}
              style={styles.actionButton}
            >
              Reset Counters
            </Button>
            <Button
              mode="outlined"
              onPress={clearData}
              style={styles.actionButton}
            >
              Clear All Data
            </Button>
          </View>
        </Card.Content>
      </Card>

      {/* Navigation */}
      <View style={styles.navigationRow}>
        <Button
          mode="contained"
          onPress={() => navigation.goBack()}
          style={styles.navButton}
        >
          Back
        </Button>
      </View>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#f5f5f5",
    padding: 16,
  },
  loadingText: {
    textAlign: "center",
    fontSize: 16,
    marginTop: 50,
    color: "#666",
  },
  card: {
    marginBottom: 16,
    backgroundColor: "#fff",
  },
  summaryGrid: {
    flexDirection: "row",
    justifyContent: "space-around",
    marginTop: 8,
  },
  summaryItem: {
    alignItems: "center",
  },
  summaryLabel: {
    fontSize: 12,
    color: "#666",
    marginBottom: 4,
  },
  summaryValue: {
    fontSize: 18,
    fontWeight: "bold",
    color: "#333",
  },
  filterRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginTop: 8,
  },
  filterInput: {
    flex: 1,
    marginHorizontal: 4,
  },
  filterLabel: {
    fontSize: 12,
    color: "#666",
    marginBottom: 4,
  },
  input: {
    backgroundColor: "#fff",
  },
  filterButtons: {
    flexDirection: "row",
    justifyContent: "space-around",
    marginTop: 16,
  },
  filterButton: {
    flex: 1,
    marginHorizontal: 4,
  },
  tabRow: {
    flexDirection: "row",
    marginBottom: 16,
  },
  tabButton: {
    flex: 1,
    marginHorizontal: 4,
  },
  chartTitle: {
    fontSize: 16,
    marginBottom: 16,
    textAlign: "center",
  },
  chart: {
    marginVertical: 8,
    borderRadius: 16,
  },
  noDataText: {
    textAlign: "center",
    fontSize: 14,
    color: "#666",
    marginTop: 50,
  },
  actionButtons: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-around",
    gap: 8,
  },
  actionButton: {
    flex: 1,
    minWidth: 100,
  },
  navigationRow: {
    marginTop: 16,
    marginBottom: 32,
  },
  navButton: {
    width: "100%",
  },
});

export default EnergyHistory;
