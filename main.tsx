import { User } from 'firebase/auth';
import { db } from './firebase';
import { doc, getDoc, setDoc, collection, getDocs, writeBatch } from 'firebase/firestore';
import { AppState, INITIAL_STATE, Task, Habit, LogEntry, JournalEntry } from './store';

export async function loadStateFromFirebase(user: User): Promise<AppState | null> {
  try {
    const userDoc = await getDoc(doc(db, 'users', user.uid));
    if (!userDoc.exists()) return null;

    const baseData = userDoc.data();
    
    // Load subcollections
    const tasksSnap = await getDocs(collection(db, `users/${user.uid}/tasks`));
    const habitsSnap = await getDocs(collection(db, `users/${user.uid}/habits`));
    const logsSnap = await getDocs(collection(db, `users/${user.uid}/logs`));
    const journalsSnap = await getDocs(collection(db, `users/${user.uid}/journals`));

    return {
      userName: baseData.userName || null,
      dailyTasksDate: baseData.dailyTasksDate || INITIAL_STATE.dailyTasksDate,
      stats: baseData.stats || {},
      settings: baseData.settings || INITIAL_STATE.settings,
      mindmaps: baseData.mindmaps || INITIAL_STATE.mindmaps,
      tasks: tasksSnap.docs.map(d => d.data() as Task),
      habits: habitsSnap.docs.map(d => d.data() as Habit),
      logs: logsSnap.docs.map(d => d.data() as LogEntry),
      journals: journalsSnap.docs.map(d => d.data() as JournalEntry),
    };
  } catch (error) {
    console.error('Error loading state', error);
    return null;
  }
}

export async function saveStateToFirebase(user: User, state: AppState) {
  try {
    const batch = writeBatch(db);

    // Save base user doc
    const userRef = doc(db, 'users', user.uid);
    batch.set(userRef, {
      userName: state.userName,
      dailyTasksDate: state.dailyTasksDate,
      stats: state.stats,
      settings: state.settings,
      mindmaps: state.mindmaps,
      createdAt: new Date().toISOString()
    }, { merge: true });

    // Helper for subcollection
    const syncCollection = (collName: string, items: any[]) => {
      items.forEach(item => {
        const docRef = doc(db, `users/${user.uid}/${collName}`, item.id);
        batch.set(docRef, item);
      });
      // Note: Full sync ideally deletes items that were removed, but for simplicity we just upsert.
      // If an item is deleted in app, it needs a standalone delete call or full sync logic.
    };

    syncCollection('tasks', state.tasks);
    syncCollection('habits', state.habits);
    syncCollection('logs', state.logs);
    syncCollection('journals', state.journals);

    await batch.commit();
  } catch (error) {
    console.error('Error saving state', error);
  }
}

// Standalone deletes
export async function deleteDocumentFromFirebase(uid: string, collectionName: string, docId: string) {
  try {
    const batch = writeBatch(db);
    batch.delete(doc(db, `users/${uid}/${collectionName}`, docId));
    await batch.commit();
  } catch (err) {
    console.error('Error deleting doc', err);
  }
}
