import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { COATS, makeCats } from '../logic.js';
import { AVATARS, sanitizeProfile } from '../profile.js';

const markup = await readFile(new URL('../index.html', import.meta.url), 'utf8');

async function portrait(key) {
  const bytes = await readFile(new URL('../portraits/' + key + '.webp', import.meta.url));
  assert.equal(bytes.toString('ascii', 0, 4), 'RIFF', key);
  assert.equal(bytes.toString('ascii', 8, 12), 'WEBP', key);
  assert.equal(bytes.readUInt32LE(4), bytes.length - 8, key);
  return bytes.toString('base64');
}

test('島主卡和島主之家共用五款模型，每張縮圖對應原來的存檔代號', async () => {
  const buttons = [...markup.matchAll(/data-look="([^"]+)"[^>]*><img src="portraits\/([^"]+)\.webp"/g)];
  const ids = ['man', 'woman', 'boy', 'girl', 'cat'];
  assert.deepEqual(AVATARS.map(({ id }) => id), ids);
  assert.deepEqual(buttons.map(([, look, image]) => [look, image]), ids.map(id => [id, id]));
  for (const id of ids) assert.equal(sanitizeProfile({ avatar: id }, 100).avatar, id);
  const images = await Promise.all([...ids, 'catsuit', 'clerk'].map(portrait));
  assert.equal(new Set(images).size, images.length);
});

test('全部島民使用既有花色，領養與聊天的每種花色都有獨立縮圖', async () => {
  const cats = makeCats();
  const keys = [...new Set(cats.map(cat => cat.coatKey))];
  assert.equal(cats.length, 100);
  assert.deepEqual(keys.sort(), Object.keys(COATS).sort());
  const images = await Promise.all(keys.map(portrait));
  assert.equal(new Set(images).size, keys.length);
});
