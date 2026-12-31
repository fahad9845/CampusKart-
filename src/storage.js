import { createDemoData } from './data.js';

export const DATA_KEY = 'campuskart-demo-v1';
export const SESSION_KEY = 'campuskart-demo-session';

function isValidData(data) {
  return data?.version === 1
    && Array.isArray(data.users)
    && Array.isArray(data.products)
    && Array.isArray(data.requests);
}

export function loadData(storage = window.localStorage) {
  try {
    const saved = storage.getItem(DATA_KEY);
    if (saved === null) {
      const demoData = createDemoData();
      storage.setItem(DATA_KEY, JSON.stringify(demoData));
      return demoData;
    }

    const data = JSON.parse(saved);
    if (!isValidData(data)) throw new Error('Saved CampusKart data has an unsupported format.');
    return data;
  } catch (error) {
    throw new Error(`Could not read CampusKart data from this browser: ${error.message}`);
  }
}

export function saveData(data, storage = window.localStorage) {
  try {
    storage.setItem(DATA_KEY, JSON.stringify(data));
  } catch (error) {
    throw new Error(`Could not save CampusKart data in this browser: ${error.message}`);
  }
}

export function getSession(storage = window.localStorage) {
  return storage.getItem(SESSION_KEY);
}

export function setSession(userId, storage = window.localStorage) {
  storage.setItem(SESSION_KEY, userId);
}

export function clearLocalData(storage = window.localStorage) {
  storage.removeItem(DATA_KEY);
  storage.removeItem(SESSION_KEY);
}

export async function prepareImage(file) {
  if (!file || !['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
    throw new Error('Choose a JPEG, PNG or WebP image.');
  }
  if (file.size > 5 * 1024 * 1024) throw new Error('Choose an image smaller than 5 MB.');

  let bitmap;
  try {
    bitmap = await createImageBitmap(file);
    if (bitmap.width * bitmap.height > 25000000) throw new Error('Image dimensions must be 25 megapixels or smaller.');

    const scale = Math.min(1, 1200 / bitmap.width, 1000 / bitmap.height);
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(bitmap.width * scale));
    canvas.height = Math.max(1, Math.round(bitmap.height * scale));
    canvas.getContext('2d').drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    const image = canvas.toDataURL('image/webp', 0.82);
    if (image.length > 900000) throw new Error('This image is too large to store in browser storage. Choose a smaller image.');
    return image;
  } catch (error) {
    if (error instanceof Error && error.message.startsWith('Image ')) throw error;
    throw new Error('The selected file could not be decoded as an image.');
  } finally {
    bitmap?.close();
  }
}
