import { getResizedUrl, waitForCompressedImages } from './imageUtils';

const prefix = 'https://firebasestorage.googleapis.com/v0/b/demo.example.test/o/';
const photo = 'user_uploads%2Ftest%2Fa%20b.jpg';
const query = '?alt=media&token=synthetic%2Bsample';

it('keeps the source bucket and preserves the exact query encoding', () => {
  expect(getResizedUrl(prefix + photo + query, 256)).toBe(
    prefix + 'user_uploads%2Ftest%2Fresized%2Fa%20b_256x256.webp' + query,
  );
});

it.each([
  'http://127.0.0.1:9199/v0/b/demo.example.test/o/' + photo,
  'https://example.test/' + photo,
  prefix + 'invalid',
  prefix + '%ZZ',
  prefix + 'user_uploads%2Ftest%2F..%2Fphoto.jpg',
])('avoids probes, cross-bucket rewrites and logs for %s', async source => {
  const warn = jest.spyOn(console, 'warn').mockImplementation(() => {});
  const error = jest.spyOn(console, 'error').mockImplementation(() => {});
  const request = jest.spyOn(global, 'fetch').mockRejectedValue(new Error('unexpected request'));
  try {
    expect(getResizedUrl(source + query, 1080)).toBe(source + query);
    await waitForCompressedImages(source + query, 1);
    expect(request).not.toHaveBeenCalled();
    expect(warn).not.toHaveBeenCalled();
    expect(error).not.toHaveBeenCalled();
  } finally {
    jest.restoreAllMocks();
  }
});
