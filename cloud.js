/* ==========================================================================
   بيلا للعطور | BELLA PERFUMES
   طبقة المزامنة السحابية الحية عبر Firebase Cloud Firestore & Auth
   مع دعم Long-Polling + Firestore HTTPS REST API الاحتياطي لضمان العمل
   على جميع شبكات الهاتف والواي فاي في العراق
   Project: bella-perfumes-iq-c0fe8
   ========================================================================== */

import { initializeApp } from 'https://www.gstatic.com/firebasejs/11.6.1/firebase-app.js';
import {
  getAuth,
  signInWithEmailAndPassword,
  signOut,
  onAuthStateChanged
} from 'https://www.gstatic.com/firebasejs/11.6.1/firebase-auth.js';
import {
  initializeFirestore,
  collection,
  doc,
  getDoc,
  getDocs,
  setDoc,
  updateDoc,
  deleteDoc,
  onSnapshot,
  writeBatch
} from 'https://www.gstatic.com/firebasejs/11.6.1/firebase-firestore.js';

const firebaseConfig = {
  projectId: 'bella-perfumes-iq-c0fe8',
  appId: '1:631023537826:web:261031ab73a6a98e1d91fb',
  storageBucket: 'bella-perfumes-iq-c0fe8.firebasestorage.app',
  apiKey: 'AIzaSyD5MeMFAUs_qCDQGMgQVaIYINFGZMv9-_I',
  authDomain: 'bella-perfumes-iq-c0fe8.firebaseapp.com',
  messagingSenderId: '631023537826',
  measurementId: 'G-LSRRJJP130'
};

const REST_BASE = `https://firestore.googleapis.com/v1/projects/${firebaseConfig.projectId}/databases/(default)/documents`;

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
// Force long-polling to prevent WebChannel hangs/aborts on mobile carriers & proxies
const db = initializeFirestore(app, {
  experimentalForceLongPolling: true,
  useFetchStreams: false
});

function withTimeout(promise, ms) {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error('TIMEOUT')), ms);
    promise.then(
      (val) => { clearTimeout(timer); resolve(val); },
      (err) => { clearTimeout(timer); reject(err); }
    );
  });
}

function stripUndefined(obj) {
  const clean = {};
  Object.keys(obj || {}).forEach((k) => {
    const val = obj[k];
    if (val === undefined) return;
    if (Array.isArray(val)) {
      clean[k] = val.map((item) => (item && typeof item === 'object' ? stripUndefined(item) : item));
    } else if (val && typeof val === 'object') {
      clean[k] = stripUndefined(val);
    } else {
      clean[k] = val;
    }
  });
  return clean;
}

function clampStr(val, maxLen) {
  return String(val == null ? '' : val).trim().slice(0, maxLen);
}

function sanitizeOrderItem(it) {
  const rawImg = String((it && it.image) || '').trim();
  const safeImg = rawImg.startsWith('data:') || rawImg.length > 500 ? '' : rawImg;
  return {
    productId: clampStr(it && it.productId, 80),
    name: clampStr(it && it.name, 260),
    sizeLabel: clampStr(it && it.sizeLabel, 80),
    unitPrice: Number((it && it.unitPrice) || 0),
    quantity: Math.max(1, Math.min(50, Math.round(Number((it && it.quantity) || 1)))),
    image: safeImg
  };
}

function sortByOrder(items) {
  return items.slice().sort((a, b) => {
    const sa = typeof a.sortOrder === 'number' ? a.sortOrder : 0;
    const sb = typeof b.sortOrder === 'number' ? b.sortOrder : 0;
    return sa - sb;
  });
}

/* --------------------------------------------------------------------------
   Firestore REST v1 Encoders / Decoders (Zero WebChannel dependency)
   -------------------------------------------------------------------------- */
function toFirestoreValue(val) {
  if (val === null || val === undefined) return { nullValue: null };
  if (typeof val === 'boolean') return { booleanValue: val };
  if (typeof val === 'number') {
    if (Number.isInteger(val)) return { integerValue: String(val) };
    return { doubleValue: val };
  }
  if (typeof val === 'string') return { stringValue: val };
  if (Array.isArray(val)) {
    return { arrayValue: { values: val.map(toFirestoreValue) } };
  }
  if (typeof val === 'object') {
    return { mapValue: { fields: toFirestoreFields(val) } };
  }
  return { stringValue: String(val) };
}

function toFirestoreFields(obj) {
  const fields = {};
  Object.keys(obj || {}).forEach((k) => {
    if (obj[k] !== undefined) {
      fields[k] = toFirestoreValue(obj[k]);
    }
  });
  return fields;
}

