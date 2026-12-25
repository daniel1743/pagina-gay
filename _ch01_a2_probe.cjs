/* Scratch probe CH-01 A2: inventario de los dumps de Firestore. NO es deliverable. */
const fs = require('node:fs');
const path = require('node:path');

const base = path.join(__dirname, '_auditoria_opin_firebase_supabase');
const posts = JSON.parse(fs.readFileSync(path.join(base, 'dump_opin_posts.json'), 'utf8'));
const comments = JSON.parse(fs.readFileSync(path.join(base, 'dump_opin_comments.json'), 'utf8'));

const typeOf = (v) => Object.keys(v)[0];
const idOf = (doc) => doc.name.split('/').pop();

const fieldInventory = (docs) => {
  const inv = new Map();
  docs.forEach((doc) => {
    Object.entries(doc.fields || {}).forEach(([k, v]) => {
      const t = typeOf(v);
      const entry = inv.get(k) || { types: new Set(), count: 0 };
      entry.types.add(t);
      entry.count += 1;
      inv.set(k, entry);
    });
  });
  return [...inv.entries()]
    .map(([k, v]) => `${k} [${[...v.types].join('|')}] x${v.count}`)
    .sort();
};

const intVal = (v) => Number((v && v.integerValue) || 0);
const strVal = (v) => (v && (v.stringValue || v.timestampValue)) || '';

const postDocs = posts.documents;
const commentDocs = comments.documents;

console.log('== COUNTS ==');
console.log('posts declared/actual:', posts.count, postDocs.length);
console.log('comments declared/actual:', comments.count, commentDocs.length);
console.log('total:', postDocs.length + commentDocs.length);

console.log('\n== POST IDS ==');
const postIds = postDocs.map(idOf);
console.log('unique:', new Set(postIds).size, 'dupes:', postIds.length - new Set(postIds).size);

console.log('\n== COMMENT IDS ==');
const commentIds = commentDocs.map(idOf);
console.log('unique:', new Set(commentIds).size, 'dupes:', commentIds.length - new Set(commentIds).size);

console.log('\n== POST FIELD INVENTORY ==');
console.log(fieldInventory(postDocs).join('\n'));

console.log('\n== COMMENT FIELD INVENTORY ==');
console.log(fieldInventory(commentDocs).join('\n'));

console.log('\n== METRIC SUMS (posts) ==');
const sum = (key) => postDocs.reduce((acc, d) => acc + intVal(d.fields?.[key]), 0);
console.log('viewCount:', sum('viewCount'));
console.log('likeCount:', sum('likeCount'));
console.log('reactionCount:', sum('reactionCount'));
console.log('commentCount:', sum('commentCount'));
console.log('profileClickCount:', sum('profileClickCount'));

const reactionEmojiTotals = {};
let reactionArrayEntries = 0;
let likedByEntries = 0;
postDocs.forEach((d) => {
  const rc = d.fields?.reactionCounts?.mapValue?.fields || {};
  Object.entries(rc).forEach(([emoji, v]) => {
    reactionEmojiTotals[emoji] = (reactionEmojiTotals[emoji] || 0) + intVal(v);
  });
  const reactions = d.fields?.reactions?.mapValue?.fields || {};
  Object.entries(reactions).forEach(([, v]) => {
    reactionArrayEntries += (v.arrayValue?.values || []).length;
  });
  likedByEntries += (d.fields?.likedBy?.arrayValue?.values || []).length;
});
console.log('reactionCounts emoji totals:', JSON.stringify(reactionEmojiTotals));
console.log('sum reactionCounts:', Object.values(reactionEmojiTotals).reduce((a, b) => a + b, 0));
console.log('raw reaction UID entries:', reactionArrayEntries);
console.log('likedBy UID entries:', likedByEntries);

console.log('\n== SEEDED / FLAGS (posts) ==');
const seeded = postDocs.filter((d) => d.fields?.isSeeded?.booleanValue === true).map(idOf);
console.log('isSeeded true count:', seeded.length, seeded);
const flagKeys = ['isSeeded', 'isStable', 'isActive', 'isGuest', 'isAdminReply', 'isAnonymous'];
flagKeys.forEach((k) => {
  const n = postDocs.filter((d) => d.fields?.[k]).length;
  console.log(`posts with ${k}:`, n);
});

