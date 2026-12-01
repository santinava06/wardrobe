import {
  activeAccount,
  getAccount,
  saveLocal,
  syncAccount,
  inspectConflict,
  resolveConflict,
} from "/offline-store.js";

const app = document.querySelector("#app");
const connection = document.querySelector("#connection");
let userId,
  state,
  editing = false;
const colors = [
  "Blanco",
  "Negro",
  "Gris",
  "Beige",
  "Marrón",
  "Azul",
  "Verde",
  "Rojo",
  "Rosa",
  "Violeta",
  "Amarillo",
  "Naranja",
  "Multicolor",
];
const seasons = ["Todo el año", "Primavera", "Verano", "Otoño", "Invierno"];
const statuses = {
  AVAILABLE: "Disponible",
  LAUNDRY: "En lavado",
  UNAVAILABLE: "No disponible",
};
const imageTypes = ["image/jpeg", "image/png", "image/webp"];

function el(tag, props = {}, ...children) {
  const node = document.createElement(tag);
  for (const [key, value] of Object.entries(props)) {
    if (key === "class") node.className = value;
    else if (key.startsWith("on"))
      node.addEventListener(key.slice(2).toLowerCase(), value);
    else if (
      key === "checked" ||
      key === "required" ||
      key === "multiple" ||
      key === "disabled"
    )
      node[key] = Boolean(value);
    else if (value !== undefined && value !== null)
      node.setAttribute(key, String(value));
  }
  for (const child of children.flat())
    if (child !== null && child !== undefined)
      node.append(
        child instanceof Node ? child : document.createTextNode(String(child)),
      );
  return node;
}
function button(text, handler, primary = false) {
  return el(
    "button",
    { type: "button", class: primary ? "primary" : "", onClick: handler },
    text,
  );
}
function notice(text, error = false) {
  return el(
    "p",
    {
      class: "notice" + (error ? " error" : ""),
      role: error ? "alert" : "status",
    },
    text,
  );
}
function link(text, path) {
  return el("a", { href: path, class: "button" }, text);
}
function image(blob, name, className = "photo") {
  if (!blob)
    return el("div", {
      class: className,
      "aria-label": "Imagen no disponible",
    });
  const node = el("img", { class: className, alt: name });
  const url = URL.createObjectURL(blob);
  node.src = url;
  node.addEventListener("load", () => URL.revokeObjectURL(url), { once: true });
  node.addEventListener("error", () => URL.revokeObjectURL(url), {
    once: true,
  });
  return node;
}
function field(label, name, value = "", options = {}) {
  const input = el(options.multiline ? "textarea" : "input", {
    name,
    type: options.type || "text",
    value: options.multiline ? undefined : value,
    required: options.required,
    maxlength: options.max,
  });
  if (options.multiline) input.value = value;
  return el("label", {}, label, input);
}
function select(label, name, value, options) {
  const input = el("select", { name, required: true, "aria-label": label });
  for (const [key, text] of options)
    input.append(el("option", { value: key }, text));
  input.value = value;
  return el("label", {}, label, input);
}
function setStatus() {
  if (!state) return;
  const count = state.queue.length;
  connection.textContent =
    (navigator.onLine ? "En línea" : "Sin conexión") +
    (count
      ? " · " +
        count +
        (count === 1 ? " cambio pendiente" : " cambios pendientes")
      : state.error
        ? " · Revisar sincronización"
        : state.savedAt
          ? " · Al día"
          : " · Sin copia completa");
}
async function reload() {
  if (!userId) return;
  state = await getAccount(userId);
  setStatus();
  if (!editing) showHome();
}
function syncNow() {
  if (!navigator.onLine) {
    setStatus();
    return;
  }
  syncAccount(userId, () => reload()).catch((error) => {
    connection.textContent = error.message;
  });
}
function showHome() {
  editing = false;
  app.replaceChildren();
  app.append(
    el("h1", {}, "Tu armario"),
    el("p", { class: "muted" }, "Datos guardados en este dispositivo."),
  );
  if (!navigator.onLine)
    app.append(
      notice(
        "Los cambios se guardarán en este dispositivo y se enviarán al recuperar la conexión.",
      ),
    );
  if (state.error) {
    const box = el(
      "div",
      { class: "notice error" },
      el("p", {}, state.error.message),
    );
    if (state.error.operationId)
      box.append(
        button("Revisar cambio", () => review(state.error.operationId)),
      );
    app.append(box);
  }
  const toolbar = el(
    "div",
    { class: "toolbar" },
    button("Agregar prenda", () => clothingForm(), true),
    button("Crear outfit", () => outfitForm(), true),
  );
  if (navigator.onLine)
    toolbar.append(
      button("Sincronizar", syncNow),
      link("Volver a Wardrobe", "/"),
    );
  app.append(toolbar);
  const clothes = el("section", { class: "panel" }, el("h2", {}, "Prendas"));
  if (!state.clothing.length)
    clothes.append(el("p", { class: "muted" }, "Todavía no hay prendas."));
  else {
    const grid = el("div", { class: "grid" });
    for (const item of state.clothing) {
      const cat = state.categories.find(
        (entry) => entry.id === item.categoryId,
      );
      const tile = el(
        "article",
        { class: "card" },
        image(state.media["photo:" + item.images?.[0]?.id], item.name),
        el("h3", {}, item.name),
        el("p", {}, cat?.name || "Categoría no disponible"),
        button("Editar", () => clothingForm(item)),
      );
      grid.append(tile);
    }
    clothes.append(grid);
  }
  const outfits = el("section", { class: "panel" }, el("h2", {}, "Outfits"));
  if (!state.outfits.length)
    outfits.append(el("p", { class: "muted" }, "Todavía no hay outfits."));
  else {
    const grid = el("div", { class: "grid" });
    for (const outfit of state.outfits) {
      const first = state.clothing.find(
        (item) => item.id === outfit.itemIds?.[0],
      );
      const blob =
        state.media["cover:" + outfit.id] ||
        (first && state.media["photo:" + first.images?.[0]?.id]);
      grid.append(
        el(
          "article",
          { class: "card" },
          image(blob, outfit.name),
          el("h3", {}, outfit.name),
          el(
            "p",
            {},
            outfit.itemIds.length +
              (outfit.itemIds.length === 1 ? " prenda" : " prendas"),
          ),
          button("Editar", () => outfitForm(outfit)),
        ),
      );
    }
    outfits.append(grid);
  }
  app.append(clothes, outfits);
}
function filePicker(label, capture = false) {
  const input = el("input", {
    type: "file",
    accept: imageTypes.join(","),
    multiple: !capture,
  });
  if (capture) input.setAttribute("capture", "environment");
  return { input, label: el("label", {}, label, input) };
}
function clothingForm(original) {
  editing = true;
  const item = original || {
    id: crypto.randomUUID(),
    name: "",
    description: "",
    categoryId: "",
    primaryColor: "",
    secondaryColors: [],
    brand: "",
    season: seasons[0],
    style: "",
    occasion: "",
    status: "AVAILABLE",
    images: [],
    updatedAt: null,
  };
  const form = el("form", { class: "panel form" });
  const feedback = el("div", { "aria-live": "polite" });
  let photos = (item.images || []).map((photo) => ({
    id: photo.id,
    source: photo.source || "server",
    blob: state.media["photo:" + photo.id],
    crop: Boolean(photo.crop),
    keep: true,
  }));
  const preview = el("div", { class: "preview-list" });
  function showPhotos() {
    preview.replaceChildren();
    for (const photo of photos) {
      const keep = el("input", {
        type: "checkbox",
        checked: photo.keep,
        onChange: (event) => {
          photo.keep = event.target.checked;
        },
      });
      const block = el(
        "div",
        { class: "preview-item" },
        image(photo.blob, "Vista previa"),
        el("label", {}, keep, "Conservar"),
      );
      if (photo.source === "new") {
        const crop = el("input", {
          type: "checkbox",
          checked: photo.crop,
          onChange: (event) => {
            photo.crop = event.target.checked;
          },
        });
        block.append(el("label", {}, crop, "Recortar"));
      }
      preview.append(block);
    }
  }
  const picker = filePicker("Elegir fotos");
  const camera = filePicker("Tomar una foto", true);
  function addFiles(event) {
    const files = Array.from(event.currentTarget.files || []);
    event.currentTarget.value = "";
    if (
      photos.filter((photo) => photo.keep).length + files.length > 5 ||
      files.some(
        (file) =>
          !imageTypes.includes(file.type) ||
          !file.size ||
          file.size > 10 * 1024 * 1024,
      )
    ) {
      feedback.replaceChildren(
        notice(
          "Elegí hasta 5 fotos JPEG, PNG o WebP de hasta 10 MB cada una.",
          true,
        ),
      );
      return;
    }
    photos = photos.filter((photo) => photo.keep);
    for (const blob of files)
      photos.push({
        id: crypto.randomUUID(),
        source: "new",
        blob,
        crop: false,
        keep: true,
      });
    feedback.replaceChildren();
    showPhotos();
  }
  picker.input.addEventListener("change", addFiles);
  camera.input.addEventListener("change", addFiles);
  const categoryOptions = [
    ["", "Elegí una categoría"],
    ...state.categories.map((cat) => [
      cat.id,
      (state.categories.find((parent) => parent.id === cat.parentId)?.name
        ? state.categories.find((parent) => parent.id === cat.parentId).name +
          " / "
        : "") + cat.name,
    ]),
  ];
  form.append(
    el("h1", {}, original ? "Editar prenda" : "Agregar prenda"),
    preview,
    picker.label,
    camera.label,
    field("Nombre", "name", item.name, { required: true, max: 100 }),
    select("Categoría", "categoryId", item.categoryId, categoryOptions),
    select("Color principal", "primaryColor", item.primaryColor, [
      ["", "Elegí un color"],
      ...colors.map((color) => [color, color]),
    ]),
    field(
      "Colores secundarios",
      "secondaryColors",
      (item.secondaryColors || []).join(", "),
      { max: 200 },
    ),
    field("Marca", "brand", item.brand, { max: 100 }),
    select(
      "Temporada",
      "season",
      item.season,
      seasons.map((season) => [season, season]),
    ),
    field("Estilo", "style", item.style, { required: true, max: 80 }),
    field("Ocasión", "occasion", item.occasion, { max: 100 }),
    select("Disponibilidad", "status", item.status, Object.entries(statuses)),
    field("Descripción", "description", item.description, {
      multiline: true,
      max: 1200,
    }),
    feedback,
  );
  showPhotos();
  form.append(
    el(
      "div",
      { class: "actions" },
      button("Cancelar", () => {
        editing = false;
        showHome();
      }),
      el("button", { type: "submit", class: "primary" }, "Guardar prenda"),
    ),
  );
  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    const data = new FormData(form),
      values = Object.fromEntries(data);
    if (String(values.name).trim().length < 2 || !String(values.style).trim()) {
      feedback.replaceChildren(
        notice("Ingresá un nombre de al menos 2 caracteres y un estilo.", true),
      );
      return;
    }
    const kept = photos.filter((photo) => photo.keep);
    if (
      !kept.length ||
      kept.length > 5 ||
      kept.some((photo) => photo.source === "new" && !photo.blob)
    ) {
      feedback.replaceChildren(
        notice("Agregá entre 1 y 5 fotos disponibles.", true),
      );
      return;
    }
    const images = kept.map((photo) => ({
      id: photo.id,
      source: photo.source,
      crop: photo.crop,
    }));
    const next = {
      ...item,
      ...values,
      name: String(values.name).trim(),
      secondaryColors: String(values.secondaryColors)
        .split(",")
        .map((x) => x.trim())
        .filter(Boolean),
      images,
    };
    try {
      const photoFiles = kept
        .filter((photo) => photo.source === "new")
        .map((photo) => ({ id: photo.id, blob: photo.blob, name: "foto.jpg" }));
      state = await saveLocal(userId, "clothing", next, values, {
        images,
        photos: photoFiles,
      });
      editing = false;
      showHome();
      setStatus();
      syncNow();
    } catch (error) {
      feedback.replaceChildren(
        notice(error.message || "No pudimos guardar el cambio local.", true),
      );
    }
  });
  app.replaceChildren(form);
}
function outfitForm(original) {
  editing = true;
  const outfit = original || {
    id: crypto.randomUUID(),
    name: "",
    description: "",
    occasion: "",
    season: seasons[0],
    style: "",
    itemIds: [],
    hasCover: false,
    updatedAt: null,
  };
  const form = el("form", { class: "panel form" }),
    feedback = el("div", { "aria-live": "polite" });
  const picker = filePicker("Seleccionar portada");
  picker.input.removeAttribute("multiple");
  const existingCover = state.media["cover:" + outfit.id];
  const preview = el(
    "div",
    { class: "preview-list" },
    existingCover ? image(existingCover, "Portada actual", "thumb") : null,
  );
  const remove = el("input", { type: "checkbox", name: "removeCover" });
  const choices = el("div", { class: "form" });
  for (const item of state.clothing) {
    const check = el("input", {
      type: "checkbox",
      name: "items",
      value: item.id,
      checked: outfit.itemIds.includes(item.id),
    });
    choices.append(
      el(
        "label",
        { class: "choice" },
        check,
        image(state.media["photo:" + item.images?.[0]?.id], "", "thumb"),
        item.name,
      ),
    );
  }
  form.append(
    el("h1", {}, original ? "Editar outfit" : "Crear outfit"),
    field("Nombre", "name", outfit.name, { required: true, max: 100 }),
    field("Descripción", "description", outfit.description, {
      multiline: true,
      max: 1200,
    }),
    field("Ocasión", "occasion", outfit.occasion, { max: 100 }),
    field("Estilo", "style", outfit.style, { max: 80 }),
    select(
      "Temporada",
      "season",
      outfit.season,
      seasons.map((season) => [season, season]),
    ),
    el("h2", {}, "Portada"),
    preview,
    picker.label,
    ...(outfit.hasCover
      ? [el("label", { class: "choice" }, remove, "Quitar portada")]
      : []),
    el("h2", {}, "Prendas"),
    choices,
    feedback,
    el(
      "div",
      { class: "actions" },
      button("Cancelar", () => {
        editing = false;
        showHome();
      }),
      el("button", { type: "submit", class: "primary" }, "Guardar outfit"),
    ),
  );
  picker.input.addEventListener("change", () => {
    const file = picker.input.files?.[0];
    preview.replaceChildren();
    if (file) preview.append(image(file, "Vista previa", "thumb"));
    else if (existingCover)
      preview.append(image(existingCover, "Portada actual", "thumb"));
  });
  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    const data = new FormData(form),
      itemIds = data.getAll("items").map(String),
      file = picker.input.files?.[0];
    if (String(data.get("name")).trim().length < 2 || !itemIds.length) {
      feedback.replaceChildren(
        notice("Ingresá un nombre y elegí al menos una prenda.", true),
      );
      return;
    }
    if (
      file &&
      (!imageTypes.includes(file.type) ||
        !file.size ||
        file.size > 10 * 1024 * 1024)
    ) {
      feedback.replaceChildren(
        notice("Elegí una portada JPEG, PNG o WebP de hasta 10 MB.", true),
      );
      return;
    }
    const cover =
      file || (!remove.checked && outfit.coverPending ? existingCover : null);
    const coverAction = cover ? "new" : remove.checked ? "remove" : "keep";
    const values = {
      name: String(data.get("name")).trim(),
      description: String(data.get("description")),
      occasion: String(data.get("occasion")),
      season: String(data.get("season")),
      style: String(data.get("style")),
      itemIds,
      cover: coverAction,
    };
    const next = {
      ...outfit,
      ...values,
      itemIds,
      hasCover:
        coverAction === "new" || (coverAction === "keep" && outfit.hasCover),
      coverPending: coverAction === "new",
    };
    try {
      state = await saveLocal(userId, "outfit", next, values, { cover });
      editing = false;
      showHome();
      setStatus();
      syncNow();
    } catch (error) {
      feedback.replaceChildren(
        notice(error.message || "No pudimos guardar el cambio local.", true),
      );
    }
  });
  app.replaceChildren(form);
}
async function review(operationId) {
  editing = true;
  const panel = el(
    "section",
    { class: "panel" },
    el("h1", {}, "Revisar cambio pendiente"),
    notice("Consultando la versión del servidor…"),
  );
  app.replaceChildren(panel);
  try {
    const { remote, local } = await inspectConflict(userId, operationId);
    const summarize = (value) =>
      value
        ? JSON.stringify(value, null, 2)
        : "Este elemento ya no existe en el servidor.";
    panel.replaceChildren(
      el("h1", {}, "Revisar cambio pendiente"),
      el("p", {}, "Compará ambas versiones antes de elegir."),
      el("h2", {}, "Tu cambio"),
      el("pre", {}, summarize(local)),
      el("h2", {}, "Versión del servidor"),
      el("pre", {}, summarize(remote)),
    );
    const feedback = el("div", { "aria-live": "polite" });
    async function decide(choice) {
      if (
        !confirm(
          choice === "local"
            ? "¿Aplicar tus cambios sobre la versión del servidor?"
            : "¿Descartar todos los cambios locales pendientes de este elemento?",
        )
      )
        return;
      try {
        await resolveConflict(
          userId,
          operationId,
          choice,
          remote?.updatedAt || null,
        );
        editing = false;
        await reload();
        syncNow();
      } catch (error) {
        feedback.replaceChildren(notice(error.message, true));
      }
    }
    panel.append(
      feedback,
      el(
        "div",
        { class: "actions" },
        button("Volver", () => {
          editing = false;
          showHome();
        }),
        button("Usar versión del servidor", () => decide("server")),
        remote
          ? button("Aplicar mi cambio", () => decide("local"), true)
          : null,
      ),
    );
  } catch (error) {
    panel.append(
      notice(error.message || "No pudimos revisar el cambio.", true),
      button("Volver", () => {
        editing = false;
        showHome();
      }),
    );
  }
}
async function init() {
  try {
    const active = await activeAccount();
    if (!active?.state) {
      connection.textContent = navigator.onLine ? "En línea" : "Sin conexión";
      app.replaceChildren(
        el("h1", {}, "No hay datos locales"),
        el(
          "p",
          {},
          "Iniciá sesión con conexión para guardar tu armario en este dispositivo.",
        ),
        link("Iniciar sesión", "/login"),
      );
      return;
    }
    userId = active.userId;
    state = active.state;
    setStatus();
    showHome();
    window.addEventListener("online", () => {
      setStatus();
      syncNow();
    });
    window.addEventListener("offline", setStatus);
    window.addEventListener("wardrobe-sync-changed", reload);
    window.addEventListener("wardrobe-account-changed", async () => {
      const active = await activeAccount();
      if (active?.userId !== userId) window.location.reload();
    });
    setInterval(() => {
      if (navigator.onLine) syncNow();
    }, 30000);
    syncNow();
  } catch (error) {
    app.replaceChildren(
      el("h1", {}, "No pudimos abrir los datos locales"),
      notice(error.message || "Revisá el almacenamiento del navegador.", true),
    );
  }
}
init();
