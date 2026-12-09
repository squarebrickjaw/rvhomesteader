import { initializeApp } from 'firebase/app';
import { GoogleAuthProvider, getAuth, signInWithPopup, signOut } from 'firebase/auth';
import {
  doc,
  getDoc,
  getDocFromServer,
  getFirestore,
  serverTimestamp,
  setDoc,
  updateDoc,
} from 'firebase/firestore';
import firebaseConfig from '../firebase-applet-config.json';
import type { CopyOverrideMap } from './i18n';

export const AUTHORIZED_WRITER_EMAIL = 'rmcowen@gmail.com';
const PUBLISHED_COPY_PATH = 'cms';
const PUBLISHED_COPY_DOC_ID = 'publishedCopy';

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);

const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({
  prompt: 'select_account',
  login_hint: AUTHORIZED_WRITER_EMAIL,
});

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

export async function testConnection(): Promise<void> {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration.');
    }
  }
}

export interface PublishedCopyBundle {
  overrides: CopyOverrideMap;
  revision: number;
  updatedAtIso?: string;
}

export async function loadPublishedCopyBundle(): Promise<PublishedCopyBundle | null> {
  const docPath = `${PUBLISHED_COPY_PATH}/${PUBLISHED_COPY_DOC_ID}`;
  try {
    const snap = await getDoc(doc(db, PUBLISHED_COPY_PATH, PUBLISHED_COPY_DOC_ID));
    if (!snap.exists()) return null;
    const data = snap.data() as {
      overrides?: CopyOverrideMap;
      revision?: number;
      updatedAt?: { toDate?: () => Date };
    };
    return {
      overrides: data.overrides ?? {},
      revision: typeof data.revision === 'number' ? data.revision : 1,
      updatedAtIso: data.updatedAt?.toDate ? data.updatedAt.toDate().toISOString() : undefined,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, docPath);
  }
}

export async function publishCopyBundle(
  overrides: CopyOverrideMap,
  currentRevision: number | null
): Promise<PublishedCopyBundle> {
  const user = auth.currentUser;
  if (!user || !user.emailVerified || user.email?.toLowerCase() !== AUTHORIZED_WRITER_EMAIL) {
    throw new Error(`Google sign-in verified as ${AUTHORIZED_WRITER_EMAIL} is required to publish.`);
  }
  const docPath = `${PUBLISHED_COPY_PATH}/${PUBLISHED_COPY_DOC_ID}`;
  const ref = doc(db, PUBLISHED_COPY_PATH, PUBLISHED_COPY_DOC_ID);

  try {
    const snap = await getDoc(ref);
    if (!snap.exists()) {
      const payload = {
        overrides,
        updatedByUid: user.uid,
        editorTag: 'lead-writer',
        revision: 1,
        updatedAt: serverTimestamp(),
      };
      await setDoc(ref, payload);
      return { overrides, revision: 1, updatedAtIso: new Date().toISOString() };
    }

    const liveRevision =
      typeof snap.data().revision === 'number' ? (snap.data().revision as number) : currentRevision ?? 1;
    const nextRevision = liveRevision + 1;
    await updateDoc(ref, {
      overrides,
      updatedByUid: user.uid,
      editorTag: 'lead-writer',
      revision: nextRevision,
      updatedAt: serverTimestamp(),
    });
    return { overrides, revision: nextRevision, updatedAtIso: new Date().toISOString() };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, docPath);
  }
}

export async function signInWriterWithGoogle() {
  const result = await signInWithPopup(auth, googleProvider);
  return result.user;
}

export async function signOutWriter() {
  await signOut(auth);
}
