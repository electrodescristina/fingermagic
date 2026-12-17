'use strict';
const assert=require('node:assert/strict'),S=require('./sigils.js');
let count=0;
for(const frame of S.frames)for(const figure of S.forms)for(const hue of Object.keys(S.hues))
 for(const heart of S.hearts)for(const runes of [0,6,12]){
  const cfg={frame,figure,hue,heart,runes};
  const xml=S.svg(cfg);
  assert(!/NaN|Infinity|undefined|<image |<script |xlink:href/i.test(xml));
  assert(xml.includes('data-part="figure"')&&xml.includes('fill="none"'));
  assert.equal(S.geometry({...cfg,mini:true}).band,'');
  assert(!S.svg(cfg,{flat:true}).includes('<filter'));
  count++;
 }
for(const element of S.elements)for(const glyph of S.glyphs){
 const p=S.recipe(element,glyph);
 assert.equal(p.hue,element);assert.equal(p.figure,glyph);
}
console.log('Checked',count,'configurations and nine presets.');
