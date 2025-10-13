import { useCallback, useMemo, useRef, useState } from 'react';
import {
  Animated,
  Easing,
  KeyboardAvoidingView,
  Platform,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';

import { theme } from '@/constants/global-theme';

type TransactionCategory = 'transfer' | 'bills' | 'card' | 'insights' | 'wallet';

type Transaction = {
  id: string;
  name: string;
  amount: number;
  label: string;
  timestamp: string;
  category: TransactionCategory;
};

const TRANSACTIONS: Transaction[] = [
  {
    id: 'tx-001',
    name: 'GTBank – Tobi Adeyemi',
    amount: -5000,
    label: 'Groceries',
    timestamp: 'Today · 10:24 AM',
    category: 'transfer',
  },
  {
    id: 'tx-002',
    name: 'Smile Communications',
    amount: -12500,
    label: 'Bills',
    timestamp: 'Today · 8:02 AM',
    category: 'bills',
  },
  {
    id: 'tx-003',
    name: 'Whizer Card · Apple',
    amount: -34500,
    label: 'Tech & Lifestyle',
    timestamp: 'Yesterday · 6:45 PM',
    category: 'card',
  },
  {
    id: 'tx-004',
    name: 'Wallet Funding',
    amount: 80000,
    label: 'Account Top-up',
    timestamp: 'Yesterday · 4:12 PM',
    category: 'wallet',
  },
  {
    id: 'tx-005',
    name: 'Lekki Toll',
    amount: -2000,
    label: 'Transport',
    timestamp: 'Tue · 2:05 PM',
    category: 'bills',
  },
  {
    id: 'tx-006',
    name: 'Insights Summary',
    amount: 0,
    label: 'Spending advisory',
    timestamp: 'Mon · 9:30 AM',
    category: 'insights',
  },
];

const CATEGORY_METRICS: Record<
  TransactionCategory,
  { icon: keyof typeof Ionicons.glyphMap; color: string; accent: string }
> = {
  transfer: { icon: 'arrow-up-outline', color: 'rgba(86,229,164,0.14)', accent: '#56E5A4' },
  bills: { icon: 'flash-outline', color: 'rgba(255,255,255,0.1)', accent: 'rgba(123,209,255,0.9)' },
  card: { icon: 'card-outline', color: 'rgba(255,255,255,0.08)', accent: 'rgba(255,255,255,0.75)' },
  insights: {
    icon: 'sparkles-outline',
    color: 'rgba(111,94,255,0.16)',
    accent: 'rgba(147,138,255,0.9)',
  },
  wallet: { icon: 'wallet-outline', color: 'rgba(255,255,255,0.12)', accent: '#56E5A4' },
};

export default function TransactionsScreen() {
  const scrollY = useRef(new Animated.Value(0)).current;
  const searchAnim = useRef(new Animated.Value(0)).current;
  const [isSearchActive, setIsSearchActive] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  const handleToggleSearch = useCallback(() => {
    setIsSearchActive(prev => {
      const next = !prev;
      Animated.timing(searchAnim, {
        toValue: next ? 1 : 0,
        duration: 200,
        easing: Easing.out(Easing.quad),
        useNativeDriver: false,
      }).start();

      if (!next) {
        setSearchQuery('');
      }

      return next;
    });
  }, [searchAnim]);

  const filteredTransactions = useMemo(() => {
    const trimmed = searchQuery.trim().toLowerCase();
    if (!trimmed) {
      return TRANSACTIONS;
    }

    /**
     * TODO: Replace with AI intent parsing (e.g., "above ₦10,000", "transport in Lagos").
     * The assistant service should convert the natural query into structured filters.
     */
    return TRANSACTIONS.filter(tx => {
      const normalizedAmount = Math.abs(tx.amount).toString();
      return (
        tx.name.toLowerCase().includes(trimmed) ||
        tx.label.toLowerCase().includes(trimmed) ||
        normalizedAmount.includes(trimmed.replace(/\D/g, ''))
      );
    });
  }, [searchQuery]);

  const parallaxTranslate = scrollY.interpolate({
    inputRange: [0, 300],
    outputRange: [0, -120],
    extrapolate: 'clamp',
  });

  const searchHeight = searchAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0, 58],
  });

  const searchOpacity = searchAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0, 1],
  });

  const formatAmount = useCallback((amount: number) => {
    const formatter = new Intl.NumberFormat('en-NG', {
      style: 'currency',
      currency: 'NGN',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    });
    return formatter.format(amount);
  }, []);

  return (
    <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
      <View style={styles.container}>
        <Animated.View
          pointerEvents="none"
          style={[
            styles.backgroundGlow,
            {
              transform: [{ translateY: parallaxTranslate }],
            },
          ]}
        >
          <LinearGradient
            colors={['rgba(255,255,255,0.08)', 'rgba(86,229,164,0.08)', 'rgba(5,5,5,0.9)']}
            start={{ x: 0.3, y: 0 }}
            end={{ x: 0.8, y: 0.9 }}
            style={StyleSheet.absoluteFill}
          />
        </Animated.View>

        <View style={styles.header}>
          <View style={styles.headerSpacer} />
          <Text style={styles.headerTitle}>Transactions</Text>
          <TouchableOpacity
            style={styles.headerAction}
            activeOpacity={0.85}
            onPress={handleToggleSearch}
          >
            <Ionicons
              name={isSearchActive ? 'close' : 'search'}
              size={20}
              color="rgba(255,255,255,0.85)"
            />
          </TouchableOpacity>
        </View>

        <Animated.View
          style={[styles.searchContainer, { height: searchHeight, opacity: searchOpacity }]}
        >
          <KeyboardAvoidingView
            style={styles.searchWrapper}
            behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          >
            <Ionicons name="search" size={18} color="rgba(255,255,255,0.55)" />
            <TextInput
              style={styles.searchInput}
              placeholder="Search or ask…"
              placeholderTextColor="rgba(255,255,255,0.42)"
              value={searchQuery}
              onChangeText={setSearchQuery}
              selectionColor={theme.colors.success}
              cursorColor={theme.colors.success}
              autoFocus={isSearchActive}
            />
          </KeyboardAvoidingView>
        </Animated.View>

        <Animated.ScrollView
          contentContainerStyle={styles.timeline}
          showsVerticalScrollIndicator={false}
          scrollEventThrottle={16}
          onScroll={Animated.event([{ nativeEvent: { contentOffset: { y: scrollY } } }], {
            useNativeDriver: false,
          })}
          decelerationRate="fast"
        >
          {filteredTransactions.map((transaction, index) => {
            const meta = CATEGORY_METRICS[transaction.category];
            const isLast = index === filteredTransactions.length - 1;

            return (
              <View key={transaction.id} style={styles.timelineItem}>
                <View style={styles.timelineRail}>
                  {index !== 0 ? (
                    <View style={styles.railLineTop} />
                  ) : (
                    <View style={styles.railLineTopBlank} />
                  )}
                  <View style={[styles.timelineIcon, { backgroundColor: meta.color }]}>
                    <Ionicons name={meta.icon} size={18} color={meta.accent} />
                  </View>
                  {!isLast ? (
                    <View style={styles.railLineBottom} />
                  ) : (
                    <View style={styles.railLineBottomBlank} />
                  )}
                </View>

                <View style={styles.transactionCard}>
                  <View style={styles.transactionHeader}>
                    <Text style={styles.transactionName}>{transaction.name}</Text>
                    <Text
                      style={[
                        styles.transactionAmount,
                        transaction.amount >= 0 && styles.transactionAmountPositive,
                      ]}
                    >
                      {formatAmount(transaction.amount)}
                    </Text>
                  </View>
                  <View style={styles.transactionMeta}>
                    <Text style={styles.transactionTimestamp}>{transaction.timestamp}</Text>
                    <View
                      style={[styles.transactionLabel, { backgroundColor: `${meta.accent}1A` }]}
                    >
                      <Text style={[styles.transactionLabelText, { color: meta.accent }]}>
                        {transaction.label}
                      </Text>
                    </View>
                  </View>
                  {!isLast ? <View style={styles.transactionDivider} /> : null}
                </View>
              </View>
            );
          })}
        </Animated.ScrollView>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: theme.colors.background,
  },
  container: {
    flex: 1,
    paddingHorizontal: 24,
    paddingBottom: 24,
  },
  backgroundGlow: {
    ...StyleSheet.absoluteFillObject,
    opacity: 0.4,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 24,
    paddingBottom: 16,
  },
  headerSpacer: {
    width: 32,
  },
  headerTitle: {
    color: theme.colors.text,
    fontSize: 20,
    letterSpacing: 0.6,
    textTransform: 'uppercase',
    fontFamily: theme.font.family.semiBold,
  },
  headerAction: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255,255,255,0.06)',
  },
  searchContainer: {
    overflow: 'hidden',
  },
  searchWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    borderRadius: theme.shape.radius.large,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
    backgroundColor: 'rgba(12,12,12,0.86)',
    paddingHorizontal: 18,
    marginBottom: 8,
    flex: 1,
    height: 52,
  },
  searchInput: {
    flex: 1,
    color: theme.colors.text,
    fontSize: 16,
    fontFamily: theme.font.family.regular,
  },
  timeline: {
    paddingTop: 12,
    paddingBottom: 120,
  },
  timelineItem: {
    flexDirection: 'row',
    gap: 18,
  },
  timelineRail: {
    alignItems: 'center',
  },
  railLineTop: {
    width: 2,
    flex: 1,
    backgroundColor: 'rgba(255,255,255,0.12)',
  },
  railLineTopBlank: {
    width: 2,
    flex: 1,
    backgroundColor: 'transparent',
  },
  railLineBottom: {
    width: 2,
    flex: 1,
    backgroundColor: 'rgba(255,255,255,0.12)',
  },
  railLineBottomBlank: {
    width: 2,
    flex: 1,
    backgroundColor: 'transparent',
  },
  timelineIcon: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
    marginVertical: 10,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.12)',
  },
  transactionCard: {
    flex: 1,
    paddingBottom: 22,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255,255,255,0.08)',
    marginBottom: 12,
  },
  transactionHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 16,
  },
  transactionName: {
    color: theme.colors.text,
    fontSize: 16,
    lineHeight: 22,
    fontFamily: theme.font.family.medium,
    flex: 1,
  },
  transactionAmount: {
    color: 'rgba(255,255,255,0.88)',
    fontSize: 16,
    fontFamily: theme.font.family.bold,
  },
  transactionAmountPositive: {
    color: theme.colors.success,
  },
  transactionMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 12,
    gap: 10,
  },
  transactionTimestamp: {
    color: 'rgba(255,255,255,0.5)',
    fontSize: 12,
    fontFamily: theme.font.family.regular,
  },
  transactionLabel: {
    borderRadius: 999,
    paddingVertical: 6,
    paddingHorizontal: 14,
  },
  transactionLabelText: {
    fontSize: 12,
    letterSpacing: 0.4,
    fontFamily: theme.font.family.medium,
  },
  transactionDivider: {
    marginTop: 18,
    height: 1,
    backgroundColor: 'rgba(255,255,255,0.06)',
  },
});
