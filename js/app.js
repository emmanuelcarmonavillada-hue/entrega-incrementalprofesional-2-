/*
  ============================================================================
  SEMANA 13 - ENTREGA INCREMENTAL
  Archivo: app.js
  Función: controlar la lógica de la aplicación.

  Este archivo contiene:
  1. Captura de datos del formulario.
  2. Validación de reglas de negocio.
  3. Control de duplicados.
  4. Persistencia en localStorage.
  5. Renderizado de tabla y estadísticas.
  6. Exportación de datos.
  7. Pruebas automáticas básicas.

  Recomendación para el estudiante:
  lee primero los nombres de las funciones. En JavaScript profesional, una buena
  función debe tener un nombre que explique su responsabilidad.
  ============================================================================
*/

// ---------------------------------------------------------------------------
// BLOQUE 1: Configuración general
// ---------------------------------------------------------------------------
// STORAGE_KEY define el nombre con el que el navegador guardará los registros.
// Si cambias este valor, el navegador creará un nuevo espacio de almacenamiento.
const STORAGE_KEY = "semana13.registroTalleres.v1";

// Diccionario para mostrar etiquetas legibles en la interfaz.
const WORKSHOP_LABELS = {
  agricultura: "Agricultura sostenible",
  tecnologia: "Tecnología para la comunidad",
  emprendimiento: "Emprendimiento rural",
  datos: "Datos y registros productivos",
};

const MODALITY_LABELS = {
  presencial: "Presencial",
  virtual: "Virtual",
  mixta: "Mixta",
};

// Estado central de la aplicación. Aquí se guarda lo que está ocurriendo.
const state = {
  records: [],
  editingId: null,
  eventLog: [],
};

// ---------------------------------------------------------------------------
// BLOQUE 2: Referencias al DOM
// ---------------------------------------------------------------------------
// Guardamos referencias a los elementos HTML para no buscarlos repetidamente.
const elements = {
  form: document.querySelector("#registrationForm"),
  submitButton: document.querySelector("#submitButton"),
  resetButton: document.querySelector("#resetButton"),
  formAlert: document.querySelector("#formAlert"),
  tableBody: document.querySelector("#recordsTableBody"),
  searchInput: document.querySelector("#searchInput"),
  workshopFilter: document.querySelector("#workshopFilter"),
  sortSelect: document.querySelector("#sortSelect"),
  statTotal: document.querySelector("#statTotal"),
  statTopWorkshop: document.querySelector("#statTopWorkshop"),
  statAverageAge: document.querySelector("#statAverageAge"),
  statLastAction: document.querySelector("#statLastAction"),
  eventLog: document.querySelector("#eventLog"),
  testResults: document.querySelector("#testResults"),
  fillValidButton: document.querySelector("#fillValidButton"),
  fillInvalidButton: document.querySelector("#fillInvalidButton"),
  fillDuplicateButton: document.querySelector("#fillDuplicateButton"),
  runTestsButton: document.querySelector("#runTestsButton"),
  seedButton: document.querySelector("#seedButton"),
  exportJsonButton: document.querySelector("#exportJsonButton"),
  exportCsvButton: document.querySelector("#exportCsvButton"),
  clearAllButton: document.querySelector("#clearAllButton"),
};

// ---------------------------------------------------------------------------
// BLOQUE 3: Inicio de la aplicación
// ---------------------------------------------------------------------------
// init() se ejecuta cuando el navegador ya cargó el HTML. Su tarea es preparar
// datos, eventos y primera visualización.
document.addEventListener("DOMContentLoaded", init);

function init() {
  state.records = loadRecords();
  connectEvents();
  renderApp();
  addLog("Aplicación iniciada correctamente.");
  console.info("Semana 13: aplicación cargada. Abre app.js para estudiar la lógica.");
}

