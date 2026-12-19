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

test('每隻島民依原存檔編號對應自己的模型服裝與縮圖', async () => {
  const { default: designs } = await import('../patterns.js');
  const cats = makeCats();
  assert.equal(designs.length, cats.length + 3);
  const appearances = new Set();
  for (const cat of cats) {
    const { id, name, key, variant, charmName, ...look } = designs[cat.index];
    assert.deepEqual([id, name, key], [cat.index, cat.name, cat.coatKey]);
    appearances.add(JSON.stringify(look));
  }
  assert.equal(appearances.size, cats.length);
  assert.deepEqual(designs.slice(cats.length).map(p => p.name), ['教練', '貓貓老師', '島主']);
  const images = await Promise.all(cats.map(cat => portrait(cat.index)));
  assert.equal(new Set(images).size, cats.length);
});

test('壓縮模型和遠景索引相符，網頁不必載入原始模型', async () => {
  const { default: lod } = await import('../lod.js');
  for (const name of ['Apricot', 'Tung']) {
    const file = await readFile(new URL('../' + name + '-webp.glb', import.meta.url));
    assert.equal(file.toString('ascii', 0, 4), 'glTF');
    assert.equal(file.readUInt32LE(4), 2);
    assert.equal(file.readUInt32LE(8), file.length);
    const doc = JSON.parse(file.toString('utf8', 20, 20 + file.readUInt32LE(12)));
    assert.ok(doc.extensionsUsed.includes('EXT_meshopt_compression'));
    assert.ok(doc.images.every(image => image.mimeType === 'image/webp' && image.bufferView != null));
    if (name !== 'Apricot') continue;
    assert.equal(doc.meshes.length, lod.length);
    for (const [index, mesh] of doc.meshes.entries()) {
      const [full, reduced, encoded] = lod[index];
      assert.equal(doc.accessors[mesh.primitives[0].indices].count, full);
      assert.ok(reduced > 0 && reduced <= full && encoded.length > 0);
    }
  }
});
