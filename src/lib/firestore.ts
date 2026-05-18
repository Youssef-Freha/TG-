import { 
  collection, 
  doc, 
  getDoc, 
  getDocs, 
  setDoc, 
  updateDoc, 
  deleteDoc, 
  query, 
  where, 
  orderBy, 
  onSnapshot,
  FirestoreError,
  Timestamp
} from "firebase/firestore";
import { db, auth } from "./firebase";

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

interface FirestoreErrorInfo {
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
  }
}

function handleFirestoreError(error: unknown, operationType: OperationType, path: string | null) {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo: auth.currentUser?.providerData?.map(provider => ({
        providerId: provider.providerId,
        email: provider.email,
      })) || []
    },
    operationType,
    path
  }
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

export const getProject = async (projectId: string) => {
  try {
    const docRef = doc(db, "projects", projectId);
    const docSnap = await getDoc(docRef);
    return docSnap.exists() ? docSnap.data() : null;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, `projects/${projectId}`);
  }
};

export const getProjectItems = async (projectId: string) => {
  try {
    const itemsRef = collection(db, "projects", projectId, "items");
    const q = query(itemsRef, orderBy("order", "asc"));
    const querySnapshot = await getDocs(q);
    return querySnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, `projects/${projectId}/items`);
  }
};

export const subscribeToProjectItems = (projectId: string, callback: (items: any[]) => void) => {
  const itemsRef = collection(db, "projects", projectId, "items");
  const q = query(itemsRef, orderBy("order", "asc"));
  return onSnapshot(q, (snapshot) => {
    const items = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
    callback(items);
  }, (error) => {
    handleFirestoreError(error, OperationType.LIST, `projects/${projectId}/items`);
  });
};

export const updateProjectItem = async (projectId: string, itemId: string, data: any) => {
  try {
    const itemRef = doc(db, "projects", projectId, "items", itemId);
    await updateDoc(itemRef, data);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `projects/${projectId}/items/${itemId}`);
  }
};

export const createProject = async (projectData: any, items: any[]) => {
  try {
    const projectRef = doc(collection(db, "projects"));
    const projectId = projectRef.id;
    await setDoc(projectRef, { ...projectData, id: projectId, createdAt: Timestamp.now() });

    const batch: Promise<void>[] = [];
    items.forEach((item, index) => {
      const itemRef = doc(db, "projects", projectId, "items", `item_${index}`);
      batch.push(setDoc(itemRef, { ...item, id: `item_${index}`, order: index }));
    });
    await Promise.all(batch);
    return projectId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, "projects");
  }
};
