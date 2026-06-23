export const ATTACHMENT_TYPES = {
  image: { value: 'image', label: 'תמונה', icon: '🖼️', placeholder: 'https://example.com/image.jpg' },
  pdf: { value: 'pdf', label: 'PDF', icon: '📄', placeholder: 'https://example.com/file.pdf' },
  video: { value: 'video', label: 'סרטון', icon: '▶️', placeholder: 'https://youtube.com/... או .mp4' },
  link: { value: 'link', label: 'קישור', icon: '🔗', placeholder: 'https://...' },
};

export const detectAttachmentType = (url) => {
  if (!url?.trim()) return '';
  const lower = url.toLowerCase();
  if (/\.(jpg|jpeg|png|gif|webp|bmp)(\?|$)/i.test(lower)) return 'image';
  if (/\.pdf(\?|$)/i.test(lower)) return 'pdf';
  if (/youtube|youtu\.be|vimeo|\.mp4|\.webm|\.ogg(\?|$)/i.test(lower)) return 'video';
  return 'link';
};

export const getAttachmentLabel = (type) =>
  ATTACHMENT_TYPES[type]?.label || 'קובץ מצורף';
