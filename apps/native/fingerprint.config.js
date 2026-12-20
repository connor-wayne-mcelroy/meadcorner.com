const chunks = new WeakMap();

// Play submission settings do not affect native code. Keep the same input
// as the 1.2.7 builds while still fingerprinting the entire build profile.
module.exports = {
  fileHookTransform(source, chunk, isEndOfFile) {
    if (source.type !== 'file' || source.filePath !== 'eas.json') return chunk;
    if (!isEndOfFile) {
      if (!chunks.has(source)) chunks.set(source, []);
      chunks.get(source).push(chunk);
      return null;
    }
    const raw = Buffer.concat(chunks.get(source) ?? []).toString('utf8');
    chunks.delete(source);
    const config = JSON.parse(raw);
    if (!config.submit?.production?.android) return raw;
    delete config.submit.production.android;
    const newline = raw.includes('\r\n') ? '\r\n' : '\n';
    return (JSON.stringify(config, null, 2) + '\n').replaceAll('\n', newline);
  },
};
