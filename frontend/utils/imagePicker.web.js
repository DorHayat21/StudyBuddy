const MAX_IMAGE_BYTES = 800_000;

const readWebFileAsBase64 = (file) =>
  new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });

export const pickProfileImage = () =>
  new Promise((resolve) => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = 'image/*';
    input.onchange = async () => {
      const file = input.files?.[0];
      if (!file) {
        resolve(null);
        return;
      }
      if (file.size > MAX_IMAGE_BYTES) {
        resolve({ error: 'התמונה גדולה מדי. בחר/י קובץ עד 800KB' });
        return;
      }
      try {
        const base64 = await readWebFileAsBase64(file);
        resolve({ base64 });
      } catch {
        resolve({ error: 'לא ניתן לקרוא את התמונה' });
      }
    };
    input.click();
  });

export default pickProfileImage;
