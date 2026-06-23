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
    borderWidth: 2,
    borderColor: COLORS.white,
  },
  fallback: {
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: COLORS.white,
  },
  initial: {
    color: COLORS.white,
    fontWeight: '800',
  },
});

export default UserAvatar;
