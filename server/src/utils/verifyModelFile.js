import fs from 'node:fs/promises';

const GLB_MAGIC = 'glTF';

/**
 * Extension checks are trivial to spoof, so we also sniff the content:
 *  - .glb  -> binary header must start with the ASCII magic "glTF"
 *  - .gltf -> must be JSON with asset.version
 */
export async function verifyModelFile(filePath, ext) {
  if (ext === '.glb') {
    const handle = await fs.open(filePath, 'r');
    try {
      const buf = Buffer.alloc(4);
      await handle.read(buf, 0, 4, 0);
      return buf.toString('ascii') === GLB_MAGIC;
    } finally {
      await handle.close();
    }
  }
  try {
    const json = JSON.parse(await fs.readFile(filePath, 'utf8'));
    return Boolean(json?.asset?.version);
  } catch {
    return false;
  }
}