function connectEvents() {
  elements.form.addEventListener("submit", handleSubmit);
  elements.resetButton.addEventListener("click", resetForm);

  elements.searchInput.addEventListener("input", renderRecordsTable);
  elements.workshopFilter.addEventListener("change", renderRecordsTable);
  elements.sortSelect.addEventListener("change", renderRecordsTable);

  elements.fillValidButton.addEventListener("click", fillValidExample);
  elements.fillInvalidButton.addEventListener("click", fillInvalidExample);
  elements.fillDuplicateButton.addEventListener("click", fillDuplicateExample);
  elements.runTestsButton.addEventListener("click", runValidationTests);

  elements.seedButton.addEventListener("click", seedSampleData);
  elements.exportJsonButton.addEventListener("click", exportAsJson);
  elements.exportCsvButton.addEventListener("click", exportAsCsv);
  elements.clearAllButton.addEventListener("click", clearAllRecords);
}

// ---------------------------------------------------------------------------
// BLOQUE 4: Captura y limpieza de datos
// ---------------------------------------------------------------------------
// getFormData() convierte los campos HTML en un objeto JavaScript. Esta es una
// práctica importante porque luego se puede validar, guardar, filtrar o exportar.
function getFormData() {
  const formData = new FormData(elements.form);

  return {
    fullName: normalizeText(formData.get("fullName")),
    age: Number(formData.get("age")),
    phone: normalizeText(formData.get("phone")),
    email: normalizeText(formData.get("email")).toLowerCase(),
    municipality: normalizeText(formData.get("municipality")),
    institution: normalizeText(formData.get("institution")),
    workshop: formData.get("workshop"),
    modality: formData.get("modality"),
    notes: normalizeText(formData.get("notes")),
    consent: formData.get("consent") === "on",
  };
}

function normalizeText(value) {
  return String(value || "").trim().replace(/\s+/g, " ");
}

// ---------------------------------------------------------------------------
// BLOQUE 5: Validación
// ---------------------------------------------------------------------------
// Esta función representa el núcleo técnico de la actividad. Su responsabilidad
// es revisar si los datos cumplen las reglas antes de guardarlos.
function validateRegistration(data) {
  const errors = {};

  if (!data.fullName || data.fullName.length < 3) {
    errors.fullName = "Escribe un nombre válido de mínimo 3 caracteres.";
  }

  if (/\d/.test(data.fullName)) {
    errors.fullName = "El nombre no debe contener números.";
  }

  if (!Number.isInteger(data.age) || data.age < 13 || data.age > 100) {
    errors.age = "La edad debe ser un número entre 13 y 100.";
  }

  if (!/^\d{10}$/.test(data.phone)) {
    errors.phone = "El celular debe tener exactamente 10 dígitos numéricos.";
  }

  if (!isValidEmail(data.email)) {
    errors.email = "Escribe un correo con formato válido. Ejemplo: nombre@correo.com";
  }

  if (!data.municipality || data.municipality.length < 3) {
    errors.municipality = "Escribe un municipio o vereda de mínimo 3 caracteres.";
  }

  if (!data.institution || data.institution.length < 3) {
    errors.institution = "Escribe la institución o grupo al que perteneces.";
  }

  if (!data.workshop) {
    errors.workshop = "Selecciona el taller de interés.";
  }

  if (!data.modality) {
    errors.modality = "Selecciona la modalidad de participación.";
  }

  if (data.notes.length > 180) {
    errors.notes = "Las observaciones no deben superar 180 caracteres.";
  }

  if (!data.consent) {
    errors.consent = "Debes confirmar que los datos ingresados son correctos.";
  }

  const duplicated = findDuplicate(data);
  if (duplicated) {
    if (duplicated.email === data.email) {
      errors.email = "Ya existe un registro con este correo.";
    }
    if (duplicated.phone === data.phone) {
      errors.phone = "Ya existe un registro con este número de celular.";
    }
  }

  return {
    isValid: Object.keys(errors).length === 0,
    errors,
  };
}

function isValidEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email);
}

function findDuplicate(data) {
  return state.records.find((record) => {
    const isSameEditingRecord = state.editingId && record.id === state.editingId;
    if (isSameEditingRecord) return false;
    return record.email === data.email || record.phone === data.phone;
  });
}

