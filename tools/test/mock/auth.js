export const getAuth = () => ({ currentUser: null });
export const onAuthStateChanged = (a, cb) => { setTimeout(() => cb({ uid: 'u1', email: 't@t', emailVerified: true, getIdToken: async () => 'tok' }), 10); return () => {}; };
export const signInWithEmailAndPassword = async () => ({}); export const createUserWithEmailAndPassword = async () => ({});
export const sendPasswordResetEmail = async () => {}; export const signOut = async () => {}; export const sendEmailVerification = async () => {};
