/* ==========================================================================
   بيلا للعطور | BELLA PERFUMES
   طبقة المزامنة السحابية الحية عبر Firebase Cloud Firestore & Auth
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
  getFirestore,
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

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);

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

  async createOrder(order) {
    const id = clampStr(order && order.id, 60);
    const createdAt = clampStr((order && order.createdAt) || new Date().toISOString(), 40);
    const c = (order && order.customer) || {};
    const items = Array.isArray(order && order.items)
      ? order.items.slice(0, 50).map(sanitizeOrderItem)
      : [];

    const payload = {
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

    await setDoc(doc(db, 'orders', id), payload);
    return payload;
  },

  async updateOrderStatus(orderId, status) {
    await updateDoc(doc(db, 'orders', String(orderId)), { status: String(status) });
  },

  async deleteOrder(orderId) {
    await deleteDoc(doc(db, 'orders', String(orderId)));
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
      { christmasMode: Boolean(settings && settings.christmasMode) },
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
        christmasMode: Boolean(defaultSettings && defaultSettings.christmasMode)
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
