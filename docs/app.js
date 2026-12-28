// Read the selected file locally. The expected digest is pinned to v1.4.2.
const input = document.querySelector('#apk');
const result = document.querySelector('#result');
const expected = document.querySelector('#digest').textContent.trim();
const expectedSize = 81253696;

if (window.crypto?.subtle && window.File?.prototype.arrayBuffer) {
  document.querySelector('#checker').hidden = false;
  input.addEventListener('change', async () => {
    const file = input.files[0];
    if (!file) {
      result.textContent = 'Select the downloaded APK to compare its SHA-256.';
      return;
    }
    if (file.size !== expectedSize) {
      result.textContent = 'File size differs from the v1.4.2 APK. Do not install this file.';
      return;
    }
    result.textContent = 'Checking SHA-256 on this device…';
    input.disabled = true;
    try {
      const bytes = await crypto.subtle.digest('SHA-256', await file.arrayBuffer());
      const hash = Array.from(new Uint8Array(bytes), b => b.toString(16).padStart(2, '0')).join('');
      result.textContent = hash === expected
        ? 'SHA-256 matches the published v1.4.2 APK. Check your upgrade path before installing.'
        : 'SHA-256 mismatch. Do not install this file.';
    } catch {
      result.textContent = 'Could not read this file. Compare its SHA-256 manually before installing.';
    } finally {
      input.disabled = false;
    }
  });
}
