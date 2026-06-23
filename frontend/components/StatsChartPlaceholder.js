import React from 'react';
import { View, Text, StyleSheet, Dimensions } from 'react-native';
import { LineChart } from 'react-native-chart-kit';
import { COLORS, RADIUS, SHADOW, SPACING } from '../constants/theme';

/**
 * Placeholder chart component for future statistics screens.
 * Data will be fetched dynamically from MongoDB via the backend API.
 */
const StatsChartPlaceholder = ({ title, labels = [], data = [] }) => {
  const screenWidth = Dimensions.get('window').width - SPACING.lg * 2;

  const chartData = {
    labels: labels.length ? labels : ['ינו', 'פבר', 'מרץ', 'אפר', 'מאי'],
    datasets: [
      {
        data: data.length ? data : [12, 19, 14, 22, 18],
        color: () => COLORS.primary,
        strokeWidth: 2,
      },
    ],
  };

  return (
    <View style={styles.card}>
      <Text style={styles.title}>{title || 'סטטיסטיקות'}</Text>
      <LineChart
        data={chartData}
        width={screenWidth}
        height={220}
        yAxisSuffix=""
        chartConfig={{
          backgroundColor: COLORS.white,
          backgroundGradientFrom: COLORS.white,
          backgroundGradientTo: COLORS.white,
          decimalPlaces: 0,
          color: () => COLORS.primary,
          labelColor: () => COLORS.textSecondary,
          propsForDots: {
            r: '5',
            strokeWidth: '2',
            stroke: COLORS.primaryDark,
          },
        }}
        bezier
        style={styles.chart}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  card: {
    backgroundColor: COLORS.white,
    borderRadius: RADIUS.lg,
    padding: SPACING.md,
    marginBottom: SPACING.md,
    ...SHADOW.card,
  },
  title: {
    fontSize: 18,
    fontWeight: '700',
    color: COLORS.text,
    textAlign: 'right',
    writingDirection: 'rtl',
    marginBottom: SPACING.sm,
  },
  chart: {
    borderRadius: RADIUS.md,
    marginRight: -SPACING.sm,
  },
});

export default StatsChartPlaceholder;
