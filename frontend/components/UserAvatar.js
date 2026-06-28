import React from 'react';
import { View, Text, Image, StyleSheet } from 'react-native';
import { COLORS } from '../constants/theme';

const UserAvatar = ({ name, profilePicture, size = 44, style }) => {
  const initial = (name || '?').charAt(0).toUpperCase();
  const dimension = { width: size, height: size, borderRadius: size / 2 };

  if (profilePicture) {
    return (
      <Image
        source={{ uri: profilePicture }}
        style={[styles.avatar, dimension, style]}
        resizeMode="cover"
      />
    );
  }

  return (
    <View style={[styles.fallback, dimension, style]}>
      <Text style={[styles.initial, { fontSize: size * 0.38 }]}>{initial}</Text>
    </View>
  );
};

const styles = StyleSheet.create({
  avatar: {
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  fallback: {
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  initial: {
    color: COLORS.white,
    fontWeight: '600',
  },
});

export default UserAvatar;
