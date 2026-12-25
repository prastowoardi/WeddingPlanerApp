import { useRouter } from 'expo-router';
import { Heart, MapPin, Share2 } from 'lucide-react-native';
import React, { useState } from 'react';
import { Linking, Share, StyleSheet, Switch, Text, View } from 'react-native';

import { Screen } from '@/components/Screen';
import { AppButton, AppInput, Chip, PageHeader, SectionLabel } from '@/components/UI';
import { Colors, Fonts, Radius, Spacing, Typography } from '@/constants/theme';
import { useWedding } from '@/context/WeddingContext';
import type { InvitationTemplate } from '@/types/wedding';
import { formatDateID, getDaysUntil } from '@/utils/format';

const TEMPLATES: InvitationTemplate[] = ['Botanical Sage', 'Classic Ivory', 'Dusty Rose'];

export default function InvitationScreen() {
  const router = useRouter();
  const { state, updateInvitation } = useWedding();
  const inv = state.invitation;
  const wedding = state.wedding;

  const [savedNotice, setSavedNotice] = useState(false);

  const templateStyle =
    inv.template === 'Botanical Sage'
      ? { bg: Colors.primaryLight, border: '#C9D8C2', accent: Colors.primaryDark }
      : inv.template === 'Dusty Rose'
        ? { bg: Colors.accentSoft, border: '#E4C6C0', accent: Colors.accentText }
        : { bg: Colors.surface, border: Colors.borderStrong, accent: Colors.textPrimary };

  const daysLeft = wedding ? getDaysUntil(wedding.weddingDate) : null;
  const coupleTitle = wedding ? `${wedding.brideName} & ${wedding.groomName}` : 'Nama Pasangan';

  const buildShareMessage = () => {
    const dateLine = wedding ? formatDateID(wedding.weddingDate) : 'Tanggal Acara';
    const safeMapsUrl = /^https?:\/\//i.test(inv.mapsUrl.trim()) ? inv.mapsUrl.trim() : '';
    const locLine = inv.venueName.trim() || wedding?.location.trim() || '-';
    const paragraphs = [
      [inv.greeting.trim(), coupleTitle].filter(Boolean).join('\n'),
      inv.message.trim(),
      [
        `Tanggal: ${dateLine}`,
        inv.eventTime.trim() ? `Waktu: ${inv.eventTime.trim()}` : '',
        `Lokasi: ${locLine}`,
        inv.venueAddress.trim() ? `Alamat: ${inv.venueAddress.trim()}` : '',
        safeMapsUrl ? `Peta: ${safeMapsUrl}` : '',
        inv.rsvpEnabled ? 'Mohon konfirmasi kehadiran Anda (RSVP) dengan membalas pesan ini.' : '',
      ]
        .filter(Boolean)
        .join('\n'),
      inv.closingText.trim(),
    ].filter(Boolean);
    return paragraphs.join('\n\n');
  };

  const handleShare = async () => {
    try {
      await Share.share({ message: buildShareMessage() });
    } catch {
      // Share sheet cancelled or unavailable
    }
  };

  const handleWhatsApp = async () => {
    try {
      const url = `https://wa.me/?text=${encodeURIComponent(buildShareMessage())}`;
      const ok = await Linking.canOpenURL(url).catch(() => false);
      if (ok) await Linking.openURL(url);
      else await handleShare();
    } catch {
      await handleShare();
    }
  };

  return (
    <Screen edges={['top', 'bottom']} bottomPadding={Spacing.xxxl}>
      <PageHeader
        title="Undangan Digital"
        subtitle="Pratinjau dan bagikan undangan pernikahan."
        onBack={() => router.back()}
      />

      <SectionLabel title="PILIH TEMPLATE" />
      <View style={styles.chipRow}>
        {TEMPLATES.map((tpl) => (
          <Chip
            key={tpl}
            label={tpl}
            active={inv.template === tpl}
            onPress={() => updateInvitation({ template: tpl })}
          />
        ))}
      </View>

      <View
        style={[
          styles.previewCard,
          { backgroundColor: templateStyle.bg, borderColor: templateStyle.border },
        ]}
      >
        <Text style={[styles.previewGreeting, { color: templateStyle.accent }]}>
          {inv.greeting || 'Dengan penuh rasa syukur'}
        </Text>
        <Heart
          size={20}
          color={templateStyle.accent}
          strokeWidth={1.8}
          style={styles.previewHeart}
        />
        <Text style={styles.previewCouple}>{coupleTitle}</Text>
        <Text style={styles.previewMessage}>{inv.message}</Text>

        <View style={[styles.previewDivider, { backgroundColor: templateStyle.border }]} />

        <Text style={[styles.previewDate, { color: templateStyle.accent }]}>
          {wedding ? formatDateID(wedding.weddingDate) : 'Tanggal belum diatur'}
        </Text>
        <Text style={styles.previewMeta}>{inv.eventTime}</Text>
        <View style={styles.venueRow}>
          <MapPin size={14} color={templateStyle.accent} strokeWidth={1.9} />
          <Text style={styles.previewMeta}>
            {inv.venueName || wedding?.location || 'Lokasi belum diisi'}
          </Text>
        </View>
        {inv.venueAddress ? <Text style={styles.previewAddr}>{inv.venueAddress}</Text> : null}

        {daysLeft !== null && daysLeft >= 0 ? (
          <Text style={[styles.previewCountdown, { color: templateStyle.accent }]}>
            {daysLeft === 0 ? 'Hari ini' : `${daysLeft} hari lagi menuju hari bahagia`}
          </Text>
        ) : null}

        <Text style={styles.previewClosing}>{inv.closingText}</Text>
        {inv.rsvpEnabled ? (
          <Text style={[styles.previewCountdown, { color: templateStyle.accent }]}>
            Mohon konfirmasi kehadiran Anda.
          </Text>
        ) : null}
      </View>

      <View style={styles.shareActions}>
        <AppButton
          label="Bagikan via WhatsApp"
          onPress={() => void handleWhatsApp()}
          icon={<Share2 size={16} color="#FFFFFF" strokeWidth={2} />}
        />
        <AppButton
          label="Bagikan ke Aplikasi Lain"
          variant="secondary"
          onPress={() => void handleShare()}
        />
      </View>

      <SectionLabel title="SESUAIKAN TEKS" />
      <AppInput
        label="Salam Pembuka"
        value={inv.greeting}
        onChangeText={(t) => {
          updateInvitation({ greeting: t });
          setSavedNotice(true);
        }}
      />
      <AppInput
        label="Pesan Undangan"
        value={inv.message}
        onChangeText={(t) => {
          updateInvitation({ message: t });
          setSavedNotice(true);
        }}
        multiline
      />
      <AppInput
        label="Nama Tempat / Venue"
        value={inv.venueName}
        onChangeText={(t) => {
          updateInvitation({ venueName: t });
          setSavedNotice(true);
        }}
      />
      <AppInput
        label="Alamat Lengkap"
        value={inv.venueAddress}
        onChangeText={(t) => {
          updateInvitation({ venueAddress: t });
          setSavedNotice(true);
        }}
        multiline
      />
      <AppInput
        label="Waktu Acara"
        value={inv.eventTime}
        onChangeText={(t) => {
          updateInvitation({ eventTime: t });
          setSavedNotice(true);
        }}
      />
      <AppInput
        label="Tautan Google Maps (Opsional)"
        placeholder="https://maps.google.com/..."
        value={inv.mapsUrl}
        onChangeText={(t) => {
          updateInvitation({ mapsUrl: t });
          setSavedNotice(true);
        }}
        autoCapitalize="none"
      />
      <AppInput
        label="Kalimat Penutup"
        value={inv.closingText}
        onChangeText={(t) => {
          updateInvitation({ closingText: t });
          setSavedNotice(true);
        }}
        multiline
      />
      <View style={styles.switchRow}>
        <Text style={Typography.body}>Sertakan permintaan konfirmasi RSVP</Text>
        <Switch
          value={inv.rsvpEnabled}
          onValueChange={(val) => updateInvitation({ rsvpEnabled: val })}
          trackColor={{ false: Colors.borderStrong, true: Colors.primary }}
          thumbColor={inv.rsvpEnabled ? Colors.primaryButton : '#FFFFFF'}
          accessibilityLabel="Sertakan permintaan konfirmasi RSVP"
        />
      </View>
      {savedNotice ? (
        <Text style={styles.savedNote}>Perubahan tersimpan otomatis ke perangkat.</Text>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  chipRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.sm,
    marginBottom: Spacing.lg,
  },
  previewCard: {
    borderWidth: 1,
    borderRadius: Radius.xl,
    padding: Spacing.xxl,
    alignItems: 'center',
    marginBottom: Spacing.lg,
  },
  previewGreeting: {
    fontFamily: Fonts.medium,
    fontSize: 13,
    letterSpacing: 0.4,
    textAlign: 'center',
  },
  previewHeart: {
    marginVertical: Spacing.sm,
  },
  previewCouple: {
    fontFamily: Fonts.bold,
    fontSize: 26,
    color: Colors.textPrimary,
    textAlign: 'center',
  },
  previewMessage: {
    ...Typography.body,
    color: Colors.textSecondary,
    textAlign: 'center',
    marginTop: Spacing.md,
    maxWidth: 320,
  },
  previewDivider: {
    width: 64,
    height: 1,
    marginVertical: Spacing.lg,
  },
  previewDate: {
    fontFamily: Fonts.semibold,
    fontSize: 16,
  },
  previewMeta: {
    ...Typography.body,
    color: Colors.textPrimary,
    marginTop: 2,
  },
  venueRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: Spacing.sm,
  },
  previewAddr: {
    ...Typography.caption,
    textAlign: 'center',
    marginTop: 4,
  },
  previewCountdown: {
    fontFamily: Fonts.medium,
    fontSize: 12,
    marginTop: Spacing.md,
  },
  previewClosing: {
    ...Typography.caption,
    textAlign: 'center',
    marginTop: Spacing.lg,
    fontStyle: 'italic',
  },
  shareActions: {
    gap: Spacing.sm,
    marginBottom: Spacing.xxl,
  },
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    minHeight: 48,
    marginBottom: Spacing.sm,
  },
  savedNote: {
    ...Typography.caption,
    color: Colors.successText,
    textAlign: 'center',
  },
});
