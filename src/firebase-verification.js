import { firebaseConfig } from "./firebase-config.js?v=student-verification-polish-20261216";

const firebaseSdk = "https://www.gstatic.com/firebasejs/11.0.2/";
const collectionName = "studentVerifications";
const maxOriginalBytes = 12 * 1024 * 1024;
const maxStoredBytes = 420 * 1024;
let firestorePromise;

async function getFirestore() {
  if (!firestorePromise) {
    firestorePromise = Promise.all([
      import(`${firebaseSdk}firebase-app.js`),
      import(`${firebaseSdk}firebase-firestore.js`),
    ]).then(([appSdk, dbSdk]) => {
      const app = appSdk.getApps().find((entry) => entry.name === "campus-runner")
        || appSdk.initializeApp(firebaseConfig, "campus-runner");
      return { db: dbSdk.getFirestore(app), ...dbSdk };
    }).catch((error) => {
      firestorePromise = undefined;
      throw error;
    });
  }
  return firestorePromise;
}

function validateFile(file) {
  if (!file) throw new Error("請先拍攝或選擇學生證照片。");
  if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
    throw new Error("請使用 JPG、PNG 或 WebP 圖片；iPhone 可先選擇相容的 JPG 照片。");
  }
  if (file.size > maxOriginalBytes) throw new Error("原始照片不可超過 12 MB，請重新拍攝或縮小後再試。");
}

async function compressStudentId(file) {
  validateFile(file);
  let bitmap;
  try {
    bitmap = await createImageBitmap(file);
  } catch {
    throw new Error("無法讀取這張照片，請改用 JPG、PNG 或 WebP 格式。");
  }
  try {
    for (const maxSide of [1280, 1024, 800, 640]) {
      const scale = Math.min(1, maxSide / Math.max(bitmap.width, bitmap.height));
      const canvas = document.createElement("canvas");
      canvas.width = Math.max(1, Math.round(bitmap.width * scale));
      canvas.height = Math.max(1, Math.round(bitmap.height * scale));
      const context = canvas.getContext("2d", { alpha: false });
      if (!context) throw new Error("無法處理這張照片，請重新選擇。");
      context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
      for (const quality of [0.78, 0.68, 0.58, 0.48]) {
        const blob = await new Promise((resolve) => canvas.toBlob(resolve, "image/jpeg", quality));
        if (blob && blob.size <= maxStoredBytes) {
          const bytes = new Uint8Array(await blob.arrayBuffer());
          let binary = "";
          const chunkSize = 0x8000;
          for (let offset = 0; offset < bytes.length; offset += chunkSize) {
            binary += String.fromCharCode(...bytes.subarray(offset, offset + chunkSize));
          }
          return { photoData: btoa(binary), photoMimeType: "image/jpeg", photoBytes: bytes.length };
        }
      }
    }
  } finally {
    bitmap.close();
  }
  throw new Error("照片壓縮後仍太大，請靠近學生證拍攝並避免高解析度掃描。");
}

function dateString(value) {
  return value?.toDate ? value.toDate().toISOString() : value || null;
}

function normalizeSnapshot(snapshot) {
  if (!snapshot.exists()) return null;
  const record = snapshot.data();
  return {
    ...record,
    submittedAt: dateString(record.submittedAt),
    reviewedAt: dateString(record.reviewedAt),
  };
}

export async function submitStudentId(googleUser, file) {
  if (!googleUser?.uid || !googleUser?.email || !googleUser.emailVerified) {
    throw new Error("請先使用已驗證電子郵件的 Google 帳號登入。");
  }
  const { db, doc, getDoc, setDoc, serverTimestamp } = await getFirestore();
  const reference = doc(db, collectionName, googleUser.uid);
  const existing = await getDoc(reference);
  if (existing.exists() && existing.data().status === "approved") {
    throw new Error("這個帳號已完成學生核驗，不需要再次上傳。");
  }
  const image = await compressStudentId(file);
  await setDoc(reference, {
    uid: googleUser.uid,
    email: googleUser.email,
    displayName: String(googleUser.displayName || "學生").slice(0, 80),
    ...image,
    status: "pending",
    submittedAt: serverTimestamp(),
    reviewNote: "",
    reviewedBy: null,
    reviewedAt: null,
  });
  return { status: "pending", submittedAt: new Date().toISOString(), reviewNote: "" };
}

export async function getStudentVerification(googleUid) {
  const { db, doc, getDoc } = await getFirestore();
  return normalizeSnapshot(await getDoc(doc(db, collectionName, googleUid)));
}

export async function listPendingStudentVerifications() {
  const { db, collection, getDocs, query, where } = await getFirestore();
  const result = await getDocs(query(collection(db, collectionName), where("status", "==", "pending")));
  return result.docs.map((snapshot) => ({ id: snapshot.id, ...normalizeSnapshot(snapshot) }));
}

export async function reviewStudentVerification(googleUid, status, note, reviewerEmail) {
  if (!["approved", "rejected"].includes(status)) throw new Error("核驗結果無效。");
  const { db, doc, updateDoc, serverTimestamp, deleteField } = await getFirestore();
  await updateDoc(doc(db, collectionName, googleUid), {
    status,
    reviewNote: String(note || "").trim().slice(0, 200),
    reviewedBy: String(reviewerEmail || "").trim().toLowerCase(),
    reviewedAt: serverTimestamp(),
    photoData: deleteField(),
    photoMimeType: deleteField(),
    photoBytes: deleteField(),
  });
}

export function friendlyVerificationError(error) {
  const code = String(error?.code || "");
  if (code.includes("permission-denied")) return "Firebase 權限規則尚未部署，或目前登入帳號沒有這筆資料的存取權。請管理者部署 firestore.rules 後再試。";
  if (code.includes("not-found") || code.includes("failed-precondition")) return "Firebase Firestore 尚未建立。請先在 Firebase 控制台建立 Cloud Firestore，再部署 firestore.rules。";
  if (code.includes("unavailable")) return "目前無法連線 Firebase，請檢查網路後再試。";
  return error?.message || "學生核驗作業未完成，請稍後再試。";
}
