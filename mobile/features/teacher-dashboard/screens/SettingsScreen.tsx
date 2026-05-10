import React, { useCallback, useContext, useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  ActivityIndicator,
  RefreshControl,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MaterialIcons } from '@expo/vector-icons';
import { useThemeColors } from '@core/hooks/useThemeColors';
import { fontFamily } from '@core/theme/fonts';
import { AuthContext } from '@features/auth/context/AuthContext';
import { fetchSettings, type SettingsResponse } from '../api/teacher-dashboard.api';

function ProfileField({ label, value, themeColors }: {
  label: string;
  value: string;
  themeColors: ReturnType<typeof useThemeColors>;
}) {
  return (
    <View style={styles.fieldBox}>
      <Text style={[styles.fieldLabel, { color: themeColors.textSecondary }]}>{label}</Text>
      <View style={[styles.fieldInput, { backgroundColor: themeColors.surface, borderColor: themeColors.border }]}>
        <Text style={[styles.fieldText, { color: themeColors.text }]}>{value || 'Not set'}</Text>
      </View>
    </View>
  );
}

export default function SettingsScreen() {
  const themeColors = useThemeColors();
  const authCtx = useContext(AuthContext);
  const [data, setData] = useState<SettingsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      if (error) setError(null);
      const result = await fetchSettings();
      setData(result);
    } catch {
      setError('Failed to load settings.');
    } finally {
      setLoading(false);
    }
  }, [error]);

  useEffect(() => {
    load();
  }, [load]);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  }, [load]);



  if (loading && !data) {
    return (
      <View style={[styles.centered, { backgroundColor: themeColors.background }]}>
        <ActivityIndicator size="large" color="#7C3AED" />
      </View>
    );
  }

  const roleLabel = data?.role === 'principal' ? 'Principal' : 'Teacher';
  const initial = (data?.name ?? authCtx?.user?.name ?? '?').charAt(0).toUpperCase();

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: themeColors.background }]} edges={['bottom']}>
      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#7C3AED" colors={['#7C3AED']} />}
      >
        <View style={styles.header}>
          <Text style={[styles.title, { color: themeColors.text }]}>Account Settings</Text>
          <Text style={[styles.subtitle, { color: themeColors.textSecondary }]}>
            Manage your profile details and account preferences.
          </Text>
        </View>

        {error && !data ? (
          <Text style={[styles.errorText, { color: '#EF4444' }]}>{error}</Text>
        ) : data ? (
          <>
            <View style={styles.mainContainer}>
              {/* Profile Overview Card (Left in web, Top in mobile) */}
              <View style={[styles.overviewCard, { backgroundColor: themeColors.card, borderColor: themeColors.border }]}>
                <View style={styles.profileHeader}>
                  <View style={[styles.avatarCircle, { backgroundColor: '#7C3AED' }]}>
                    <Text style={styles.avatarInitial}>{initial}</Text>
                  </View>
                  <View style={styles.nameBlock}>
                    <Text style={[styles.profileName, { color: themeColors.text }]}>{data.name}</Text>
                    <View style={[styles.roleBadge, { backgroundColor: '#7C3AED15' }]}>
                      <Text style={[styles.roleBadgeText, { color: '#7C3AED' }]}>{roleLabel}</Text>
                    </View>
                  </View>
                </View>

                <View style={styles.overviewInfo}>
                  <View style={styles.infoRow}>
                    <MaterialIcons name="security" size={16} color={themeColors.textSecondary} />
                    <Text style={[styles.infoLabel, { color: themeColors.textSecondary }]}>Login ID:</Text>
                    <View style={[styles.idBadge, { backgroundColor: themeColors.surface }]}>
                      <Text style={[styles.idBadgeText, { color: themeColors.text }]}>{data.loginId}</Text>
                    </View>
                  </View>
                  <View style={styles.infoRow}>
                    <MaterialIcons name="check-circle" size={16} color="#10B981" />
                    <Text style={[styles.infoLabel, { color: themeColors.textSecondary }]}>Status:</Text>
                    <Text style={[styles.statusText, { color: '#10B981' }]}>Active</Text>
                  </View>
                  <View style={styles.infoRow}>
                    <MaterialIcons name="person-pin-circle" size={16} color={themeColors.textSecondary} />
                    <Text style={[styles.infoLabel, { color: themeColors.textSecondary }]}>School Name:</Text>
                    <Text style={[styles.infoValue, { color: themeColors.text }]} numberOfLines={1}>
                      {data.schoolName}
                    </Text>
                  </View>
                </View>
              </View>

              {/* Profile Information Section */}
              <View style={[styles.infoSection, { backgroundColor: themeColors.card, borderColor: themeColors.border }]}>
                <View style={styles.sectionHeader}>
                  <MaterialIcons name="person-outline" size={20} color={themeColors.textSecondary} />
                  <Text style={[styles.sectionTitle, { color: themeColors.text }]}>Profile Information</Text>
                </View>

                <View style={styles.fieldsGrid}>
                  <ProfileField label="FULL NAME" value={data.name} themeColors={themeColors} />
                  <ProfileField label="EMAIL ADDRESS" value={data.email ?? ''} themeColors={themeColors} />
                  <ProfileField label="MOBILE NUMBER" value={data.mobile ?? ''} themeColors={themeColors} />
                  <ProfileField label="ROLE" value={roleLabel} themeColors={themeColors} />
                </View>

                <Text style={[styles.footerNote, { color: themeColors.textSecondary }]}>
                  Profile edits are managed by your school administrator. Contact them to update your details.
                </Text>
              </View>

              {/* Password & Security Section */}
              <View style={[styles.infoSection, { backgroundColor: themeColors.card, borderColor: themeColors.border }]}>
                <View style={styles.sectionHeader}>
                  <MaterialIcons name="lock-outline" size={20} color={themeColors.textSecondary} />
                  <Text style={[styles.sectionTitle, { color: themeColors.text }]}>Password & Security</Text>
                </View>
                <View style={styles.securityRow}>
                  <View style={styles.securityLabelBlock}>
                    <Text style={[styles.secLabel, { color: themeColors.text }]}>Password</Text>
                    <Text style={[styles.secSub, { color: themeColors.textSecondary }]}>Managed by school administrator</Text>
                  </View>
                  <View style={[styles.securePill, { backgroundColor: '#10B98115' }]}>
                    <MaterialIcons name="check-circle" size={14} color="#10B981" />
                    <Text style={[styles.secureText, { color: '#10B981' }]}>Secure</Text>
                  </View>
                </View>
              </View>
            </View>


          </>
        ) : null}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  centered: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  content: { padding: 16, gap: 16, paddingBottom: 40 },
  header: { gap: 4, marginBottom: 4 },
  title: { fontSize: 24, fontFamily: fontFamily.nunitoBold },
  subtitle: { fontSize: 13, fontFamily: fontFamily.nunitoRegular, lineHeight: 18 },
  errorText: { fontSize: 14, fontFamily: fontFamily.nunitoSemiBold, textAlign: 'center' },
  mainContainer: { gap: 16 },
  // Overview Card
  overviewCard: { borderRadius: 16, borderWidth: 1, padding: 20, gap: 20 },
  profileHeader: { flexDirection: 'row', alignItems: 'center', gap: 16 },
  avatarCircle: {
    width: 72, height: 72, borderRadius: 36,
    alignItems: 'center', justifyContent: 'center',
  },
  avatarInitial: { fontSize: 32, fontFamily: fontFamily.nunitoBold, color: '#fff' },
  nameBlock: { gap: 4 },
  profileName: { fontSize: 20, fontFamily: fontFamily.nunitoBold },
  roleBadge: { alignSelf: 'flex-start', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 8 },
  roleBadgeText: { fontSize: 12, fontFamily: fontFamily.nunitoBold },
  overviewInfo: { gap: 12 },
  infoRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  infoLabel: { fontSize: 13, fontFamily: fontFamily.nunitoRegular, minWidth: 90 },
  infoValue: { fontSize: 13, fontFamily: fontFamily.nunitoSemiBold, flex: 1 },
  idBadge: { paddingHorizontal: 8, paddingVertical: 2, borderRadius: 6 },
  idBadgeText: { fontSize: 12, fontFamily: fontFamily.nunitoBold },
  statusText: { fontSize: 13, fontFamily: fontFamily.nunitoBold },
  // Sections
  infoSection: { borderRadius: 16, borderWidth: 1, padding: 20, gap: 20 },
  sectionHeader: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  sectionTitle: { fontSize: 16, fontFamily: fontFamily.nunitoBold },
  fieldsGrid: { gap: 16 },
  fieldBox: { gap: 8 },
  fieldLabel: { fontSize: 12, fontFamily: fontFamily.nunitoBold },
  fieldInput: { borderRadius: 10, borderWidth: 1, paddingHorizontal: 12, paddingVertical: 14 },
  fieldText: { fontSize: 14, fontFamily: fontFamily.nunitoSemiBold },
  footerNote: { fontSize: 12, fontFamily: fontFamily.nunitoRegular, lineHeight: 18, fontStyle: 'italic' },
  // Security
  securityRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  securityLabelBlock: { gap: 2 },
  secLabel: { fontSize: 14, fontFamily: fontFamily.nunitoSemiBold },
  secSub: { fontSize: 11, fontFamily: fontFamily.nunitoRegular },
  securePill: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 12, paddingVertical: 6, borderRadius: 20 },
  secureText: { fontSize: 12, fontFamily: fontFamily.nunitoBold },
});