console.log('\n== TYPES / STATUS (posts) ==');
const tally = (docs, key) => {
  const t = {};
  docs.forEach((d) => {
    const v = strVal(d.fields?.[key]) || '(none)';
    t[v] = (t[v] || 0) + 1;
  });
  return t;
};
console.log('type:', JSON.stringify(tally(postDocs, 'type')));
console.log('status:', JSON.stringify(tally(postDocs, 'status')));
console.log('color:', JSON.stringify(tally(postDocs, 'color')));
console.log('comments isAdminReply:', JSON.stringify(tally(commentDocs, 'isAdminReply')));

console.log('\n== RELATIONSHIP ==');
const postIdSet = new Set(postIds);
const orphanDocs = commentDocs.filter((d) => !postIdSet.has(strVal(d.fields?.postId)));
console.log('orphan comments:', orphanDocs.length);
console.log('orphan missing postIds:', [...new Set(orphanDocs.map((d) => strVal(d.fields?.postId)))]);
const perPost = {};
commentDocs.forEach((d) => {
  const pid = strVal(d.fields?.postId);
  perPost[pid] = (perPost[pid] || 0) + 1;
});
console.log('posts with >=1 comment doc:', Object.keys(perPost).filter((k) => postIdSet.has(k)).length);
console.log('posts with commentCount>0:', postDocs.filter((d) => intVal(d.fields?.commentCount) > 0).length);
console.log('comments missing postId:', commentDocs.filter((d) => !d.fields?.postId).length);
console.log('comments missing comment text:', commentDocs.filter((d) => !strVal(d.fields?.comment)).length);
console.log('comments missing createdAt:', commentDocs.filter((d) => !d.fields?.createdAt?.timestampValue).length);
console.log('posts missing createdAt:', postDocs.filter((d) => !d.fields?.createdAt?.timestampValue).length);
console.log('posts missing text:', postDocs.filter((d) => !strVal(d.fields?.text)).length);

console.log('\n== TIMESTAMP KEYS ==');
const tsKeys = (docs) => {
  const set = new Set();
  docs.forEach((d) => Object.entries(d.fields || {}).forEach(([k, v]) => { if (typeOf(v) === 'timestampValue') set.add(k); }));
  return [...set];
};
console.log('post timestamp keys:', tsKeys(postDocs));
console.log('comment timestamp keys:', tsKeys(commentDocs));

console.log('\n== PHONE PATTERNS ==');
const phoneRe = /(?:\+?56\s?9[\s.-]?\d{4}[\s.-]?\d{4})|(?:\b9\s?\d{4}\s?\d{4}\b)|(?:\+\d{8,15})/g;
let phoneHitsPosts = 0;
let phoneHitsComments = 0;
const samples = [];
postDocs.forEach((d) => {
  const m = JSON.stringify(d.fields).match(phoneRe);
  if (m) { phoneHitsPosts += 1; samples.push(['post', idOf(d), m, strVal(d.fields?.text)]); }
});
commentDocs.forEach((d) => {
  const m = JSON.stringify(d.fields).match(phoneRe);
  if (m) { phoneHitsComments += 1; samples.push(['comment', idOf(d), m, strVal(d.fields?.comment)]); }
});
console.log('posts with pattern:', phoneHitsPosts, 'comments with pattern:', phoneHitsComments);
console.log(JSON.stringify(samples, null, 1));

console.log('\n== IDENTITY FIELDS ==');
console.log('unique userId in posts:', new Set(postDocs.map((d) => strVal(d.fields?.userId)).filter(Boolean)).size);
console.log('unique userId in comments:', new Set(commentDocs.map((d) => strVal(d.fields?.userId)).filter(Boolean)).size);
console.log('docs with contactValue:', postDocs.filter((d) => d.fields?.contactValue).length);
console.log('docs with profileId:', postDocs.filter((d) => d.fields?.profileId).length);
console.log('createTime present posts/comments:', postDocs.filter((d) => d.createTime).length, commentDocs.filter((d) => d.createTime).length);

console.log('\n== USERNAME / AVATAR ==');
console.log('posts missing username:', postDocs.filter((d) => !strVal(d.fields?.username)).length);
console.log('posts missing avatar:', postDocs.filter((d) => !strVal(d.fields?.avatar)).length);
console.log('comments missing username:', commentDocs.filter((d) => !strVal(d.fields?.username)).length);
console.log('comments missing avatar:', commentDocs.filter((d) => !strVal(d.fields?.avatar)).length);
console.log('sample post title:', JSON.stringify(strVal(postDocs[0].fields?.title)));
