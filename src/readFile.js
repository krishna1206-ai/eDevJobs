// Web: the document picker gives a blob: or data: URL, which fetch can read.
// Phones use readFile.native.js instead.
export async function readFile(uri) {
  const res = await fetch(uri);
  return res.arrayBuffer();
}