// ---------------------------------------------------------------------------
// BLOQUE 6: Manejo del envío del formulario
// ---------------------------------------------------------------------------
function handleSubmit(event) {
  event.preventDefault();

  clearFieldStates();
  const data = getFormData();
  const validation = validateRegistration(data);

  if (!validation.isValid) {
    showFieldErrors(validation.errors);
    showAlert("Revisa los campos marcados antes de guardar.", "error");
    addLog("Intento de guardado con errores de validación.");
    return;
  }

  if (state.editingId) {
    updateRecord(data);
  } else {
    createRecord(data);
  }

  saveRecords();
  renderApp();
  resetForm();
  showAlert("Inscripción guardada correctamente.", "success");
}

function createRecord(data) {
  const newRecord = {
    id: crypto.randomUUID ? crypto.randomUUID() : String(Date.now()),
    ...data,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };

  state.records.unshift(newRecord);
  addLog(`Registro creado: ${newRecord.fullName}.`);
}

function updateRecord(data) {
  state.records = state.records.map((record) => {
    if (record.id !== state.editingId) return record;
    return {
      ...record,
      ...data,
      updatedAt: new Date().toISOString(),
    };
  });

  addLog("Registro actualizado correctamente.");
  state.editingId = null;
  elements.submitButton.textContent = "Guardar inscripción";
}

// ---------------------------------------------------------------------------
// BLOQUE 7: Mensajes de error y retroalimentación UX
// ---------------------------------------------------------------------------
function showFieldErrors(errors) {
  Object.entries(errors).forEach(([fieldName, message]) => {
    const field = document.querySelector(`[name="${fieldName}"]`);
    const error = document.querySelector(`#${fieldName}Error`);

    if (!field || !error) return;

    field.closest(".field")?.classList.add("has-error");
    error.textContent = message;
  });

  const firstErrorField = document.querySelector(".field.has-error input, .field.has-error select, .field.has-error textarea");
  firstErrorField?.focus();
}

function clearFieldStates() {
  document.querySelectorAll(".field").forEach((field) => {
    field.classList.remove("has-error", "has-success");
  });

  document.querySelectorAll(".error-message").forEach((error) => {
    error.textContent = "";
  });
}

function showAlert(message, type = "info") {
  elements.formAlert.className = `alert is-visible alert--${type}`;
  elements.formAlert.textContent = message;
}

function hideAlert() {
  elements.formAlert.className = "alert";
  elements.formAlert.textContent = "";
}

// ---------------------------------------------------------------------------
// BLOQUE 8: Persistencia de datos
// ---------------------------------------------------------------------------
// localStorage permite guardar datos en el navegador. No es una base de datos
// real, pero sirve para practicar integridad y persistencia del lado cliente.
function loadRecords() {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    return stored ? JSON.parse(stored) : [];
  } catch (error) {
    console.error("No se pudieron cargar los registros:", error);
    return [];
  }
}

function saveRecords() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state.records));
}

// ---------------------------------------------------------------------------
// BLOQUE 9: Renderizado general
// ---------------------------------------------------------------------------
function renderApp() {
  renderStats();
  renderRecordsTable();
  renderEventLog();
}

function renderStats() {
  elements.statTotal.textContent = String(state.records.length);
  elements.statTopWorkshop.textContent = getTopWorkshopLabel();
  elements.statAverageAge.textContent = getAverageAge();
  elements.statLastAction.textContent = state.eventLog[0] || "Sin acciones";
}

function getTopWorkshopLabel() {
  if (state.records.length === 0) return "Sin datos";

  const counts = state.records.reduce((acc, record) => {
    acc[record.workshop] = (acc[record.workshop] || 0) + 1;
    return acc;
  }, {});

  const [topWorkshop] = Object.entries(counts).sort((a, b) => b[1] - a[1])[0];
  return WORKSHOP_LABELS[topWorkshop] || "Sin datos";
}

function getAverageAge() {
  if (state.records.length === 0) return "0";

  const totalAge = state.records.reduce((sum, record) => sum + Number(record.age || 0), 0);
  return (totalAge / state.records.length).toFixed(1);
}

