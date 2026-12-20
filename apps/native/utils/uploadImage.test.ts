import { uploadBytes } from 'firebase/storage';
import { MAX_UPLOAD_BYTES, UploadError, uploadErrorMessage, uploadImageToFirebase } from './uploadImage';

jest.mock('../firebaseConfig', () => ({ auth: { currentUser: { uid: 'u1' } }, storage: {} }));
jest.mock('firebase/storage', () => ({
  ref: jest.fn(() => ({})),
  uploadBytes: jest.fn(async () => ({ ref: {} })),
  getDownloadURL: jest.fn(async () => 'https://example.com/img'),
}));

function mockPickedFile(size: number, type: string) {
  global.fetch = jest.fn(async () => ({ blob: async () => ({ size, type }) })) as unknown as typeof fetch;
}

describe('uploadImageToFirebase', () => {
  beforeEach(() => {
    (uploadBytes as jest.Mock).mockClear();
  });

  it('refuses images at or over 5 MB with a message naming the limit', async () => {
    mockPickedFile(MAX_UPLOAD_BYTES, 'image/jpeg');
    const err = await uploadImageToFirebase('file:///big.jpg').catch((e) => e);
    expect(err).toBeInstanceOf(UploadError);
    expect(err.message).toContain('under 5 MB');
    expect(uploadBytes).not.toHaveBeenCalled();
  });

  it('uploads smaller images with an image content type', async () => {
    mockPickedFile(1000, '');
    await expect(uploadImageToFirebase('file:///small.jpg')).resolves.toBe('https://example.com/img');
    expect(uploadBytes).toHaveBeenCalledWith(expect.anything(), expect.anything(), { contentType: 'image/jpeg' });
  });

  it.each([[0, 'image/jpeg'], [100, 'text/html'], [100, 'image/SVG+xml']] as const)(
    'rejects empty or unsupported uploads (%i, %s)', async (size, type) => {
      mockPickedFile(size, type);
      await expect(uploadImageToFirebase('file:///sample')).rejects.toBeInstanceOf(UploadError);
      expect(uploadBytes).not.toHaveBeenCalled();
    },
  );

  it('shows UploadError messages and hides others', () => {
    expect(uploadErrorMessage(new UploadError('Too big'), 'fallback')).toBe('Too big');
    expect(uploadErrorMessage(new Error('storage/unauthorized'), 'fallback')).toBe('fallback');
  });
});
