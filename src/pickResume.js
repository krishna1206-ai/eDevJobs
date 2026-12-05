import * as DocumentPicker from 'expo-document-picker';
import { Alert } from 'react-native';

const MAX_BYTES = 5 * 1024 * 1024;

// Opens the phone's file picker for a PDF or Word resume.
// Returns { name, uri, size, mimeType } or null if cancelled or rejected.
export async function pickResume() {
  const result = await DocumentPicker.getDocumentAsync({
    type: [
      'application/pdf',
      'application/msword',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    ],
    copyToCacheDirectory: true,
  });
  if (result.canceled) return null;
  const file = result.assets[0];
  if (file.size && file.size > MAX_BYTES) {
    Alert.alert('File too large', 'Please choose a resume smaller than 5 MB.');
    return null;
  }
  return { name: file.name, uri: file.uri, size: file.size || 0, mimeType: file.mimeType || '' };
}
