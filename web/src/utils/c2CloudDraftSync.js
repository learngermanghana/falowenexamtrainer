import { useCallback, useEffect, useRef, useState } from "react";
import { db, doc, onSnapshot, runTransaction, serverTimestamp, setDoc } from "../firebase";
import { useAuth } from "../context/AuthContext";

const SAVE_DELAY_MS = 350;

const serialize = (value) => {
  try {
    return JSON.stringify(value);
  } catch (_error) {
    return "";
  }
};

const opinionDraftRevision = (data) => serialize([data.opinionDraftEditVersion ?? data.opinionDraftUpdatedAt ?? null, data.opinionDraft ?? null]);

export const shouldPreserveNewerLocalC2Draft = ({
  remoteSerialized,
  localSerialized,
  dirtySerialized,
  isOwnWrite,
}) => Boolean(
  remoteSerialized !== localSerialized
  && (dirtySerialized === localSerialized || isOwnWrite)
);

export const buildC2CloudDraftDocId = (day) => `day-${Number(day)}`;

export const useC2CloudDraftField = ({ day, field, value, setValue, seedCloudWhenMissing = false, defaultValue }) => {
  const { user } = useAuth();
  const [cloudReady, setCloudReady] = useState(false);
  const [conflict, setConflict] = useState(false);
  const [feedbackStale, setFeedbackStale] = useState(false);
  const revisionRef = useRef(null);
  const latestRef = useRef(null);
  const conflictRef = useRef(false);
  const guarded = field === "opinionDraft";
  const valueRef = useRef(value);
  const remoteSerializedRef = useRef(null);
  const skipNextSaveRef = useRef(false);
  const saveTimerRef = useRef(null);
  const pendingSaveRef = useRef(null);
  const dirtySerializedRef = useRef(null);
  const writerIdRef = useRef(
    typeof globalThis !== "undefined" && typeof globalThis.crypto?.randomUUID === "function"
      ? globalThis.crypto.randomUUID()
      : `c2-${Date.now()}-${Math.random().toString(36).slice(2)}`,
  );
  const migrationKey = user?.uid && day && field
    ? `falowen:c2:cloud-migrated:${user.uid}:${Number(day)}:${field}`
    : "";
  const defaultSerialized = serialize(defaultValue);
  const pendingKey = guarded && migrationKey ? `${migrationKey}:pending` : "";

  valueRef.current = value;

  const flushPendingSave = useCallback(() => {
    if (saveTimerRef.current && typeof window !== "undefined") {
      window.clearTimeout(saveTimerRef.current);
      saveTimerRef.current = null;
    }

    const pending = pendingSaveRef.current;
    if (!pending || conflictRef.current) return;

    pendingSaveRef.current = null;
    const save = guarded ? runTransaction(db, async (tx) => {
      const snapshot = await tx.get(pending.draftRef);
      const data = snapshot.data() || {};
      if (opinionDraftRevision(data) !== pending.expected) return { data };
      tx.set(pending.draftRef, pending.payload, { merge: true });
      return true;
    }) : setDoc(pending.draftRef, pending.payload, { merge: true });
    save.then((saved) => {
        if (guarded && saved !== true) {
          latestRef.current = saved.data[field] ?? JSON.parse(defaultSerialized || "null");
          revisionRef.current = opinionDraftRevision(saved.data);
          conflictRef.current = true;
          setConflict(true);
          return;
        }
        if (guarded) return;

        remoteSerializedRef.current = pending.serializedValue;
        if (serialize(valueRef.current) === pending.serializedValue) {
          dirtySerializedRef.current = null;
        }
        if (migrationKey) {
          try {
            window.localStorage.setItem(migrationKey, "1");
          } catch (_error) {
            // Local migration marker is best-effort only.
          }
        }
      })
      .catch((error) => {
        console.error(`C2 cloud draft save failed for ${field}`, error);
      });
  }, [defaultSerialized, field, guarded, migrationKey]);

  useEffect(() => {
    setCloudReady(false);
    remoteSerializedRef.current = null;
    skipNextSaveRef.current = false;
    conflictRef.current = false;
    dirtySerializedRef.current = null;
    revisionRef.current = null;
    setConflict(false);

    if (!db || !user?.uid || !Number(day) || !field) {
      return undefined;
    }

    const draftRef = doc(db, "users", user.uid, "c2Drafts", buildC2CloudDraftDocId(day));
    const unsubscribe = onSnapshot(
      draftRef,
      { includeMetadataChanges: true },
      (snapshot) => {
        if (guarded && (snapshot.metadata.fromCache || snapshot.metadata.hasPendingWrites)) return;
        const data = snapshot.exists() ? snapshot.data() || {} : {};
        if (guarded) {
          const nextRevision = opinionDraftRevision(data);
          latestRef.current = data[field] ?? defaultValue;
          setFeedbackStale(data.writingFeedbackStale === true);
          let cachedPending = null;
          if (revisionRef.current === null && pendingKey) {
            try {
              cachedPending = JSON.parse(window.localStorage.getItem(pendingKey) || "null");
            } catch (_error) {
              cachedPending = null;
            }
            if (cachedPending) dirtySerializedRef.current = serialize(valueRef.current);
          }
          const externalChange = (cachedPending && cachedPending.base !== nextRevision) ||
            (revisionRef.current !== null && revisionRef.current !== nextRevision &&
            data.opinionDraftWriterId !== writerIdRef.current);
          if (externalChange && dirtySerializedRef.current !== null && serialize(latestRef.current) !== serialize(valueRef.current)) {
            conflictRef.current = true;
            pendingSaveRef.current = null;
            setConflict(true);
          }
          if (pendingKey && serialize(latestRef.current) === serialize(valueRef.current)) {
            try { window.localStorage.removeItem(pendingKey); } catch (_error) { /* Best effort. */ }
          }
          revisionRef.current = nextRevision;
          if (conflictRef.current) {
            setCloudReady(true);
            return;
          }
        }
        const hasRemoteField = Object.prototype.hasOwnProperty.call(data, field);
        const localSerialized = serialize(valueRef.current);
        let migrationComplete = false;
        try {
          migrationComplete = Boolean(migrationKey && window.localStorage.getItem(migrationKey));
        } catch (_error) {
          migrationComplete = false;
        }
        const canSeedLegacy = Boolean(seedCloudWhenMissing && !migrationComplete);

        if (hasRemoteField) {
          const remoteValue = data[field];
          const remoteSerialized = serialize(remoteValue);
          const shouldPreferLegacyLocal = Boolean(
            canSeedLegacy
            && defaultSerialized !== undefined
            && remoteSerialized === defaultSerialized
            && localSerialized !== defaultSerialized
          );
          const isOwnWrite = data[`${field}WriterId`] === writerIdRef.current;
          const shouldPreserveLocal = shouldPreserveNewerLocalC2Draft({
            remoteSerialized,
            localSerialized,
            dirtySerialized: dirtySerializedRef.current,
            isOwnWrite,
          });

          remoteSerializedRef.current = remoteSerialized;
          if (remoteSerialized === localSerialized) {
            dirtySerializedRef.current = null;
          }
          if (!shouldPreferLegacyLocal && !shouldPreserveLocal && remoteSerialized !== localSerialized) {
            if (saveTimerRef.current && typeof window !== "undefined") {
              window.clearTimeout(saveTimerRef.current);
              saveTimerRef.current = null;
            }
            pendingSaveRef.current = null;
            dirtySerializedRef.current = null;
            skipNextSaveRef.current = true;
            setValue(remoteValue);
          }
          if (!shouldPreferLegacyLocal && migrationKey) {
            try {
              window.localStorage.setItem(migrationKey, "1");
            } catch (_error) {
              // Local migration marker is best-effort only.
            }
          }
        } else {
          remoteSerializedRef.current = canSeedLegacy ? null : localSerialized;
        }
        setCloudReady(true);
      },
      (error) => {
        if (guarded) return;
        console.error(`C2 cloud draft load failed for ${field}`, error);
        if (!seedCloudWhenMissing) {
          remoteSerializedRef.current = serialize(valueRef.current);
        }
        setCloudReady(true);
      },
    );

    return unsubscribe;
  }, [day, defaultSerialized, field, guarded, migrationKey, pendingKey, seedCloudWhenMissing, setValue, user?.uid]);

  useEffect(() => {
    if (saveTimerRef.current) {
      window.clearTimeout(saveTimerRef.current);
      saveTimerRef.current = null;
    }

    if (conflict || !cloudReady || !db || !user?.uid || !Number(day) || !field) {
      return undefined;
    }

    const serializedValue = serialize(value);
    if (skipNextSaveRef.current) {
      skipNextSaveRef.current = false;
      return undefined;
    }
    if (remoteSerializedRef.current === serializedValue) {
      return undefined;
    }

    dirtySerializedRef.current = serializedValue;
    const draftRef = doc(db, "users", user.uid, "c2Drafts", buildC2CloudDraftDocId(day));
    pendingSaveRef.current = {
      draftRef,
      serializedValue,
      expected: revisionRef.current,
      payload: {
        ownerUid: user.uid,
        uid: user.uid,
        userId: user.uid,
        level: "C2",
        day: Number(day),
        [field]: value,
        ...(guarded ? { opinionDraftEditVersion: globalThis.crypto.randomUUID() } : {}),
        [`${field}WriterId`]: writerIdRef.current,
        [`${field}UpdatedAt`]: serverTimestamp(),
        updatedAt: serverTimestamp(),
      },
    };
    saveTimerRef.current = window.setTimeout(flushPendingSave, SAVE_DELAY_MS);

    return () => {
      if (saveTimerRef.current) {
        window.clearTimeout(saveTimerRef.current);
        saveTimerRef.current = null;
      }
    };
  }, [cloudReady, conflict, day, field, flushPendingSave, guarded, user?.uid, value]);

  useEffect(() => {
    if (typeof window === "undefined") return undefined;

    const flushOnExit = () => flushPendingSave();
    window.addEventListener("pagehide", flushOnExit);

    return () => {
      window.removeEventListener("pagehide", flushOnExit);
      flushPendingSave();
    };
  }, [flushPendingSave]);

  return {
    cloudEnabled: Boolean(db && user?.uid),
    cloudReady,
    conflict,
    feedbackStale,
    editDraft: (next) => {
      dirtySerializedRef.current = serialize(next);
      if (pendingKey) {
        try {
          const prior = JSON.parse(window.localStorage.getItem(pendingKey) || "null");
          window.localStorage.setItem(pendingKey, JSON.stringify({ base: conflictRef.current ? prior?.base : revisionRef.current }));
        } catch (_error) { /* The editor still retains the current text. */ }
      }
      setValue(next);
    },
    reloadCloudDraft: () => {
      if (!window.confirm("Replace this device's unsaved text with the cloud version? Copy your text first if you want to merge it.")) return;
      pendingSaveRef.current = null;
      if (pendingKey) {
        try { window.localStorage.removeItem(pendingKey); } catch (_error) { /* Best effort. */ }
      }
      dirtySerializedRef.current = null;
      remoteSerializedRef.current = serialize(latestRef.current);
      conflictRef.current = false;
      skipNextSaveRef.current = true;
      setValue(latestRef.current);
      setConflict(false);
    },
  };
};
