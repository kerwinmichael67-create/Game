/* Solo play for a standalone game page (built by scripts/build-standalone.js).
   Bloxverse's engine expects the chat around it: live rooms (window.claude), who you are, and saved data
   (window.ChatKV). On its own page there's none of that, so this stands in for them: a room with only you
   in it, a name you choose, and saves kept in this browser's storage — under the game's own prefix, so two
   standalone games (or Bloxverse) opened from the same place never share or overwrite each other's saves. */
(() => {
  const NS = (window.SOLO_NS || 'solo') + ':';
  // 1. storage: every key this page uses gets the game's prefix
  const SP = Storage.prototype, gi = SP.getItem, si = SP.setItem, ri = SP.removeItem;
  SP.getItem = function (k) { return gi.call(this, NS + k); };
  SP.setItem = function (k, v) { return si.call(this, NS + k, v); };
  SP.removeItem = function (k) { return ri.call(this, NS + k); };
  const get = (k) => { try { return localStorage.getItem(k); } catch (e) { return null; } };
  const set = (k, v) => { try { localStorage.setItem(k, v); return true; } catch (e) { return false; } };

  // 2. saved data, as the chat's key-value store would keep it
  window.ChatKV = Object.freeze({ get: async (k) => get('kv:' + k), set: async (k, v) => set('kv:' + String(k), String(v)) });

  // 3. you: a name kept on this device (the title screen lets you change it), and an id for your saves
  let uid = get('solo.id'); if (!uid) { uid = 'solo-' + Math.random().toString(36).slice(2, 12); set('solo.id', uid); }
  window.Solo = { name: () => get('solo.name') || 'Gladiator', setName: (n) => { n = String(n || '').replace(/[\u0000-\u001f]/g, '').trim().slice(0, 20); if (n) set('solo.name', n); return n; } };

  // 4. a live room with just you in it: your presence comes straight back to you, and so does what you send
  function room() {
    const peerH = new Set(), evH = new Map(); let pres = {}, at = 0;
    const me = () => Object.freeze({ peer: 'me', isMe: true, sameTab: true, presence: Object.freeze(Object.assign({}, pres)), updatedAt: at, guest: false });
    const tell = (fn, ch) => { try { fn(ch); } catch (e) { console.error(e); } };
    const R = {
      presence(patch) { pres = Object.assign({}, pres, patch); at++; const p = me(); queueMicrotask(() => { for (const fn of peerH) tell(fn, { peers: [p], joined: [], left: [], updated: [p] }); }); return Promise.resolve(); },
      onPeers(fn) { peerH.add(fn); const p = me(); queueMicrotask(() => tell(fn, { peers: [p], joined: [p], left: [], updated: [] })); return () => peerH.delete(fn); },
      on(topic, fn) { if (!evH.has(topic)) evH.set(topic, new Set()); evH.get(topic).add(fn); return () => evH.get(topic).delete(fn); },
      emit(topic, data) { const s = evH.get(topic); if (s) for (const fn of s) queueMicrotask(() => tell(fn, { peer: 'me', isMe: true, sameTab: true, data })); return Promise.resolve(); },
      join: async () => room(),
      leave: async () => { peerH.clear(); evH.clear(); },
      get peers() { return [me()]; },
    };
    return R;
  }
  const lobby = room();
  const user = { me: async () => ({ id: uid, name: window.Solo.name(), guest: false }), id: async () => uid, isOwner: () => true, canEdit: () => true, profiles: async () => ({}) };
  const claude = Object.freeze({ use: async (k) => (k === 'room' ? lobby : k === 'user' ? user : null) });
  try { Object.defineProperty(window, 'claude', { value: claude, configurable: true }); } catch (e) { window.claude = claude; }
})();