function renderRecordsTable() {
  const records = getFilteredRecords();

  if (records.length === 0) {
    elements.tableBody.innerHTML = `<tr><td colspan="8" class="empty-state">No hay registros para mostrar.</td></tr>`;
    return;
  }

  elements.tableBody.innerHTML = records.map((record) => `
    <tr>
      <td><strong>${escapeHtml(record.fullName)}</strong></td>
      <td>${record.age}</td>
      <td>${escapeHtml(record.phone)}</td>
      <td>${escapeHtml(record.email)}</td>
      <td>${escapeHtml(record.municipality)}</td>
      <td><span class="badge">${WORKSHOP_LABELS[record.workshop] || record.workshop}</span></td>
      <td>${MODALITY_LABELS[record.modality] || record.modality}</td>
      <td>
        <div class="table-actions">
          <button class="edit" type="button" onclick="editRecord('${record.id}')">Editar</button>
          <button class="delete" type="button" onclick="deleteRecord('${record.id}')">Eliminar</button>
        </div>
      </td>
    </tr>
  `).join("");
}

function getFilteredRecords() {
  const search = elements.searchInput.value.trim().toLowerCase();
  const workshop = elements.workshopFilter.value;
  const sort = elements.sortSelect.value;

  let records = [...state.records];

  if (search) {
    records = records.filter((record) => {
      const searchableText = [
        record.fullName,
        record.email,
        record.phone,
        record.municipality,
        record.institution,
        WORKSHOP_LABELS[record.workshop],
      ].join(" ").toLowerCase();

      return searchableText.includes(search);
    });
  }

  if (workshop) {
    records = records.filter((record) => record.workshop === workshop);
  }

  if (sort === "name") {
    records.sort((a, b) => a.fullName.localeCompare(b.fullName));
  }

  if (sort === "workshop") {
    records.sort((a, b) => (WORKSHOP_LABELS[a.workshop] || "").localeCompare(WORKSHOP_LABELS[b.workshop] || ""));
  }

  if (sort === "age") {
    records.sort((a, b) => Number(a.age) - Number(b.age));
  }

  if (sort === "recent") {
    records.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  }

  return records;
}

// ---------------------------------------------------------------------------
// BLOQUE 10: Editar, eliminar y limpiar
// ---------------------------------------------------------------------------
window.editRecord = function editRecord(id) {
  const record = state.records.find((item) => item.id === id);
  if (!record) return;

  state.editingId = id;
  elements.form.fullName.value = record.fullName;
  elements.form.age.value = record.age;
  elements.form.phone.value = record.phone;
  elements.form.email.value = record.email;
  elements.form.municipality.value = record.municipality;
  elements.form.institution.value = record.institution;
  elements.form.workshop.value = record.workshop;
  elements.form.modality.value = record.modality;
  elements.form.notes.value = record.notes || "";
  elements.form.consent.checked = true;

  elements.submitButton.textContent = "Actualizar inscripción";
  hideAlert();
  clearFieldStates();
  document.querySelector("#formulario").scrollIntoView({ behavior: "smooth" });
  addLog(`Editando registro de ${record.fullName}.`);
};

window.deleteRecord = function deleteRecord(id) {
  const record = state.records.find((item) => item.id === id);
  if (!record) return;

  const confirmDelete = confirm(`¿Eliminar el registro de ${record.fullName}?`);
  if (!confirmDelete) return;

  state.records = state.records.filter((item) => item.id !== id);
  saveRecords();
  renderApp();
  addLog(`Registro eliminado: ${record.fullName}.`);
};

function resetForm() {
  elements.form.reset();
  state.editingId = null;
  elements.submitButton.textContent = "Guardar inscripción";
  clearFieldStates();
  hideAlert();
}

function clearAllRecords() {
  if (state.records.length === 0) {
    showAlert("No hay registros para borrar.", "info");
    return;
  }

  const confirmClear = confirm("¿Seguro que deseas borrar todos los registros? Esta acción no se puede deshacer.");
  if (!confirmClear) return;

  state.records = [];
  saveRecords();
  renderApp();
  addLog("Todos los registros fueron eliminados.");
  showAlert("Registros eliminados correctamente.", "info");
}

// ---------------------------------------------------------------------------
// BLOQUE 11: Exportación de datos
// ---------------------------------------------------------------------------
function exportAsJson() {
  if (state.records.length === 0) {
    showAlert("No hay registros para exportar.", "info");
    return;
  }

  const content = JSON.stringify(state.records, null, 2);
  downloadFile("registros_talleres.json", content, "application/json");
  addLog("Registros exportados en formato JSON.");
}

