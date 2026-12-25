// bellek içi sahte Firestore: belgeler test betiğindeki sözlükte (srvGet / srvSet)
const snap = (id, v) => ({ id, exists: () => v !== null && v !== undefined, data: () => v });
const rd = async k => { const r = JSON.parse(await window.srvGet(k)); if (r && r.__err) { const e = new Error('unavailable'); e.code = 'unavailable'; throw e; } return r; };
const wr = async (k, v) => { const r = await window.srvSet(k, JSON.stringify(v)); if (r === 'err') { const e = new Error('unavailable'); e.code = 'unavailable'; throw e; } };
export const initializeFirestore = () => ({}); export const persistentLocalCache = () => ({}); export const persistentSingleTabManager = () => ({});
export const doc = (fs, ...seg) => { const p = seg.join('/'); return { path: p, id: p.split('/').pop() }; };
export const collection = (fs, ...seg) => ({ cpath: seg.join('/') });
export const getDoc = async r => snap(r.id, await rd(r.path)); export const getDocFromServer = getDoc;
export const setDoc = async (r, o, opt) => { if (opt && opt.merge) { const c = await rd(r.path); o = Object.assign({}, c || {}, o); } await wr(r.path, o); };
export const deleteDoc = async r => wr(r.path, null);
export const getDocs = async c => ({ docs: [] }); export const waitForPendingWrites = async () => {};
export const writeBatch = () => { const ops = []; return { set: (r, o) => ops.push([r.path, o]), delete: r => ops.push([r.path, null]), commit: async () => { await window.srvBatch(JSON.stringify(ops)); } }; };