function fromFirestoreValue(v) {
  if (!v || typeof v !== 'object') return null;
  if ('stringValue' in v) return v.stringValue;
  if ('integerValue' in v) return Number(v.integerValue);
  if ('doubleValue' in v) return Number(v.doubleValue);
  if ('booleanValue' in v) return Boolean(v.booleanValue);
  if ('nullValue' in v) return null;
  if ('timestampValue' in v) return v.timestampValue;
  if ('arrayValue' in v) {
    return Array.isArray(v.arrayValue && v.arrayValue.values)
      ? v.arrayValue.values.map(fromFirestoreValue)
      : [];
  }
  if ('mapValue' in v) {
    const out = {};
    const f = (v.mapValue && v.mapValue.fields) || {};
    Object.keys(f).forEach((k) => { out[k] = fromFirestoreValue(f[k]); });
    return out;
  }
  return null;
}

function fromFirestoreDoc(docObj) {
  const out = {};
  const f = (docObj && docObj.fields) || {};
  Object.keys(f).forEach((k) => { out[k] = fromFirestoreValue(f[k]); });
  if (!out.id && docObj && docObj.name) {
    const parts = String(docObj.name).split('/');
    out.id = parts[parts.length - 1];
  }
  return out;
}

async function getAdminIdToken() {
  if (!auth.currentUser) {
    throw new Error('NOT_AUTHENTICATED');
  }
  return auth.currentUser.getIdToken();
}

function buildOrderPayload(order) {
  const id = clampStr(order && order.id, 60);
  const createdAt = clampStr((order && order.createdAt) || new Date().toISOString(), 40);
  const c = (order && order.customer) || {};
  const items = Array.isArray(order && order.items)
    ? order.items.slice(0, 50).map(sanitizeOrderItem)
    : [];

  return {
    id,
    createdAt,
    status: 'pending',
    customer: {
      fullName: clampStr(c.fullName, 120),
      phone: clampStr(c.phone, 30),
      governorate: clampStr(c.governorate, 60),
      address: clampStr(c.address, 400),
      notes: clampStr(c.notes, 400)
    },
    items,
    total: Number((order && order.total) || 0),
    paymentMethod: clampStr((order && order.paymentMethod) || 'الدفع عند الاستلام', 80)
  };
}