function exportAsCsv() {
  if (state.records.length === 0) {
    showAlert("No hay registros para exportar.", "info");
    return;
  }

  const headers = ["Nombre", "Edad", "Celular", "Correo", "Municipio", "Institución", "Taller", "Modalidad", "Observaciones"];
  const rows = state.records.map((record) => [
    record.fullName,
    record.age,
    record.phone,
    record.email,
    record.municipality,
    record.institution,
    WORKSHOP_LABELS[record.workshop] || record.workshop,
    MODALITY_LABELS[record.modality] || record.modality,
    record.notes || "",
  ]);

  const csv = [headers, ...rows]
    .map((row) => row.map((cell) => `"${String(cell).replaceAll('"', '""')}"`).join(","))
    .join("\n");

  downloadFile("registros_talleres.csv", csv, "text/csv;charset=utf-8");
  addLog("Registros exportados en formato CSV.");
}

function downloadFile(filename, content, type) {
  const blob = new Blob([content], { type });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

// ---------------------------------------------------------------------------
// BLOQUE 12: Datos de prueba y ejemplos
// ---------------------------------------------------------------------------
function fillValidExample() {
  const example = {
    fullName: "Laura Gómez",
    age: 17,
    phone: "3001234567",
    email: `laura${Date.now()}@correo.com`,
    municipality: "El Progreso",
    institution: "I.E. Rural El Progreso",
    workshop: "agricultura",
    modality: "presencial",
    notes: "Interesada en fortalecer el proyecto de huerta escolar.",
  };

  fillForm(example, true);
  addLog("Datos válidos cargados en el formulario.");
}

function fillInvalidExample() {
  const example = {
    fullName: "Ana123",
    age: 11,
    phone: "abc123",
    email: "correo-invalido",
    municipality: "",
    institution: "",
    workshop: "",
    modality: "",
    notes: "",
  };

  fillForm(example, false);
  addLog("Datos inválidos cargados para prueba.");
}

function fillDuplicateExample() {
  if (state.records.length === 0) {
    seedSampleData();
  }

  const firstRecord = state.records[0];
  fillForm({ ...firstRecord, fullName: "Duplicado de prueba" }, true);
  addLog("Ejemplo duplicado cargado en el formulario.");
}

function fillForm(data, consent) {
  elements.form.fullName.value = data.fullName || "";
  elements.form.age.value = data.age || "";
  elements.form.phone.value = data.phone || "";
  elements.form.email.value = data.email || "";
  elements.form.municipality.value = data.municipality || "";
  elements.form.institution.value = data.institution || "";
  elements.form.workshop.value = data.workshop || "";
  elements.form.modality.value = data.modality || "";
  elements.form.notes.value = data.notes || "";
  elements.form.consent.checked = consent;
  clearFieldStates();
  hideAlert();
}

function seedSampleData() {
  const now = new Date().toISOString();
  const sample = [
    {
      id: crypto.randomUUID ? crypto.randomUUID() : "sample-1",
      fullName: "Ana María Ríos",
      age: 16,
      phone: "3105551201",
      email: "ana.rios@correo.com",
      municipality: "El Progreso",
      institution: "I.E. Rural El Progreso",
      workshop: "agricultura",
      modality: "presencial",
      notes: "Participa en el semillero ambiental.",
      consent: true,
      createdAt: now,
      updatedAt: now,
    },
    {
      id: crypto.randomUUID ? crypto.randomUUID() : "sample-2",
      fullName: "Carlos Andrés Peña",
      age: 18,
      phone: "3205551488",
      email: "carlos.pena@correo.com",
      municipality: "La Esperanza",
      institution: "Grupo Juvenil Rural",
      workshop: "tecnologia",
      modality: "mixta",
      notes: "Quiere apoyar la página comunitaria.",
      consent: true,
      createdAt: now,
      updatedAt: now,
    },
    {
      id: crypto.randomUUID ? crypto.randomUUID() : "sample-3",
      fullName: "Mariana López",
      age: 15,
      phone: "3155559022",
      email: "mariana.lopez@correo.com",
      municipality: "Santa Elena",
      institution: "Club de Emprendimiento",
      workshop: "emprendimiento",
      modality: "virtual",
      notes: "Interés en ventas digitales.",
      consent: true,
      createdAt: now,
      updatedAt: now,
    },
  ];

  const existingKeys = new Set(state.records.map((record) => `${record.email}-${record.phone}`));
  const newRecords = sample.filter((record) => !existingKeys.has(`${record.email}-${record.phone}`));

  state.records = [...newRecords, ...state.records];
  saveRecords();
  renderApp();
  addLog("Datos de muestra cargados.");
}

// ---------------------------------------------------------------------------
// BLOQUE 13: Pruebas automáticas básicas
// ---------------------------------------------------------------------------
// Estas pruebas revisan la función validateRegistration(). Son ejemplos simples
// para que el estudiante entienda la idea de probar reglas de forma sistemática.
function runValidationTests() {
  const originalRecords = [...state.records];
  state.records = [
    {
      id: "test-duplicate",
      fullName: "Registro existente",
      age: 20,
      phone: "3000000000",
      email: "existe@correo.com",
      municipality: "Prueba",
      institution: "Institución",
      workshop: "datos",
      modality: "virtual",
      notes: "",
      consent: true,
    },
  ];

  const validData = {
    fullName: "Persona Válida",
    age: 18,
    phone: "3111111111",
    email: "persona@correo.com",
    municipality: "Municipio",
    institution: "Institución Educativa",
    workshop: "tecnologia",
    modality: "presencial",
    notes: "",
    consent: true,
  };

  const testCases = [
    {
      name: "Acepta un registro válido",
      data: validData,
      expected: true,
    },
    {
      name: "Rechaza nombre demasiado corto",
      data: { ...validData, fullName: "A" },
      expected: false,
    },
    {
      name: "Rechaza nombre con números",
      data: { ...validData, fullName: "Ana123" },
      expected: false,
    },
    {
      name: "Rechaza celular con letras o longitud incorrecta",
      data: { ...validData, phone: "abc123" },
      expected: false,
    },
    {
      name: "Rechaza edad menor a 13",
      data: { ...validData, age: 12 },
      expected: false,
    },
    {
      name: "Rechaza correo inválido",
      data: { ...validData, email: "correo-mal" },
      expected: false,
    },
    {
      name: "Rechaza correo duplicado",
      data: { ...validData, email: "existe@correo.com" },
      expected: false,
    },
  ];

  const results = testCases.map((test) => {
    const result = validateRegistration(test.data).isValid;
    return {
      name: test.name,
      passed: result === test.expected,
    };
  });

  state.records = originalRecords;
  renderTestResults(results);
  addLog("Pruebas automáticas ejecutadas.");
}

function renderTestResults(results) {
  elements.testResults.innerHTML = results.map((result) => `
    <div class="test-result ${result.passed ? "test-result--pass" : "test-result--fail"}">
      ${result.passed ? "Aprobada" : "Fallida"}: ${result.name}
    </div>
  `).join("");
}

// ---------------------------------------------------------------------------
// BLOQUE 14: Registro de eventos
// ---------------------------------------------------------------------------
function addLog(message) {
  const time = new Date().toLocaleTimeString("es-CO", {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });

  state.eventLog.unshift(`${time} - ${message}`);
  state.eventLog = state.eventLog.slice(0, 8);
  renderEventLog();
  renderStats();
}

function renderEventLog() {
  if (state.eventLog.length === 0) {
    elements.eventLog.innerHTML = "<li>Sin eventos registrados.</li>";
    return;
  }

  elements.eventLog.innerHTML = state.eventLog.map((item) => `<li>${escapeHtml(item)}</li>`).join("");
}

// ---------------------------------------------------------------------------
// BLOQUE 15: Utilidad de seguridad básica para renderizar texto
// ---------------------------------------------------------------------------
// escapeHtml evita que un texto del usuario se convierta en HTML ejecutable.
// Es una práctica inicial para hablar de seguridad en interfaces web.
function escapeHtml(value) {
  return String(value || "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}
