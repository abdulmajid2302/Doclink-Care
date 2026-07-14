import { detectMimeFromBuffer, isContentAllowed } from '../utils/fileSignature.js';

const buf = (...bytes) => Buffer.from(bytes);

describe('file content validation (magic bytes)', () => {
  const png = buf(0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00);
  const jpeg = buf(0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10);
  const gif = Buffer.from('GIF89a-----', 'latin1');
  const webp = Buffer.concat([Buffer.from('RIFF', 'latin1'), buf(0, 0, 0, 0), Buffer.from('WEBP', 'latin1')]);
  const pdf = Buffer.from('%PDF-1.7\n...', 'latin1');
  const html = Buffer.from('<html><script>alert(1)</script></html>', 'latin1');
  const exe = buf(0x4d, 0x5a, 0x90, 0x00); // "MZ" Windows executable

  it('detects real image/pdf types from bytes', () => {
    expect(detectMimeFromBuffer(png)).toBe('image/png');
    expect(detectMimeFromBuffer(jpeg)).toBe('image/jpeg');
    expect(detectMimeFromBuffer(gif)).toBe('image/gif');
    expect(detectMimeFromBuffer(webp)).toBe('image/webp');
    expect(detectMimeFromBuffer(pdf)).toBe('application/pdf');
  });

  it('rejects disguised/unknown content', () => {
    expect(detectMimeFromBuffer(html)).toBeNull();
    expect(detectMimeFromBuffer(exe)).toBeNull();
    expect(detectMimeFromBuffer(Buffer.from([]))).toBeNull();
  });

  it('accepts a file only when its real content is in the allow-list', () => {
    const imageAllow = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];
    expect(isContentAllowed(jpeg, imageAllow)).toBe(true);
    expect(isContentAllowed(png, imageAllow)).toBe(true);
    // PDF content not allowed for an image-only field
    expect(isContentAllowed(pdf, imageAllow)).toBe(false);
    // Executable renamed as .png is rejected on content
    expect(isContentAllowed(exe, imageAllow)).toBe(false);
    expect(isContentAllowed(html, imageAllow)).toBe(false);
  });

  it('treats image/jpg and image/jpeg as equivalent', () => {
    expect(isContentAllowed(jpeg, ['image/jpg'])).toBe(true);
  });
});
