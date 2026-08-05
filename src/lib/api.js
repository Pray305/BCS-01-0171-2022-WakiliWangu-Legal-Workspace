import { auth, db, storage, functions } from "./firebase";
import { httpsCallable } from "firebase/functions";
import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut,
  sendPasswordResetEmail,
  updatePassword,
  GoogleAuthProvider,
  signInWithPopup,
  OAuthProvider
} from "firebase/auth";
import {
  doc, getDoc, setDoc, updateDoc, collection, query, where, getDocs,
  addDoc, serverTimestamp, orderBy, limit, onSnapshot, deleteDoc,
  queryEqual, startAfter
} from "firebase/firestore";
import { ref, uploadBytesResumable, getDownloadURL } from "firebase/storage";

// Helper to sanitize UID and prevent Firebase "indexOf" errors
const getSafeUid = (u) => {
  if (!u) return null;
  const uid = u.uid || (u.user && u.user.uid) || (typeof u === 'string' ? u : null);
  return uid ? String(uid) : null;
};

export const api = {
  // --- AUTH ---
  login: async (e, p) => {
    if (!e || !p) throw new Error("auth/invalid-email");
    return await signInWithEmailAndPassword(auth, e, p);
  },
  loginWithGoogle: async () => await signInWithPopup(auth, new GoogleAuthProvider()),
  loginWithApple: async () => await signInWithPopup(auth, new OAuthProvider('apple.com')),
  logout: async () => await signOut(auth),

  register: async (email, password, role = "CLIENT", extraData = {}, verificationFiles = {}) => {
    const res = await createUserWithEmailAndPassword(auth, email, password);
    const uid = getSafeUid(res.user);
    if (!uid) throw new Error("Failed to generate user ID");

    const reg = {
      email,
      role: role || "CLIENT",
      status: role === "LAWYER" ? "PENDING" : "ACTIVE",
      createdAt: new Date().toISOString()
    };

    const colMap = { "ADMIN": "admins", "LAWYER": "lawyers", "CLIENT": "clients" };
    const col = colMap[role] || "clients";

    const profileData = {
      ...reg,
      ...extraData,
      uid,
      id: uid,
      verification_status: role === "LAWYER" ? "PENDING" : "VERIFIED"
    };

    const tasks = [];

    // Optimize lawyer registration by including files in the initial profile save
    if (role === "LAWYER" && verificationFiles) {
      const { licenseFile, stampFile, signatureFile } = verificationFiles;
      const fileConfigs = [
        { f: licenseFile, t: "LICENSE" },
        { f: stampFile, t: "STAMP" },
        { f: signatureFile, t: "SIGNATURE" }
      ];

      for (const { f, t } of fileConfigs) {
        if (f && f.cdnUrl) {
          const fileName = f.name || f.originalFilename || "document";
          profileData[`verification_file_${t.toLowerCase()}`] = f.cdnUrl;
          profileData[`verification_filename_${t.toLowerCase()}`] = fileName;

          // Also track in documents collection
          tasks.push(addDoc(collection(db, "documents"), {
            client_id: uid,
            url: f.cdnUrl,
            original_filename: fileName,
            type: `VERIFICATION_${t}`,
            status: "SUBMITTED",
            created_at: new Date().toISOString(),
            metadata: { isVerificationDoc: true, verificationType: t, source: "UPLOADCARE" }
          }));
        }
      }
    }

    tasks.push(setDoc(doc(db, "users", uid), reg));
    tasks.push(setDoc(doc(db, col, uid), profileData));

    await Promise.all(tasks);
    return profileData;
  },

  me: async (u) => {
    try {
      const uid = getSafeUid(u || auth.currentUser);
      if (!uid) return null;

      const userDocRef = doc(db, "users", uid);
      let regSnap = await getDoc(userDocRef);

      // AUTO-REPAIR: If Registry is missing but user exists in a profile collection
      if (!regSnap.exists()) {
        console.warn("Registry missing for UID:", uid, "Attempting repair...");
        const collections = ["admins", "lawyers", "clients"];
        let foundData = null;
        let foundRole = "CLIENT";

        for (const col of collections) {
          const snap = await getDoc(doc(db, col, uid));
          if (snap.exists()) {
            foundData = snap.data();
            foundRole = col === "admins" ? "ADMIN" : col === "lawyers" ? "LAWYER" : "CLIENT";
            break;
          }
        }

        if (foundData) {
          const autoReg = {
            email: foundData.email || (u && u.email),
            role: foundRole,
            status: foundData.status || "ACTIVE",
            createdAt: foundData.createdAt || new Date().toISOString()
          };
          await setDoc(userDocRef, autoReg);
          regSnap = await getDoc(userDocRef);
        } else {
          return null;
        }
      }

      const reg = regSnap.data();
      const role = reg?.role || "CLIENT";
      const colMap = { "ADMIN": "admins", "LAWYER": "lawyers", "CLIENT": "clients" };
      const col = colMap[role] || "clients";

      const profSnap = await getDoc(doc(db, col, uid));
      const profile = profSnap.exists() ? profSnap.data() : {};

      return {
        id: uid,
        uid: uid,
        ...reg,
        ...profile,
        role // Ensure role from registry wins
      };
    } catch (err) {
      console.error("API Me Fatal Error:", err);
      return null;
    }
  },

  // --- STATS & LOGS ---
  getQuickStats: async () => {
    try {
      const [cases, clients, lawyers] = await Promise.all([
        getDocs(collection(db, "cases")),
        getDocs(collection(db, "clients")),
        getDocs(query(collection(db, "lawyers"), where("verification_status", "==", "VERIFIED")))
      ]);
      return {
        cases: cases.size,
        clients: clients.size,
        lawyers: lawyers.size,
        total_cases: cases.size,
        total_clients: clients.size
      };
    } catch (e) {
      return { total_cases: 0, total_clients: 0, lawyers: 0 };
    }
  },

  getAuditLogs: async () => {
    try {
      const q = query(collection(db, "audit_logs"), orderBy("timestamp", "desc"), limit(20));
      const s = await getDocs(q);
      return s.docs.map(d => ({ id: d.id, ...d.data() }));
    } catch (e) { return []; }
  },

  logAction: async (action, details) => {
    try {
      await addDoc(collection(db, "audit_logs"), {
        action,
        details,
        user: auth.currentUser?.email || "system",
        timestamp: new Date().toISOString()
      });
    } catch (e) { console.error("Logging failed:", e); }
  },

  health: async () => ({ status: "OK", timestamp: new Date().toISOString() }),

  // --- NOTIFICATIONS ---
  subscribeNotifications: (email, callback) => {
    if (!email) return () => {};
    const q = query(collection(db, "notifications"), where("email", "==", email), orderBy("createdAt", "desc"), limit(20));
    return onSnapshot(q, (s) => callback(s.docs.map(d => ({ id: d.id, ...d.data() }))));
  },

  listNotifications: async (email) => {
    if (!email) return [];
    try {
      const q = query(collection(db, "notifications"), where("email", "==", email), orderBy("createdAt", "desc"), limit(50));
      const s = await getDocs(q);
      return s.docs.map(d => ({ id: d.id, ...d.data() }));
    } catch (e) { return []; }
  },

  markNotificationRead: async (id) => {
    await updateDoc(doc(db, "notifications", id), { read: true });
  },

  sendNotification: async (email, text, type = "GENERAL", metadata = {}) => {
    await addDoc(collection(db, "notifications"), {
      email,
      text,
      type,
      metadata,
      read: false,
      createdAt: new Date().toISOString()
    });
  },

  // --- CASES ---
  listCases: async (f = {}) => {
    let q = collection(db, "cases");
    if (f.client_id) q = query(q, where("client_id", "==", String(f.client_id)));
    if (f.status) q = query(q, where("status", "==", f.status));

    // Simple mock search if 'q' is provided (Firestore doesn't support full-text natively)
    const s = await getDocs(query(q, limit(f.limit || 50)));
    let docs = s.docs.map(d => ({ id: d.id, ...d.data() }));

    if (f.q) {
      const search = f.q.toLowerCase();
      docs = docs.filter(d =>
        (d.title && d.title.toLowerCase().includes(search)) ||
        (d.id && d.id.toLowerCase().includes(search))
      );
    }

    return { docs, lastDoc: s.docs[s.docs.length - 1] };
  },

  createCase: async (payload) => {
    const docRef = await addDoc(collection(db, "cases"), {
      ...payload,
      status: payload.status || "OPEN",
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    });
    return { id: docRef.id, ...payload };
  },

  updateCase: async (id, payload) => {
    await updateDoc(doc(db, "cases", id), {
      ...payload,
      updatedAt: new Date().toISOString()
    });
  },

  deleteCase: async (id) => {
    await deleteDoc(doc(db, "cases", id));
  },

  // --- DOCUMENTS ---
  listDocuments: async (f = {}) => {
    let q = collection(db, "documents");
    if (f.client_id) q = query(q, where("client_id", "==", String(f.client_id)));
    if (f.case_id) q = query(q, where("case_id", "==", String(f.case_id)));

    const s = await getDocs(query(q, limit(f.limit || 50)));
    return { docs: s.docs.map(d => ({ id: d.id, ...d.data() })), lastDoc: s.docs[s.docs.length - 1] };
  },

  getDocument: async (id) => {
    const snap = await getDoc(doc(db, "documents", id));
    return snap.exists() ? { id: snap.id, ...snap.data() } : null;
  },

  uploadDocument: async (clientId, file, requiresStamp, caseId, onProgress, recipientId, extra = {}) => {
    let url = file.cdnUrl;
    let path = null;

    const fileName = file.name || file.originalFilename || "document";

    if (!url) {
      path = `documents/${clientId}/${Date.now()}_${fileName}`;
      url = await api.uploadFile(file, path, onProgress);
    }

    const docData = {
      client_id: clientId,
      case_id: caseId || null,
      recipient_id: recipientId || null,
      url,
      original_filename: fileName,
      file_path: path,
      requires_stamp: !!requiresStamp,
      status: extra.status || "SUBMITTED",
      created_at: new Date().toISOString(),
      ...extra
    };

    const docRef = await addDoc(collection(db, "documents"), docData);
    return { id: docRef.id, ...docData };
  },

  listDocumentsForLawyer: async (lawyerId) => {
    try {
      const q = query(
        collection(db, "documents"),
        where("recipient_id", "==", String(lawyerId)),
        limit(50)
      );
      const s = await getDocs(q);
      return s.docs.map(d => ({ id: d.id, ...d.data() }));
    } catch (e) {
      console.error("listDocumentsForLawyer failed:", e);
      return [];
    }
  },

  updateDocumentStatus: async (id, status, meta = {}, user = null) => {
    await updateDoc(doc(db, "documents", id), {
      status,
      ...meta,
      updated_at: new Date().toISOString(),
      updated_by: user?.email || "system"
    });
  },

  // --- DRAFTING ---
  listDrafts: async (caseId) => {
    const q = query(collection(db, "drafts"), where("case_id", "==", caseId), orderBy("updatedAt", "desc"));
    const s = await getDocs(q);
    return s.docs.map(d => ({ id: d.id, ...d.data() }));
  },

  saveDraft: async (caseId, draftId, content, metadata = {}) => {
    const data = {
      case_id: caseId,
      content,
      ...metadata,
      updatedAt: new Date().toISOString(),
      lastUpdatedBy: auth.currentUser?.email || "system"
    };
    if (draftId) {
      await updateDoc(doc(db, "drafts", draftId), data);
      return { id: draftId, ...data };
    } else {
      const docRef = await addDoc(collection(db, "drafts"), { ...data, createdAt: new Date().toISOString() });
      return { id: docRef.id, ...data };
    }
  },

  deleteDraft: async (id) => {
    await deleteDoc(doc(db, "drafts", id));
  },

  subscribeDraft: (draftId, callback) => {
    if (!draftId) return () => {};
    return onSnapshot(doc(db, "drafts", draftId), (s) => {
      if (s.exists()) callback({ id: s.id, ...s.data() });
    });
  },

  // --- RESEARCH ---
  listResearchNodes: async (caseId) => {
    const q = query(collection(db, "research"), where("case_id", "==", caseId), orderBy("createdAt", "desc"));
    const s = await getDocs(q);
    return s.docs.map(d => ({ id: d.id, ...d.data() }));
  },

  saveResearchNode: async (caseId, nodeId, data) => {
    const payload = {
      case_id: caseId,
      ...data,
      updatedAt: new Date().toISOString()
    };
    if (nodeId) {
      await updateDoc(doc(db, "research", nodeId), payload);
      return { id: nodeId, ...payload };
    } else {
      const docRef = await addDoc(collection(db, "research"), { ...payload, createdAt: new Date().toISOString() });
      return { id: docRef.id, ...payload };
    }
  },

  deleteResearchNode: async (id) => {
    await deleteDoc(doc(db, "research", id));
  },

  // --- MESSAGES ---
  sendMessage: async (payload) => {
    await addDoc(collection(db, "messages"), {
      ...payload,
      createdAt: new Date().toISOString()
    });
  },

  subscribeMessages: (caseId, callback) => {
    if (!caseId) return () => {};
    const q = query(
      collection(db, "messages"),
      where("case_id", "==", caseId),
      orderBy("createdAt", "asc")
    );
    return onSnapshot(q, (s) => callback(s.docs.map(d => ({ id: d.id, ...d.data() }))));
  },

  listMessages: async (f = {}) => {
    let q = collection(db, "messages");
    if (f.recipient_id) q = query(q, where("recipient_id", "==", f.recipient_id));
    if (f.case_id) q = query(q, where("case_id", "==", f.case_id));
    const s = await getDocs(query(q, orderBy("createdAt", "desc"), limit(f.limit || 50)));
    return s.docs.map(d => ({ id: d.id, ...d.data() }));
  },

  // --- FINANCIALS ---
  subscribeOrders: (f = {}, callback) => {
    let q = collection(db, "orders");
    if (f.client_id) q = query(q, where("client_id", "==", String(f.client_id)));
    // Note: requires index if both client_id and createdAt are used
    const qFinal = query(q, orderBy("createdAt", "desc"), limit(f.limit || 50));
    return onSnapshot(qFinal, (s) => {
      callback({
        docs: s.docs.map(d => ({ id: d.id, ...d.data() })),
        lastDoc: s.docs[s.docs.length - 1]
      });
    });
  },

  listAllOrders: async (f = {}) => {
    let q = collection(db, "orders");
    if (f.client_id) q = query(q, where("client_id", "==", String(f.client_id)));

    const s = await getDocs(query(q, limit(f.limit || 50)));
    return { docs: s.docs.map(d => ({ id: d.id, ...d.data() })), lastDoc: s.docs[s.docs.length - 1] };
  },

  createOrder: async (payload) => {
    const docRef = await addDoc(collection(db, "orders"), {
      ...payload,
      createdAt: new Date().toISOString()
    });
    return { id: docRef.id, ...payload };
  },

  updateOrderStatus: async (id, status) => {
    await updateDoc(doc(db, "orders", id), { status });
  },

  listPayments: async (orderId = null) => {
    let q = collection(db, "payments");
    if (orderId) q = query(q, where("order_id", "==", orderId));
    const s = await getDocs(q);
    return s.docs.map(d => ({ id: d.id, ...d.data() }));
  },

  createPayment: async (payload) => {
    await addDoc(collection(db, "payments"), {
      ...payload,
      createdAt: new Date().toISOString()
    });
  },

  initiateMobilePayment: async (amount, phoneNumber, caseId, orderId) => {
    const paymentId = `PAY-${Date.now()}`;
    const pData = {
      payment_id: paymentId,
      order_id: orderId || null,
      case_id: caseId || null,
      amount,
      phone: phoneNumber,
      status: "PENDING",
      method: "MOBILE_MONEY",
      createdAt: new Date().toISOString()
    };

    await addDoc(collection(db, "payments"), pData);

    // Simulate STK Push async response
    setTimeout(async () => {
      const q = query(collection(db, "payments"), where("payment_id", "==", paymentId), limit(1));
      const s = await getDocs(q);
      if (!s.empty) {
        const pDoc = s.docs[0];
        await updateDoc(doc(db, "payments", pDoc.id), {
          status: "COMPLETED",
          completedAt: new Date().toISOString()
        });

        if (orderId) {
          await updateDoc(doc(db, "orders", orderId), {
            status: "PAID",
            updatedAt: new Date().toISOString()
          });
        }
      }
    }, 5000);

    return { status: "REQUEST_SENT", paymentId };
  },

  // --- DIRECTORY ---
  listClients: async (lim = 200) => {
    const s = await getDocs(query(collection(db, "clients"), limit(lim)));
    return s.docs.map(d => ({ id: d.id, ...d.data() }));
  },

  getClientByEmail: async (email) => {
    if (!email) return null;
    const q = query(collection(db, "clients"), where("email", "==", email), limit(1));
    const s = await getDocs(q);
    return s.empty ? null : { id: s.docs[0].id, ...s.docs[0].data() };
  },

  listVerifiedLawyers: async () => {
    const q = query(collection(db, "lawyers"), where("verification_status", "==", "VERIFIED"));
    const s = await getDocs(q);
    return s.docs.map(d => ({ id: d.id, ...d.data() }));
  },

  listAllLawyers: async () => {
    const s = await getDocs(collection(db, "lawyers"));
    return s.docs.map(d => ({ id: d.id, ...d.data() }));
  },

  subscribeVerifiedLawyers: (callback) => {
    const q = query(collection(db, "lawyers"), where("verification_status", "==", "VERIFIED"));
    return onSnapshot(q, (s) => callback(s.docs.map(d => ({ id: d.id, ...d.data() }))));
  },

  subscribeAllLawyers: (callback) => {
    const q = query(collection(db, "lawyers"), orderBy("createdAt", "desc"));
    return onSnapshot(q, (s) => callback(s.docs.map(d => ({ id: d.id, ...d.data() }))));
  },

  listAllUsers: async (f = {}) => {
    // This is for Admin to see everyone across the Registry
    const s = await getDocs(query(collection(db, "users"), limit(f.limit || 100)));
    const registryUsers = s.docs.map(d => ({ id: d.id, ...d.data() }));

    // Hydrate with profile data
    const hydrated = await Promise.all(registryUsers.map(async u => {
      const colMap = { "ADMIN": "admins", "LAWYER": "lawyers", "CLIENT": "clients" };
      const col = colMap[u.role] || "clients";
      const prof = await getDoc(doc(db, col, u.id));
      return { ...u, ...(prof.exists() ? prof.data() : {}) };
    }));

    return { docs: hydrated };
  },

  // --- SERVICES ---
  listServices: async () => {
    const s = await getDocs(collection(db, "services"));
    return s.docs.map(d => ({ id: d.id, ...d.data() }));
  },

  // --- PASSWORD RESETS (Admin) ---
  listPasswordResetRequests: async (status = "PENDING") => {
    const q = query(collection(db, "password_resets"), where("status", "==", status));
    const s = await getDocs(q);
    return s.docs.map(d => ({ id: d.id, ...d.data() }));
  },

  // --- EMERGENCY & LEGAL AID ---
  listEmergencyRequests: async () => {
    try {
      const q = query(collection(db, "emergency_requests"), orderBy("createdAt", "desc"), limit(50));
      const s = await getDocs(q);
      return s.docs.map(d => ({ id: d.id, ...d.data() }));
    } catch (e) { return []; }
  },

  updateEmergencyRequest: async (id, status) => {
    await updateDoc(doc(db, "emergency_requests", id), { status, updatedAt: new Date().toISOString() });
  },

  listLegalAidRequests: async () => {
    try {
      const q = query(collection(db, "legal_aid_requests"), orderBy("createdAt", "desc"), limit(50));
      const s = await getDocs(q);
      return s.docs.map(d => ({ id: d.id, ...d.data() }));
    } catch (e) { return []; }
  },

  updateLegalAidRequest: async (id, status, notes = "") => {
    await updateDoc(doc(db, "legal_aid_requests", id), {
      status,
      admin_notes: notes,
      updatedAt: new Date().toISOString()
    });
  },

  // --- CALENDAR & CONFLICTS ---
  listCalendarEvents: async (f = {}) => {
    try {
      let q = collection(db, "calendar_events");
      if (f.userId) q = query(q, where("participants", "array-contains", f.userId));
      if (f.case_id) q = query(q, where("case_id", "==", f.case_id));
      const s = await getDocs(query(q, limit(100)));
      return s.docs.map(d => ({ id: d.id, ...d.data() }));
    } catch (e) { return []; }
  },

  createCalendarEvent: async (payload) => {
    const docRef = await addDoc(collection(db, "calendar_events"), {
      ...payload,
      createdAt: new Date().toISOString()
    });
    return { id: docRef.id, ...payload };
  },

  deleteCalendarEvent: async (id) => {
    await deleteDoc(doc(db, "calendar_events", id));
  },

  checkConflicts: async (partyA, partyB) => {
    console.log("Checking conflicts for:", partyA, "vs", partyB);
    // Real implementation would search 'cases' for these names
    return { matches: [], status: "CLEAR" };
  },

  // --- HELPERS & ADMIN ---
  uploadFile: (file, path, onProgress) => {
    return new Promise((resolve, reject) => {
      const storageRef = ref(storage, path);
      const uploadTask = uploadBytesResumable(storageRef, file);
      uploadTask.on('state_changed',
        (s) => onProgress && onProgress((s.bytesTransferred / s.totalBytes) * 100),
        reject,
        () => getDownloadURL(uploadTask.snapshot.ref).then(resolve)
      );
    });
  },

  uploadVerificationDoc: async (uid, file, type = "LICENSE") => {
    const fileName = file.name || file.originalFilename || "document";
    let url = file.cdnUrl;
    let path = null;

    if (!url) {
      path = `verification/${uid}/${type}_${Date.now()}_${fileName}`;
      url = await api.uploadFile(file, path);
    }

    // Parallelize Firestore writes for speed
    await Promise.all([
      updateDoc(doc(db, "lawyers", uid), {
        [`verification_file_${type.toLowerCase()}`]: url,
        [`verification_filename_${type.toLowerCase()}`]: fileName,
        updatedAt: new Date().toISOString()
      }),
      addDoc(collection(db, "documents"), {
        client_id: uid,
        url,
        original_filename: fileName,
        file_path: path,
        type: `VERIFICATION_${type}`,
        status: "SUBMITTED",
        created_at: new Date().toISOString(),
        metadata: {
          isVerificationDoc: true,
          verificationType: type,
          source: url === file.cdnUrl ? "UPLOADCARE" : "FIREBASE_STORAGE"
        }
      })
    ]);
  },

  getInvoice: async (id) => {
    const snap = await getDoc(doc(db, "orders", id));
    return snap.exists() ? { id: snap.id, ...snap.data() } : null;
  },

  updateMyProfile: async (payload) => {
    const uid = auth.currentUser?.uid;
    if (!uid) return null;
    const userRef = doc(db, "users", uid);
    const regSnap = await getDoc(userRef);
    if (!regSnap.exists()) return null;

    const reg = regSnap.data();
    const colMap = { "ADMIN": "admins", "LAWYER": "lawyers", "CLIENT": "clients" };
    const col = colMap[reg?.role] || "clients";

    await updateDoc(doc(db, col, uid), { ...payload, updatedAt: new Date().toISOString() });
    return { id: uid, ...payload };
  },

  createAdminUser: async (data) => {
    console.log("Admin Creation requested:", data);
    // Note: Actual Auth creation needs Admin SDK / Cloud Function
    await addDoc(collection(db, "admins"), { ...data, createdAt: new Date().toISOString() });
  },

  updateAdminUser: async (id, data) => {
    await updateDoc(doc(db, "admins", id), { ...data, updatedAt: new Date().toISOString() });
  },

  deleteAdminUser: async (id) => {
    await deleteDoc(doc(db, "users", id));
    await deleteDoc(doc(db, "admins", id));
  },

  forgotPassword: async (email) => {
    await sendPasswordResetEmail(auth, email);
  },

  approvePasswordResetRequest: async (id) => {
    await updateDoc(doc(db, "password_resets", id), { status: "APPROVED", resolvedAt: new Date().toISOString() });
  },

  verifyLawyer: async (id, status, notes = "") => {
    const isApproved = status === "VERIFIED";
    const newStatus = isApproved ? "ACTIVE" : "PENDING";

    // Update both Lawyer Profile and User Registry in parallel
    await Promise.all([
      updateDoc(doc(db, "lawyers", id), {
        verification_status: status,
        status: newStatus, // Update the main status to unblock UI
        admin_notes: notes,
        verifiedAt: new Date().toISOString()
      }),
      updateDoc(doc(db, "users", id), {
        status: newStatus
      })
    ]);
  },

  stampDocument: async (docId, meta) => {
    await updateDoc(doc(db, "documents", docId), {
      status: "VERIFIED",
      stamped_at: new Date().toISOString(),
      ...meta
    });
  },

  uploadStampedDocument: async (clientId, file, fileName, caseId) => {
    const name = fileName || file.name || "stamped_doc.pdf";
    const path = `stamped/${clientId}/${Date.now()}_${name}`;
    const url = await api.uploadFile(file, path);
    return { url, path };
  },

  getDecryptedDocument: async (id) => {
    const d = await api.getDocument(id);
    if (!d || !d.url) return null;
    const res = await fetch(d.url);
    return await res.blob();
  },

  getDocumentBySerial: async (serial) => {
    const q = query(collection(db, "documents"), where("stamp_serial", "==", serial), limit(1));
    const s = await getDocs(q);
    return s.empty ? null : { id: s.docs[0].id, ...s.docs[0].data() };
  },

  downloadEncryptedFile: async (fileUrl, fileName) => {
    try {
      const response = await fetch(fileUrl);
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', fileName || 'document');
      document.body.appendChild(link);
      link.click();
      link.parentNode.removeChild(link);
      window.URL.revokeObjectURL(url);
    } catch (error) {
      console.error("Download failed:", error);
    }
  },

  saveUploadcareDocument: async (clientId, file, caseId, extra) => {
     return await api.uploadDocument(clientId, file, false, caseId, null, null, extra);
  },

  getClientByNo: async (no) => {
    const q = query(collection(db, "clients"), where("client_no", "==", no), limit(1));
    const s = await getDocs(q);
    return s.empty ? null : { id: s.docs[0].id, ...s.docs[0].data() };
  },

  createClient: async (data) => {
    const docRef = await addDoc(collection(db, "clients"), {
      ...data,
      createdAt: new Date().toISOString()
    });
    return { id: docRef.id, ...data };
  },

  // --- APPOINTMENTS ---
  createAppointment: async (payload) => {
    const status = payload.status || "PENDING";
    const data = {
      ...payload,
      status,
      createdAt: new Date().toISOString()
    };
    const docRef = await addDoc(collection(db, "appointments"), data);
    const appointmentId = docRef.id;

    // If it's pre-confirmed (e.g. scheduled by advocate directly), create calendar event
    if (status === "CONFIRMED") {
      await api.createCalendarEvent({
        title: `Appointment: ${payload.category} (${payload.type})`,
        description: `Scheduled by Advocate. Category: ${payload.category}. Type: ${payload.type}`,
        start: `${payload.preferred_date}T${payload.preferred_time}`,
        type: "MEETING",
        client_id: payload.client_id,
        lawyer_id: payload.lawyer_id,
        participants: [payload.client_id, payload.lawyer_id],
        appointment_id: appointmentId
      });
    }

    return { id: appointmentId, ...data };
  },

  listAppointments: async (filters = {}) => {
    let q = collection(db, "appointments");
    if (filters.client_id) q = query(q, where("client_id", "==", filters.client_id));
    if (filters.lawyer_id) q = query(q, where("lawyer_id", "==", filters.lawyer_id));

    const s = await getDocs(query(q, orderBy("createdAt", "desc")));
    return s.docs.map(d => ({ id: d.id, ...d.data() }));
  },

  updateAppointment: async (id, data) => {
    await updateDoc(doc(db, "appointments", id), {
      ...data,
      updatedAt: new Date().toISOString()
    });
  },

  rescheduleAppointment: async (appointmentId, newDate, newTime, reason = "", initiatorRole = "LAWYER") => {
    const apptRef = doc(db, "appointments", appointmentId);
    const snap = await getDoc(apptRef);
    if (!snap.exists()) throw new Error("Appointment not found");
    const appt = snap.data();

    const newStatus = "RESCHEDULED";

    await updateDoc(apptRef, {
      preferred_date: newDate,
      preferred_time: newTime,
      reschedule_reason: reason,
      rescheduled_by: initiatorRole,
      status: newStatus,
      updatedAt: new Date().toISOString()
    });

    // Sync calendar if event exists
    const q = query(collection(db, "calendar_events"), where("appointment_id", "==", appointmentId));
    const calSnap = await getDocs(q);
    if (!calSnap.empty) {
      const tasks = calSnap.docs.map(d => updateDoc(doc(db, "calendar_events", d.id), {
        start: `${newDate}T${newTime}`,
        status: "RESCHEDULED",
        updatedAt: new Date().toISOString()
      }));
      await Promise.all(tasks);
    }

    return { id: appointmentId, ...appt, preferred_date: newDate, preferred_time: newTime };
  },

  confirmAppointment: async (appointmentId) => {
    const apptRef = doc(db, "appointments", appointmentId);
    const snap = await getDoc(apptRef);
    if (!snap.exists()) throw new Error("Appointment not found");
    const appt = snap.data();

    await updateDoc(apptRef, {
      status: "CONFIRMED",
      updatedAt: new Date().toISOString()
    });

    // Ensure calendar event is synced/created
    const q = query(collection(db, "calendar_events"), where("appointment_id", "==", appointmentId));
    const calSnap = await getDocs(q);

    if (calSnap.empty) {
      await api.createCalendarEvent({
        title: `Appointment: ${appt.category} (${appt.type})`,
        description: `Confirmed appointment. Category: ${appt.category}. Type: ${appt.type}`,
        start: `${appt.preferred_date}T${appt.preferred_time}`,
        type: "MEETING",
        client_id: appt.client_id,
        lawyer_id: appt.lawyer_id,
        participants: [appt.client_id, appt.lawyer_id],
        appointment_id: appointmentId
      });
    } else {
      const tasks = calSnap.docs.map(d => updateDoc(doc(db, "calendar_events", d.id), {
        start: `${appt.preferred_date}T${appt.preferred_time}`,
        status: "CONFIRMED",
        updatedAt: new Date().toISOString()
      }));
      await Promise.all(tasks);
    }
  },

  completeAppointment: async (appointmentId, summary = "") => {
    await updateDoc(doc(db, "appointments", appointmentId), {
      status: "COMPLETED",
      summary_notes: summary,
      completedAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    });

    // Update calendar event
    const q = query(collection(db, "calendar_events"), where("appointment_id", "==", appointmentId));
    const calSnap = await getDocs(q);
    const tasks = calSnap.docs.map(d => updateDoc(doc(db, "calendar_events", d.id), {
      status: "COMPLETED",
      updatedAt: new Date().toISOString()
    }));
    await Promise.all(tasks);
  },

  cancelAppointment: async (appointmentId, reason = "") => {
    await updateDoc(doc(db, "appointments", appointmentId), {
      status: "CANCELLED",
      cancel_reason: reason,
      cancelledAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    });

    // Delete or mark calendar event as cancelled
    const q = query(collection(db, "calendar_events"), where("appointment_id", "==", appointmentId));
    const calSnap = await getDocs(q);
    const tasks = calSnap.docs.map(d => deleteDoc(doc(db, "calendar_events", d.id)));
    await Promise.all(tasks);
  },

  subscribeAppointments: (filters, callback) => {
    let q = collection(db, "appointments");
    if (filters.client_id) q = query(q, where("client_id", "==", filters.client_id));
    if (filters.lawyer_id) q = query(q, where("lawyer_id", "==", filters.lawyer_id));

    return onSnapshot(q, (s) => {
      callback(s.docs.map(d => ({ id: d.id, ...d.data() })));
    });
  },

  sendReminder: async (appointmentId, type = "EMAIL") => {
    const snap = await getDoc(doc(db, "appointments", appointmentId));
    if (!snap.exists()) throw new Error("Appointment not found");
    const appt = snap.data();

    try {
      // Transitioned from simulation to production Cloud Function
      const sendReminderFn = httpsCallable(functions, 'sendAppointmentReminder');
      await sendReminderFn({ appointmentId, type });

      // We still log to the 'reminders' collection for audit purposes
      await addDoc(collection(db, "reminders"), {
        appointmentId,
        type,
        status: "SENT_VIA_CLOUD",
        sentAt: new Date().toISOString()
      });
    } catch (error) {
      console.error("Cloud Function Reminder Failed:", error);
      // Fallback to in-app notification if the cloud function fails
      const msg = `Reminder: Your appointment for ${appt.category} is scheduled for ${appt.preferred_date} at ${appt.preferred_time}.`;
      await api.sendNotification(appt.client_email, msg, "REMINDER", { appointmentId });
    }
  }
};
