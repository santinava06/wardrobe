const DB = "wardrobe-offline";
const STORE = "state";
const channel =
  typeof BroadcastChannel === "function"
    ? new BroadcastChannel("wardrobe-offline")
    : null;
if (channel)
  channel.onmessage = () =>
    window.dispatchEvent(new Event("wardrobe-account-changed"));

function announceAccount() {
  channel?.postMessage("changed");
  window.dispatchEvent(new Event("wardrobe-account-changed"));
}

function database() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB, 1);
    request.onupgradeneeded = () => request.result.createObjectStore(STORE);
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

async function read(key) {
  const db = await database();
  try {
    return await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE, "readonly");
      const request = tx.objectStore(STORE).get(key);
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
  } finally {
    db.close();
  }
}

async function write(key, value) {
  const db = await database();
  try {
    await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE, "readwrite");
      tx.objectStore(STORE).put(value, key);
      tx.oncomplete = resolve;
      tx.onabort = () => reject(tx.error);
      tx.onerror = () => reject(tx.error);
    });
  } finally {
    db.close();
  }
}

export async function lockAccount(userId, sessionId) {
  if (!navigator.locks) {
    await write("blocked:" + userId, sessionId);
    if ((await read("active")) === userId) await write("active", null);
    announceAccount();
    return;
  }
  return navigator.locks.request("wardrobe-sync-" + userId, async () => {
    await navigator.locks.request("wardrobe-active", async () => {
      const isActive = (await read("active")) === userId;
      const state = await getAccount(userId);
      const db = await database();
      try {
        await new Promise((resolve, reject) => {
          const tx = db.transaction(STORE, "readwrite");
          tx.objectStore(STORE).put(sessionId, "blocked:" + userId);
          if (isActive) tx.objectStore(STORE).put(null, "active");
          if (isActive && !state?.queue?.length)
            tx.objectStore(STORE).delete("account:" + userId);
          tx.oncomplete = resolve;
          tx.onabort = () => reject(tx.error);
          tx.onerror = () => reject(tx.error);
        });
      } finally {
        db.close();
      }
      announceAccount();
    });
  });
}
export async function activeAccount() {
  const userId = await read("active");
  return userId ? { userId, state: await read("account:" + userId) } : null;
}
export async function getAccount(userId) {
  return read("account:" + userId);
}

export async function inspectConflict(userId, operationId) {
  const state = await getAccount(userId);
  const op = state?.queue.find((entry) => entry.operationId === operationId);
  if (!op) throw new Error("El cambio ya no está pendiente.");
  const response = await fetch("/api/sync/snapshot", { cache: "no-store" });
  if (!response.ok)
    throw new Error("Conectate e iniciá sesión para revisar el conflicto.");
  const data = await response.json();
  if (data.userId !== userId)
    throw new Error("Iniciá sesión con la cuenta de este cambio.");
  const remote =
    (op.kind === "clothing" ? data.clothing : data.outfits).find(
      (item) => item.id === op.entityId,
    ) || null;
  return { remote, local: op.values, operationId };
}

export async function resolveConflict(
  userId,
  operationId,
  choice,
  expectedRevision,
) {
  await locked(userId, async () => {
    if ((await read("active")) !== userId)
      throw new Error("La cuenta local ya no está activa.");
    const state = await getAccount(userId);
    const op = state?.queue.find((entry) => entry.operationId === operationId);
    if (!op) throw new Error("El cambio ya no está pendiente.");
    const response = await fetch("/api/sync/snapshot", { cache: "no-store" });
    if (!response.ok)
      throw new Error("Conectate e iniciá sesión para resolver el conflicto.");
    const snapshot = await response.json();
    if (snapshot.userId !== userId)
      throw new Error("Iniciá sesión con la cuenta de este cambio.");
    const list = op.kind === "clothing" ? snapshot.clothing : snapshot.outfits;
    const remote = list.find((item) => item.id === op.entityId) || null;
    if ((remote?.updatedAt || null) !== expectedRevision)
      throw new Error("El elemento volvió a cambiar. Revisalo nuevamente.");
    if (choice === "local") {
      if (!remote) throw new Error("El elemento ya no existe en el servidor.");
      if (op.kind === "clothing") {
        for (const image of op.images) {
          if (
            image.source === "server" &&
            !remote.images.some((current) => current.id === image.id)
          ) {
            const blob = state.media["photo:" + image.id];
            if (!blob)
              throw new Error(
                "Falta una foto local. Volvé a seleccionarla antes de sincronizar.",
              );
            image.source = "new";
            op.photos = [
              ...(op.photos || []).filter((photo) => photo.id !== image.id),
              { id: image.id, blob, name: "foto.webp" },
            ];
          }
        }
      }
      op.baseUpdatedAt = remote.updatedAt;
      op.dependsOn = null;
    } else {
      if (remote && op.kind === "clothing") {
        for (const image of remote.images) {
          const result = await fetch("/api/images/" + image.id, {
            cache: "no-store",
          });
          if (!result.ok)
            throw new Error("No pudimos descargar las fotos del servidor.");
          state.media["photo:" + image.id] = await result.blob();
        }
      }
      if (remote && op.kind === "outfit" && remote.hasCover) {
        const result = await fetch("/api/outfits/" + remote.id + "/cover", {
          cache: "no-store",
        });
        if (!result.ok)
          throw new Error("No pudimos descargar la portada del servidor.");
        state.media["cover:" + remote.id] = await result.blob();
      }
      state.queue = state.queue.filter(
        (entry) => entry.kind !== op.kind || entry.entityId !== op.entityId,
      );
      const collection =
        op.kind === "clothing" ? state.clothing : state.outfits;
      const index = collection.findIndex((item) => item.id === op.entityId);
      if (index >= 0) collection.splice(index, 1);
      if (remote) collection.unshift(remote);
    }
    state.error = null;
    await write("account:" + userId, state);
  });
  window.dispatchEvent(new Event("wardrobe-sync-changed"));
}

