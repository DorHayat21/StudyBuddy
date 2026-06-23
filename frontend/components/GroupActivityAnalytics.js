import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ActivityIndicator,
  useWindowDimensions,
} from 'react-native';
import { PieChart } from 'react-native-chart-kit';
import { COLORS, RADIUS, SHADOW, SPACING } from '../constants/theme';

const PIE_COLORS = [COLORS.primary, COLORS.purple];

const GroupActivityAnalytics = ({ stats, loading, expanded, onToggle, chartWidth }) => {
  const innerWidth = Math.min(chartWidth - SPACING.md * 4, 280);

  return (
    <View style={styles.container}>
      <TouchableOpacity style={styles.header} onPress={onToggle} activeOpacity={0.85}>
        <Text style={styles.chevron}>{expanded ? '▼' : '◀'}</Text>
        <View style={styles.headerText}>
          <Text style={styles.title}>📈 מדדי פעילות הקבוצה</Text>
          <Text style={styles.subtitle}>פוסטים מול תגובות בחדר זה</Text>
        </View>
      </TouchableOpacity>

      {expanded ? (
        <View style={styles.body}>
          {loading ? (
            <View style={styles.loading}>
              <ActivityIndicator size="small" color={COLORS.primary} />
              <Text style={styles.loadingText}>טוען נתוני פעילות...</Text>
            </View>
          ) : stats ? (
            <>
              <View style={styles.summaryRow}>
                <View style={[styles.summaryCard, { backgroundColor: '#DBEAFE' }]}>
                  <Text style={[styles.summaryValue, { color: COLORS.primary }]}>
                    {stats.totalPosts}
                  </Text>
                  <Text style={styles.summaryLabel}>פוסטים</Text>
                </View>
                <View style={[styles.summaryCard, { backgroundColor: '#EDE9FE' }]}>
                  <Text style={[styles.summaryValue, { color: COLORS.purple }]}>
                    {stats.totalComments}
                  </Text>
                  <Text style={styles.summaryLabel}>תגובות</Text>
                </View>
                <View style={[styles.summaryCard, { backgroundColor: '#D1FAE5' }]}>
                  <Text style={[styles.summaryValue, { color: COLORS.emerald }]}>
                    {stats.totalActivity}
                  </Text>
                  <Text style={styles.summaryLabel}>סה״כ</Text>
                </View>
              </View>

              {stats.totalActivity > 0 ? (
                <View style={styles.chartWrap}>
                  <PieChart
                    data={[
                      ...(stats.totalPosts > 0
                        ? [
                            {
                              name: 'פוסטים',
                              population: stats.totalPosts,
                              color: PIE_COLORS[0],
                              legendFontColor: COLORS.text,
                              legendFontSize: 13,
                            },
                          ]
                        : []),
                      ...(stats.totalComments > 0
                        ? [
                            {
                              name: 'תגובות',
                              population: stats.totalComments,
                              color: PIE_COLORS[1],
                              legendFontColor: COLORS.text,
                              legendFontSize: 13,
                            },
                          ]
                        : []),
                    ]}
                    width={innerWidth}
                    height={180}
                    chartConfig={{
                      color: (opacity = 1) => `rgba(24, 119, 242, ${opacity})`,
                    }}
                    accessor="population"
                    backgroundColor="transparent"
                    paddingLeft="12"
                    center={[0, 0]}
                    absolute
                    hasLegend
                    style={styles.pieChart}
                  />
                  <View style={styles.ringLegend}>
                    <View style={styles.legendItem}>
                      <View style={[styles.legendDot, { backgroundColor: PIE_COLORS[0] }]} />
                      <Text style={styles.legendText}>
                        פוסטים — {Math.round((stats.totalPosts / stats.totalActivity) * 100)}%
                      </Text>
                    </View>
                    <View style={styles.legendItem}>
                      <View style={[styles.legendDot, { backgroundColor: PIE_COLORS[1] }]} />
                      <Text style={styles.legendText}>
                        תגובות — {Math.round((stats.totalComments / stats.totalActivity) * 100)}%
                      </Text>
                    </View>
                  </View>
                </View>
              ) : (
                <View style={styles.empty}>
                  <Text style={styles.emptyEmoji}>💬</Text>
                  <Text style={styles.emptyText}>אין עדיין פעילות בקבוצה — התחילו לפרסם!</Text>
                </View>
              )}
            </>
          ) : (
            <Text style={styles.errorText}>לא ניתן לטעון סטטיסטיקות</Text>
          )}
        </View>
      ) : null}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    backgroundColor: COLORS.white,
    borderRadius: RADIUS.lg,
    marginBottom: SPACING.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    overflow: 'hidden',
    ...SHADOW.card,
  },
  header: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    padding: SPACING.md,
    backgroundColor: '#F8FAFF',
    borderBottomWidth: 1,
    borderBottomColor: COLORS.borderLight,
    gap: SPACING.sm,
  },
  chevron: {
    fontSize: 14,
    color: COLORS.primary,
    fontWeight: '800',
  },
  headerText: { flex: 1 },
  title: {
    fontSize: 16,
    fontWeight: '900',
    color: COLORS.royalBlue,
    textAlign: 'right',
    writingDirection: 'rtl',
  },
  subtitle: {
    fontSize: 12,
    color: COLORS.textSecondary,
    textAlign: 'right',
    writingDirection: 'rtl',
    marginTop: 2,
  },
  body: { padding: SPACING.md },
  loading: {
    alignItems: 'center',
    paddingVertical: SPACING.lg,
    gap: SPACING.sm,
  },
  loadingText: {
    fontSize: 13,
    color: COLORS.textSecondary,
    writingDirection: 'rtl',
  },
  summaryRow: {
    flexDirection: 'row-reverse',
    gap: SPACING.sm,
    marginBottom: SPACING.md,
  },
  summaryCard: {
    flex: 1,
    borderRadius: RADIUS.md,
    padding: SPACING.sm,
    alignItems: 'center',
  },
  summaryValue: { fontSize: 20, fontWeight: '900' },
  summaryLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.textSecondary,
    writingDirection: 'rtl',
    marginTop: 2,
  },
  chartWrap: { alignItems: 'center' },
  pieChart: { borderRadius: RADIUS.md },
  ringLegend: {
    width: '100%',
    marginTop: SPACING.sm,
    gap: SPACING.xs,
  },
  legendItem: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    gap: SPACING.sm,
  },
  legendDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
  },
  legendText: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.text,
    writingDirection: 'rtl',
  },
  empty: {
    alignItems: 'center',
    padding: SPACING.lg,
    backgroundColor: COLORS.backgroundAlt,
    borderRadius: RADIUS.md,
  },
  emptyEmoji: { fontSize: 32, marginBottom: SPACING.sm },
  emptyText: {
    fontSize: 14,
    color: COLORS.textSecondary,
    textAlign: 'center',
    writingDirection: 'rtl',
  },
  errorText: {
    textAlign: 'center',
    color: COLORS.error,
    writingDirection: 'rtl',
    padding: SPACING.md,
  },
});

export default GroupActivityAnalytics;
