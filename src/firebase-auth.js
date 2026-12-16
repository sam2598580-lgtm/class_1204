import { firebaseConfig, isGoogleAuthConfigured } from "./firebase-config.js?v=student-verification-polish-20261216";

const firebaseSdk = "https://www.gstatic.com/firebasejs/11.0.2/";
let authPromise;

async function getGoogleAuth() {
  if (!isGoogleAuthConfigured()) {
    throw new Error("Google 真實登入尚未啟用：請先填入 Firebase Web App 設定，並在 Firebase Authentication 啟用 Google 登入與 GitHub Pages 網域。詳細步驟請看 README。");
  }
  if (!authPromise) {
    authPromise = Promise.all([
      import(`${firebaseSdk}firebase-app.js`),
      import(`${firebaseSdk}firebase-auth.js`),
    ]).then(([appSdk, authSdk]) => {
      const app = appSdk.getApps().find((entry) => entry.name === "campus-runner")
        || appSdk.initializeApp(firebaseConfig, "campus-runner");
      return { auth: authSdk.getAuth(app), ...authSdk };
    }).catch((error) => {
      authPromise = undefined;
      throw error;
    });
  }
  return authPromise;
}

export async function signInWithGoogle() {
  const { auth, GoogleAuthProvider, signInWithPopup } = await getGoogleAuth();
  const provider = new GoogleAuthProvider();
  provider.setCustomParameters({ prompt: "select_account" });
  const result = await signInWithPopup(auth, provider);
  return result.user;
}

export async function signOutGoogle() {
  const { auth, signOut } = await getGoogleAuth();
  await signOut(auth);
}

export async function watchGoogleAuth(onUser, onError = () => {}) {
  const { auth, onAuthStateChanged } = await getGoogleAuth();
  return onAuthStateChanged(auth, onUser, onError);
}

export { isGoogleAuthConfigured };