async function locked(userId, action) {
  if (!navigator.locks)
    throw new Error("Este navegador no permite guardar cambios sin conexión.");
  return navigator.locks.request("wardrobe-sync-" + userId, action);
}

export async function saveLocal(userId, kind, entity, values, media) {
  return locked(userId, async () => {
    if ((await read("active")) !== userId)
      throw new Error("La cuenta local ya no está activa.");
    const state = await getAccount(userId);
    if (!state) throw new Error("No hay datos guardados en este dispositivo.");
    const collection = kind === "clothing" ? state.clothing : state.outfits;
    const index = collection.findIndex((item) => item.id === entity.id);
    if (
      index >= 0 &&
      (collection[index]._localVersion !== entity._localVersion ||
        collection[index].updatedAt !== entity.updatedAt)
    ) {
      throw new Error(
        "Este elemento cambió en otra pestaña. Volvé a abrirlo para editarlo.",
      );
    }
    const previous = [...state.queue]
      .reverse()
      .find((op) => op.entityId === entity.id && op.kind === kind);
    const op = {
      operationId: crypto.randomUUID(),
      userId,
      kind,
      entityId: entity.id,
      baseUpdatedAt: previous ? null : entity.updatedAt || null,
      dependsOn: previous?.operationId || null,
      values,
      images: kind === "clothing" ? media.images : undefined,
      photos: kind === "clothing" ? media.photos : undefined,
      cover: kind === "outfit" ? media.cover : undefined,
    };
    const rejected = state.queue.find(
      (entry) => entry.operationId === state.error?.operationId,
    );
    if (
      rejected &&
      rejected.kind === kind &&
      rejected.entityId === entity.id &&
      [400, 413, 422].includes(state.error?.status)
    ) {
      const first = state.queue.findIndex(
        (entry) => entry.kind === kind && entry.entityId === entity.id,
      );
      const original = state.queue[first];
      op.baseUpdatedAt = original.baseUpdatedAt;
      op.dependsOn = original.dependsOn;
      state.queue = state.queue.filter(
        (entry) => entry.kind !== kind || entry.entityId !== entity.id,
      );
      state.queue.splice(first, 0, op);
    } else state.queue.push(op);
    entity._localVersion = (entity._localVersion || 0) + 1;
    for (const photo of media.photos || [])
      state.media["photo:" + photo.id] = photo.blob;
    if (kind === "outfit" && media.cover)
      state.media["cover:" + entity.id] = media.cover;
    if (kind === "outfit" && values.cover === "remove")
      delete state.media["cover:" + entity.id];
    if (index < 0) collection.unshift(entity);
    else collection[index] = entity;
    state.error = null;
    await write("account:" + userId, state);
    return state;
  });
}

async function fetchSnapshot(userId, state) {
  const params = new URLSearchParams();
  if (state?.syncVersion) params.set("version", state.syncVersion);
  const response = await fetch(
    "/api/sync/snapshot" + (params.size ? "?" + params : ""),
    { cache: "no-store", signal: AbortSignal.timeout(15000) },
  );
  if (response.status === 204)
    return { ...state, savedAt: new Date().toISOString() };
  if (response.status === 401)
    throw new Error("Tu sesión venció. Iniciá sesión para sincronizar.");
  if (!response.ok) throw new Error("No pudimos actualizar los datos locales.");
  const snapshot = await response.json();
  if (snapshot.userId !== userId)
    throw new Error("Iniciá sesión con la cuenta de los cambios pendientes.");
  const media = {};
  for (const item of snapshot.clothing) {
    for (const image of item.images) {
      const key = "photo:" + image.id;
      if (state?.media?.[key]) {
        media[key] = state.media[key];
        continue;
      }
      const result = await fetch("/api/images/" + image.id, {
        cache: "no-store",
        signal: AbortSignal.timeout(15000),
      });
      if (!result.ok)
        throw new Error(
          "No pudimos guardar todas las fotos para verlas sin conexión.",
        );
      media[key] = await result.blob();
    }
  }
  for (const outfit of snapshot.outfits) {
    if (!outfit.hasCover) continue;
    const key = "cover:" + outfit.id;
    const old = state?.outfits?.find((item) => item.id === outfit.id);
    if (old?.updatedAt === outfit.updatedAt && state?.media?.[key]) {
      media[key] = state.media[key];
      continue;
    }
    const result = await fetch("/api/outfits/" + outfit.id + "/cover", {
      cache: "no-store",
      signal: AbortSignal.timeout(15000),
    });
    if (!result.ok)
      throw new Error(
        "No pudimos guardar todas las portadas para verlas sin conexión.",
      );
    media[key] = await result.blob();
  }
  return {
    ...snapshot,
    media,
    queue: [],
    error: null,
    savedAt: new Date().toISOString(),
  };
}

