// Firebase Web app settings are public client identifiers, not service-account secrets.
export const firebaseConfig = {
  apiKey: "AIzaSyBm4tCCTD4Q7EZY2gLy1qKjoEgpL52F-gs",
  authDomain: "project-2904772342470198043.firebaseapp.com",
  projectId: "project-2904772342470198043",
  appId: "1:276058892793:web:b03469b52dbd87bed7f528",
};

export function isGoogleAuthConfigured() {
  return Boolean(firebaseConfig.apiKey && firebaseConfig.authDomain && firebaseConfig.projectId && firebaseConfig.appId);
}
