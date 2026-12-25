import { useRouter, type Href } from 'expo-router';
import { Bell, CheckCheck } from 'lucide-react-native';
import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Screen } from '@/components/Screen';
import { Card, EmptyState, PageHeader, StatusBadge } from '@/components/UI';
import { Colors, Fonts, Radius, Spacing, Typography } from '@/constants/theme';
import { useWedding } from '@/context/WeddingContext';
import { formatDateID } from '@/utils/format';

export default function NotificationsScreen() {
  const router = useRouter();
  const { notifications, unreadNotificationCount, markNotificationRead, markAllNotificationsRead } =
    useWedding();

  return (
    <Screen edges={['top', 'bottom']} bottomPadding={Spacing.xxxl}>
      <PageHeader
        title="Notifikasi"
        subtitle={
          unreadNotificationCount > 0
            ? `${unreadNotificationCount} belum dibaca`
            : 'Semua pengingat sudah dibaca'
        }
        onBack={() => router.back()}
        right={
          notifications.length > 0 && unreadNotificationCount > 0 ? (
            <Pressable
              onPress={markAllNotificationsRead}
              accessibilityRole="button"
              accessibilityLabel="Tandai semua dibaca"
              style={styles.markAllBtn}
            >
              <CheckCheck size={18} color={Colors.primaryButton} strokeWidth={2} />
            </Pressable>
          ) : undefined
        }
      />

      {notifications.length === 0 ? (
        <EmptyState
          icon={<Bell size={28} color={Colors.primaryDark} strokeWidth={1.8} />}
          title="Tidak ada pengingat aktif"
          description="Pengingat akan muncul otomatis untuk tugas mendekati deadline, sisa pembayaran DP, dan jadwal vendor."
        />
      ) : (
        <View style={styles.list}>
          {notifications.map((item) => (
            <Pressable
              key={item.id}
              onPress={() => {
                markNotificationRead(item.id);
                router.push(item.route as Href);
              }}
              accessibilityRole="button"
              style={({ pressed }) => [pressed && styles.pressed]}
            >
              <Card
                elevated={false}
                tone={item.read ? 'surface' : 'sage'}
                style={styles.notifCard}
              >
                <View style={styles.topRow}>
                  <StatusBadge
                    label={item.read ? 'Dibaca' : 'Baru'}
                    tone={
                      item.type === 'error'
                        ? 'error'
                        : item.type === 'warning'
                          ? 'warning'
                          : 'info'
                    }
                  />
                  <Text style={Typography.caption}>{formatDateID(item.date)}</Text>
                </View>
                <Text style={Typography.bodyMedium}>{item.title}</Text>
                <Text style={styles.body}>{item.body}</Text>
              </Card>
            </Pressable>
          ))}
        </View>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  markAllBtn: {
    width: 44,
    height: 44,
    borderRadius: Radius.md,
    backgroundColor: Colors.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  list: {
    gap: Spacing.sm,
  },
  notifCard: {
    gap: 6,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  body: {
    fontFamily: Fonts.regular,
    fontSize: 13,
    lineHeight: 19,
    color: Colors.textSecondary,
  },
  pressed: {
    opacity: 0.72,
  },
});