async function postOperation(op) {
  const payload = {
    operationId: op.operationId,
    userId: op.userId,
    kind: op.kind,
    entityId: op.entityId,
    baseUpdatedAt: op.baseUpdatedAt,
    values: op.values,
  };
  if (op.kind === "clothing") payload.images = op.images;
  const form = new FormData();
  form.set("operation", JSON.stringify(payload));
  for (const photo of op.photos || [])
    form.set("photo:" + photo.id, photo.blob, photo.name || "photo.jpg");
  if (op.cover) form.set("cover", op.cover, "cover.jpg");
  const response = await fetch("/api/sync/operation", {
    method: "POST",
    body: form,
    cache: "no-store",
    signal: AbortSignal.timeout(15000),
  });
  let body = {};
  try {
    body = await response.json();
  } catch {}
  if (!response.ok)
    return {
      error: body.error || "No se pudo sincronizar.",
      conflict: Boolean(body.conflict),
      status: response.status,
    };
  return { result: body };
}

export async function syncAccount(userId, notify = () => {}) {
  if (!navigator.onLine) return;
  return locked(userId, async () => {
    if ((await read("active")) !== userId) {
      notify({ error: "La cuenta local no está activa. Volvé a iniciar sesión." });
      return;
    }
    let state = await getAccount(userId);
    if (!state) {
      notify({ error: "No hay una copia local disponible. Reintentá la sincronización." });
      return;
    }
    while (state.queue.length) {
      const op = state.queue[0];
      if (op.dependsOn) {
        state.error = {
          message: "Hay un cambio anterior pendiente.",
          operationId: op.operationId,
        };
        break;
      }
      notify({ pending: state.queue.length, syncing: true });
      let response;
      try {
        response = await postOperation(op);
      } catch {
        state.error = {
          message:
            "Sin conexión con el servidor. Se reintentará al reconectar.",
          operationId: op.operationId,
        };
        break;
      }
      if (response.error) {
        if (response.status === 422) {
          try {
            const latest = await fetch("/api/sync/snapshot", {
              cache: "no-store",
            });
            if (latest.ok) {
              const data = await latest.json();
              if (data.userId === userId) state.categories = data.categories;
            }
          } catch {}
        }
        state.error = {
          message: response.error,
          conflict: response.conflict,
          status: response.status,
          operationId: op.operationId,
        };
        break;
      }
      state.queue.shift();
      for (const next of state.queue) {
        if (next.dependsOn === op.operationId) {
          next.dependsOn = null;
          next.baseUpdatedAt = response.result.updatedAt;
        }
      }
      const collection =
        op.kind === "clothing" ? state.clothing : state.outfits;
      const local = collection.find((item) => item.id === op.entityId);
      if (local) local.updatedAt = response.result.updatedAt;
      state.error = null;
      await write("account:" + userId, state);
    }
    if (!state.queue.length) {
      try {
        state = await fetchSnapshot(userId, state);
      } catch (error) {
        state.error = {
          message:
            error instanceof Error
              ? error.message
              : "No pudimos actualizar los datos locales.",
        };
      }
    }
    await write("account:" + userId, state);
    notify({ pending: state.queue.length, error: state.error?.message });
    window.dispatchEvent(new Event("wardrobe-sync-changed"));
  });
}

export async function initialize(userId, notify = () => {}, sessionId) {
  if (!navigator.locks) {
    notify({ error: "Este navegador no admite la sincronización local." });
    return;
  }
  try {
    let activated = false;
    let needsSnapshot = false;
    await locked(userId, async () => {
      await navigator.locks.request("wardrobe-active", async () => {
        if ((await read("blocked:" + userId)) === sessionId) return;
        if ((await read("active")) !== userId) {
          await write("active", userId);
          announceAccount();
        }
        activated = true;
      });
      if (!activated) return;
      const old = await getAccount(userId);
      needsSnapshot = !old;
    });
    if (!activated) {
      notify({ error: "La cuenta local está bloqueada. Volvé a iniciar sesión." });
      return;
    }
    if (needsSnapshot) {
      const snapshot = await fetchSnapshot(userId, null);
      await locked(userId, async () => {
        if ((await read("active")) !== userId) return;
        if (!(await getAccount(userId))) await write("account:" + userId, snapshot);
      });
    }
    const state = await getAccount(userId);
    if (state?.queue?.length) await syncAccount(userId, notify);
    else notify({ pending: 0, error: state?.error?.message });
  } catch (error) {
    notify({
      error:
        error instanceof Error
          ? error.message
          : "No pudimos iniciar la sincronización local.",
    });
  }
}
