import React, { createElement } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Linking,
  Platform,
  Image,
} from 'react-native';
import { COLORS, RADIUS, SPACING } from '../constants/theme';
import { getAttachmentLabel } from '../utils/attachments';

const getYoutubeEmbedUrl = (url) => {
  if (!url) return null;
  const patterns = [
    /youtube\.com\/watch\?v=([\w-]+)/,
    /youtube\.com\/embed\/([\w-]+)/,
    /youtu\.be\/([\w-]+)/,
  ];
  for (const pattern of patterns) {
    const match = url.match(pattern);
    if (match) return `https://www.youtube.com/embed/${match[1]}`;
  }
  return null;
};

const isDirectVideo = (url) => /\.(mp4|webm|ogg)(\?|$)/i.test(url);

const MediaPreview = ({ attachmentUrl, attachmentType, videoUrl, linkUrl }) => {
  const url = (attachmentUrl || videoUrl || linkUrl || '').trim();
  if (!url) return null;

  const type =
    attachmentType ||
    (videoUrl ? 'video' : linkUrl ? 'link' : '') ||
    (() => {
      if (/\.(jpg|jpeg|png|gif|webp)(\?|$)/i.test(url)) return 'image';
      if (/\.pdf(\?|$)/i.test(url)) return 'pdf';
      if (/youtube|youtu\.be|\.mp4|\.webm/i.test(url)) return 'video';
      return 'link';
    })();

  const openLink = () => Linking.openURL(url).catch(() => {});

  if (type === 'image') {
    return (
      <TouchableOpacity style={styles.imageWrap} onPress={openLink} activeOpacity={0.9}>
        <Image source={{ uri: url }} style={styles.image} resizeMode="cover" />
      </TouchableOpacity>
    );
  }

  if (type === 'pdf') {
    return (
      <TouchableOpacity style={styles.linkCard} onPress={openLink} activeOpacity={0.85}>
        <Text style={styles.linkIcon}>📄</Text>
        <View style={styles.linkInfo}>
          <Text style={styles.linkTitle}>פתח מסמך PDF</Text>
          <Text style={styles.linkUrl} numberOfLines={2}>{url}</Text>
        </View>
      </TouchableOpacity>
    );
  }

  if (type === 'video' && Platform.OS === 'web') {
    const youtubeEmbed = getYoutubeEmbedUrl(url);
    if (youtubeEmbed) {
      return (
        <View style={styles.container}>
          {createElement('iframe', {
            src: youtubeEmbed,
            title: 'סרטון',
            style: { width: '100%', height: 220, border: 'none', borderRadius: RADIUS.md },
            allow: 'accelerometer; autoplay; encrypted-media; gyroscope; picture-in-picture',
            allowFullScreen: true,
          })}
        </View>
      );
    }
    if (isDirectVideo(url)) {
      return (
        <View style={styles.container}>
          {createElement('video', {
            src: url,
            controls: true,
            style: {
              width: '100%',
              maxHeight: 280,
              borderRadius: RADIUS.md,
              backgroundColor: '#000',
            },
          })}
        </View>
      );
    }
  }

  if (type === 'video') {
    return (
      <TouchableOpacity style={styles.linkCard} onPress={openLink} activeOpacity={0.85}>
        <Text style={styles.linkIcon}>▶</Text>
        <View style={styles.linkInfo}>
          <Text style={styles.linkTitle}>צפייה בסרטון</Text>
          <Text style={styles.linkUrl} numberOfLines={1}>{url}</Text>
        </View>
      </TouchableOpacity>
    );
  }

  return (
    <TouchableOpacity style={styles.linkCard} onPress={openLink} activeOpacity={0.85}>
      <Text style={styles.linkIcon}>🔗</Text>
      <View style={styles.linkInfo}>
        <Text style={styles.linkTitle}>{getAttachmentLabel(type)}</Text>
        <Text style={styles.linkUrl} numberOfLines={2}>{url}</Text>
      </View>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  container: {
    marginTop: SPACING.sm,
    borderRadius: RADIUS.md,
    overflow: 'hidden',
    backgroundColor: '#000',
  },
  imageWrap: {
    marginTop: SPACING.sm,
    borderRadius: RADIUS.md,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  image: {
    width: '100%',
    height: 220,
    backgroundColor: COLORS.background,
  },
  linkCard: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    backgroundColor: COLORS.background,
    borderRadius: RADIUS.md,
    padding: SPACING.md,
    marginTop: SPACING.sm,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  linkIcon: { fontSize: 24, marginLeft: SPACING.sm },
  linkInfo: { flex: 1 },
  linkTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.primary,
    textAlign: 'right',
    writingDirection: 'rtl',
  },
  linkUrl: {
    fontSize: 12,
    color: COLORS.textSecondary,
    textAlign: 'right',
    writingDirection: 'rtl',
    marginTop: 2,
  },
});

export default MediaPreview;
