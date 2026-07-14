/**
 * Content-based file type validation (#44).
 *
 * The client-supplied MIME type and file extension can be spoofed (e.g. renaming
 * malware.exe to license.pdf). These helpers inspect the actual file bytes
 * ("magic numbers") so we accept a file only when its real content matches an
 * allowed type.
 */

// Normalize the common jpg/jpeg alias to a single canonical value.
const normalizeMime = (mime) => (mime === 'image/jpg' ? 'image/jpeg' : mime);

/**
 * Detect the real MIME type of a buffer from its signature.
 * Returns the canonical MIME string, or null if unrecognized.
 */
export const detectMimeFromBuffer = (buffer) => {
  if (!Buffer.isBuffer(buffer) || buffer.length < 4) return null;
  const b = buffer;

  // JPEG: FF D8 FF
  if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return 'image/jpeg';

  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47) return 'image/png';

  // GIF: "GIF87a" / "GIF89a"
  if (b[0] === 0x47 && b[1] === 0x49 && b[2] === 0x46 && b[3] === 0x38) return 'image/gif';

  // WEBP: "RIFF" .... "WEBP"
  if (
    b.length >= 12 &&
    b[0] === 0x52 && b[1] === 0x49 && b[2] === 0x46 && b[3] === 0x46 &&
    b[8] === 0x57 && b[9] === 0x45 && b[10] === 0x42 && b[11] === 0x50
  ) {
    return 'image/webp';
  }

  // PDF: "%PDF" — usually at offset 0, but tolerate a small amount of leading junk.
  const head = b.subarray(0, Math.min(b.length, 1024)).toString('latin1');
  if (head.includes('%PDF-')) return 'application/pdf';

  return null;
};

/**
 * True only if the buffer's real content matches one of the allowed MIME types.
 */
export const isContentAllowed = (buffer, allowedMimes = []) => {
  const detected = detectMimeFromBuffer(buffer);
  if (!detected) return false;
  return allowedMimes.map(normalizeMime).includes(detected);
};

export default isContentAllowed;