const BellaCloud = {
  isReady: true,
  projectId: firebaseConfig.projectId,

  async signInAdmin(username, password) {
    const rawUser = String(username || '').trim().toLowerCase();
    const rawPass = String(password || '');
    if (!rawUser || !rawPass) {
      throw new Error('MISSING_CREDENTIALS');
    }
    const email = rawUser.includes('@') ? rawUser : `${rawUser}@bellaperfumes.admin`;
    const pwd = rawPass.endsWith('#bella') ? rawPass : `${rawPass}#bella`;
    const cred = await signInWithEmailAndPassword(auth, email, pwd);
    return cred.user;
  },

  async signOutAdmin() {
    await signOut(auth);
  },

  isAdminSignedIn() {
    return Boolean(auth.currentUser);
  },

  onAuthChange(cb) {
    return onAuthStateChanged(auth, cb);
  },

  subscribeProducts(cb, onErr) {
    return onSnapshot(
      collection(db, 'products'),
      (snap) => {
        const items = [];
        snap.forEach((d) => items.push(d.data()));
        cb(sortByOrder(items), { empty: snap.empty });
      },
      (err) => {
        if (onErr) onErr(err);
      }
    );
  },

  subscribeSlides(cb, onErr) {
    return onSnapshot(
      collection(db, 'slides'),
      (snap) => {
        const items = [];
        snap.forEach((d) => items.push(d.data()));
        cb(sortByOrder(items), { empty: snap.empty });
      },
      (err) => {
        if (onErr) onErr(err);
      }
    );
  },

  subscribeSettings(cb, onErr) {
    return onSnapshot(
      doc(db, 'settings', 'store'),
      (snap) => {
        cb(snap.exists() ? snap.data() : null, { exists: snap.exists() });
      },
      (err) => {
        if (onErr) onErr(err);
      }
    );
  },

  subscribeOrders(cb, onErr) {
    return onSnapshot(
      collection(db, 'orders'),
      (snap) => {
        const items = [];
        snap.forEach((d) => items.push(d.data()));
        items.sort((a, b) => String(b.createdAt || '').localeCompare(String(a.createdAt || '')));
        cb(items);
      },
      (err) => {
        if (onErr) onErr(err);
      }
    );
  },

  // Direct HTTPS REST fetch — bulletproof fallback when WebChannel is paused/slow
  async fetchOrdersOnce() {
    const token = await getAdminIdToken();
    const res = await fetch(`${REST_BASE}/orders?pageSize=200`, {
      method: 'GET',
      cache: 'no-store',
      headers: {
        Authorization: `Bearer ${token}`
      }
    });
    if (!res.ok) {
      throw new Error(`HTTP_${res.status}`);
    }
    const json = await res.json();
    const docs = Array.isArray(json.documents) ? json.documents : [];
    const items = docs.map(fromFirestoreDoc);
    items.sort((a, b) => String(b.createdAt || '').localeCompare(String(a.createdAt || '')));
    return items;
  },

  // Create order directly via HTTPS REST first fallback (or SDK with 6s timeout)
  async createOrder(order) {
    const payload = buildOrderPayload(order);
    try {
      await withTimeout(setDoc(doc(db, 'orders', payload.id), payload), 6000);
      return payload;
    } catch (_sdkErr) {
      const url = `${REST_BASE}/orders?documentId=${encodeURIComponent(payload.id)}`;
      const res = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ fields: toFirestoreFields(payload) })
      });
      if (!res.ok) {
        const errText = await res.text().catch(() => '');
        throw new Error(`REST_CREATE_FAILED_${res.status}: ${errText}`);
      }
      return payload;
    }
  },

  async updateOrderStatus(orderId, status) {
    const oid = String(orderId);
    const st = String(status);
    try {
      await withTimeout(updateDoc(doc(db, 'orders', oid), { status: st }), 6000);
    } catch (_sdkErr) {
      const token = await getAdminIdToken();
      const url = `${REST_BASE}/orders/${encodeURIComponent(oid)}?updateMask.fieldPaths=status`;
      const res = await fetch(url, {
        method: 'PATCH',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ fields: toFirestoreFields({ status: st }) })
      });
      if (!res.ok) throw new Error(`REST_UPDATE_FAILED_${res.status}`);
    }
  },

  async deleteOrder(orderId) {
    const oid = String(orderId);
    try {
      await withTimeout(deleteDoc(doc(db, 'orders', oid)), 6000);
    } catch (_sdkErr) {
      const token = await getAdminIdToken();
      const url = `${REST_BASE}/orders/${encodeURIComponent(oid)}`;
      const res = await fetch(url, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` }
      });
      if (!res.ok) throw new Error(`REST_DELETE_FAILED_${res.status}`);
    }
  },

  async saveProduct(product, sortOrder) {
    const clean = stripUndefined(product);
    if (typeof sortOrder === 'number') clean.sortOrder = sortOrder;
    await setDoc(doc(db, 'products', clean.id), clean);
  },

  async deleteProduct(productId) {
    await deleteDoc(doc(db, 'products', String(productId)));
  },

  async replaceAllProducts(products) {
    const existing = await getDocs(collection(db, 'products'));
    const keepIds = new Set(products.map((p) => p.id));
    const batch = writeBatch(db);
    existing.forEach((d) => {
      if (!keepIds.has(d.id)) {
        batch.delete(d.ref);
      }
    });
    products.forEach((p, idx) => {
      const clean = stripUndefined(p);
      clean.sortOrder = idx;
      batch.set(doc(db, 'products', clean.id), clean);
    });
    await batch.commit();
  },

  async saveSlide(slide, sortOrder) {
    const clean = stripUndefined(slide);
    if (typeof sortOrder === 'number') clean.sortOrder = sortOrder;
    await setDoc(doc(db, 'slides', clean.id), clean);
  },

  async deleteSlide(slideId) {
    await deleteDoc(doc(db, 'slides', String(slideId)));
  },

  async replaceAllSlides(slides) {
    const existing = await getDocs(collection(db, 'slides'));
    const keepIds = new Set(slides.map((s) => s.id));
    const batch = writeBatch(db);
    existing.forEach((d) => {
      if (!keepIds.has(d.id)) {
        batch.delete(d.ref);
      }
    });
    slides.forEach((s, idx) => {
      const clean = stripUndefined(s);
      clean.sortOrder = idx;
      batch.set(doc(db, 'slides', clean.id), clean);
    });
    await batch.commit();
  },

  async saveSettings(settings) {
    await setDoc(
      doc(db, 'settings', 'store'),
      {
        christmasMode: Boolean(settings && settings.christmasMode),
        halloweenMode: Boolean(settings && settings.halloweenMode)
      },
      { merge: true }
    );
  },

  async seedIfEmpty(defaultProducts, defaultSlides, defaultSettings) {
    const [prodSnap, slideSnap, settingsSnap] = await Promise.all([
      getDocs(collection(db, 'products')),
      getDocs(collection(db, 'slides')),
      getDoc(doc(db, 'settings', 'store'))
    ]);

    const batch = writeBatch(db);
    let hasWrites = false;

    if (prodSnap.empty && Array.isArray(defaultProducts) && defaultProducts.length) {
      defaultProducts.forEach((p, idx) => {
        const clean = stripUndefined(p);
        clean.sortOrder = idx;
        batch.set(doc(db, 'products', clean.id), clean);
      });
      hasWrites = true;
    }

    if (slideSnap.empty && Array.isArray(defaultSlides) && defaultSlides.length) {
      defaultSlides.forEach((s, idx) => {
        const clean = stripUndefined(s);
        clean.sortOrder = idx;
        batch.set(doc(db, 'slides', clean.id), clean);
      });
      hasWrites = true;
    }

    if (!settingsSnap.exists()) {
      batch.set(doc(db, 'settings', 'store'), {
        christmasMode: Boolean(defaultSettings && defaultSettings.christmasMode),
        halloweenMode: Boolean(defaultSettings && defaultSettings.halloweenMode)
      });
      hasWrites = true;
    }

    if (hasWrites) {
      await batch.commit();
    }
  }
};

window.BellaCloud = BellaCloud;
window.dispatchEvent(new Event('bella-cloud-ready'));
