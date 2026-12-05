import { File } from 'expo-file-system';

// Phones: read a file picked with expo-document-picker (file:// or content://) as bytes for upload.
export function readFile(uri) {
  return new File(uri).arrayBuffer();
}
