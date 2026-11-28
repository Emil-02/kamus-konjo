import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { cari } from '../src/kamus.ts';
import { pilihEntri } from '../scripts/koleksi.mjs';
const draft = {
  id: 'k0001', kata: 'KATA UJI', arti: 'contoh / sampel', sumber: 'fixture',
  status: 'draf', ragam: null, contoh: null, audio: null
};

test('pencarian dua arah, kapitalisasi, sinonim dan urutan hasil', () => {
  assert.equal(cari([draft], ' kAtA Uji ')[0], draft);
  assert.equal(cari([draft], 'sampel')[0], draft);
  assert.deepEqual(cari([draft], 'zz'), []);
  const awal = { ...draft, kata: 'AWAL' };
  assert.deepEqual(cari([draft, awal], ''), [awal, draft]);
  assert.deepEqual(cari(['TAB','AB','ABA'].map(kata=>({kata,arti:'uji'})),'ab').map(e=>e.kata),['AB','ABA','TAB']);
});

test('publikasi hanya memuat entri lengkap dengan rekaman yang ada', t => {
  const dir=mkdtempSync(join(tmpdir(),'konjo-'));
  t.after(()=>rmSync(dir,{recursive:true,force:true}));
  const entry={...draft,id:'k9999',status:'terbit',ragam:'uji',contoh:{konjo:'uji',indonesia:'uji'},audio:{berkas:'uji.mp3',kredit:'uji'}};
  assert.throws(()=>pilihEntri([entry],false,dir),/audio/);
  writeFileSync(join(dir,'uji.mp3'),'fixture');
  assert.deepEqual(pilihEntri([draft,entry],false,dir),[entry]);
  assert.deepEqual(pilihEntri([draft,entry],true,dir),[draft,entry]);
  assert.throws(()=>pilihEntri([{...entry,contoh:null}],false,dir),/lengkap/);
  assert.throws(()=>pilihEntri([draft,draft],true,dir),/ganda/);
});

test('kata pertama bisa dikoreksi dan diterbitkan dengan ID yang sama', t => {
  const dir = mkdtempSync(join(tmpdir(), 'konjo-rilis-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const lain = { ...draft, id: 'k0002' };
  assert.deepEqual(pilihEntri([draft, lain], false, dir), []);

  const terbit = {
    ...draft, kata: 'EJAAN UJI', arti: 'arti uji', status: 'terbit', ragam: 'uji',
    contoh: { konjo: 'contoh uji', indonesia: 'terjemahan uji' },
    audio: { berkas: 'k0001-01.mp3', kredit: 'penutur uji' }
  };
  writeFileSync(join(dir, terbit.audio.berkas), 'fixture');
  const publik = pilihEntri([terbit, lain], false, dir);
  assert.deepEqual(publik, [terbit]);
  for (const kueri of [terbit.kata, terbit.arti]) {
    assert.equal(cari(publik, kueri)[0].id, draft.id);
  }
});
