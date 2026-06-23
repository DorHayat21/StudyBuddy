import * as ImagePicker from 'expo-image-picker';

const MAX_IMAGE_BYTES = 800_000;

export const pickProfileImage = async () => {
  const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
  if (!permission.granted) {
    return { error: 'נדרשת הרשאת גישה לגלריה' };
  }

  const result = await ImagePicker.launchImageLibraryAsync({
    mediaTypes: ImagePicker.MediaTypeOptions.Images,
    allowsEditing: true,
    aspect: [1, 1],
    quality: 0.6,
    base64: true,
  });

  if (result.canceled || !result.assets?.[0]) return null;

  const asset = result.assets[0];
  const mime = asset.mimeType || 'image/jpeg';
  const base64 = asset.base64
    ? `data:${mime};base64,${asset.base64}`
    : asset.uri;

  if (base64.length > MAX_IMAGE_BYTES * 1.4) {
    return { error: 'התמונה גדולה מדי. בחר/י תמונה קטנה יותר' };
  }

  return { base64 };
};

export default pickProfileImage;
