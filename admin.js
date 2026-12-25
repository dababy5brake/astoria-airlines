
import { supabase } from "./supabase.js";

// ==========================================
// ASTORIA AIRLINES ADMIN CONTROL CENTRE
// ==========================================

const $ = (id) => document.getElementById(id);

let currentSection = "overview";
let editingId = null;
let currentUser = null;

const sections = {
  routes: {
    title: "Route Management",
    description: "Create and manage Astoria destinations.",
    table: "routes",
    fields: [
      { name: "origin", label: "Origin", required: true },
      { name: "destination", label: "Destination", required: true },
      { name: "origin_code", label: "Origin airport code" },
      { name: "destination_code", label: "Destination airport code" },
      { name: "active", label: "Active route", type: "checkbox" }
    ],
    columns: ["origin", "destination", "origin_code", "destination_code", "active"]
  },

  aircraft: {
    title: "Fleet Management",
    description: "Manage aircraft and cabin configurations.",
    table: "aircraft",
    fields: [
      { name: "aircraft_name", label: "Aircraft name", required: true },
      { name: "aircraft_code", label: "Aircraft code" },
      { name: "registration", label: "Registration" },
      { name: "cabin_configuration", label: "Cabin configuration (JSON)", type: "json" },
      { name: "active", label: "Active aircraft", type: "checkbox" }
    ],
    columns: ["aircraft_name", "aircraft_code", "registration", "active"]
  },

  flights: {
    title: "Flight Management",
    description: "Create and update scheduled flights.",
    table: "flights",
    fields: [
      { name: "flight_number", label: "Flight number", required: true },
      { name: "route_id", label: "Route", type: "route" },
      { name: "aircraft_id", label: "Aircraft", type: "aircraft" },
      { name: "departure_at", label: "Departure", type: "datetime" },
      { name: "arrival_at", label: "Arrival", type: "datetime" },
      { name: "status", label: "Status", type: "select",
        options: ["scheduled", "delayed", "cancelled", "completed"] },
      { name: "cabin_prices", label: "Cabin prices (JSON)", type: "json" }
    ],
    columns: ["flight_number", "route_id", "aircraft_id", "departure_at", "status"]
  },

  bookings: {
    title: "Booking Management",
    description: "Review and manage customer reservations.",
    table: "bookings",
    fields: [
      { name: "booking_reference", label: "Booking reference" },
      { name: "customer_id", label: "Customer user ID" },
      { name: "flight_id", label: "Flight ID" },
      { name: "cabin_class", label: "Cabin class", type: "select",
        options: ["Economy", "Premium Economy", "Business", "Signature"] },
      { name: "booking_status", label: "Booking status", type: "select",
        options: ["pending", "confirmed", "cancelled", "completed"] },
      { name: "total_amount", label: "Total amount", type: "number" }
    ],
    columns: ["booking_reference", "cabin_class", "booking_status", "total_amount"]
  },

  news: {
    title: "News Management",
    description: "Publish announcements on the Astoria website.",
    table: "news",
    fields: [
      { name: "title", label: "Headline", required: true },
      { name: "content", label: "Article content", type: "textarea" },
      { name: "image_url", label: "Image URL" },
      { name: "published", label: "Publish article", type: "checkbox" }
    ],
    columns: ["title", "published", "created_at"]
  },

  offers: {
    title: "Offers Management",
    description: "Create and manage promotional offers.",
    table: "offers",
    fields: [
      { name: "title", label: "Offer title", required: true },
      { name: "description", label: "Description", type: "textarea" },
      { name: "discount_percent", label: "Discount percentage", type: "number" },
      { name: "active", label: "Activate offer", type: "checkbox" }
    ],
    columns: ["title", "discount_percent", "active"]
  },

  menus: {
    title: "Onboard Menu Management",
    description: "Manage American and Qatar menu selections.",
    table: "menus",
    fields: [
      { name: "menu_name", label: "Menu name", required: true },
      { name: "menu_type", label: "Menu type", type: "select",
        options: ["American", "Qatar"] },
      { name: "cabin_class", label: "Cabin class", type: "select",
        options: ["Economy", "Premium Economy", "Business", "Signature"] },
      { name: "items", label: "Menu items (JSON array)", type: "json" },
      { name: "published", label: "Publish menu", type: "checkbox" }
    ],
    columns: ["menu_name", "menu_type", "cabin_class", "published"]
  }
};

// ==========================================
// NOTIFICATIONS
// ==========================================

function notify(message, error = false) {
  const notice = $("notice");
  notice.textContent = message;
  notice.classList.remove("hidden", "error");

  if (error) notice.classList.add("error");

  window.scrollTo({ top: 0, behavior: "smooth" });
}

// ==========================================
// AUTHENTICATION
// ==========================================

function showLogin() {
  $("login-screen").classList.remove("hidden");
  $("dashboard").classList.add("hidden");
}

function showDashboard() {
  $("login-screen").classList.add("hidden");
  $("dashboard").classList.remove("hidden");
}

async function checkAdmin(user) {
  if (!user) return false;

  const { data, error } = await supabase
    .from("admin_users")
    .select("user_id")
    .eq("user_id", user.id)
    .maybeSingle();

  if (error) {
    console.error("Admin verification:", error);
    throw error;
  }

  return Boolean(data);
}

async function login(event) {
  event.preventDefault();

  const email = $("email").value.trim();
  const password = $("password").value;

  $("login-message").textContent = "Signing in...";

  const { data, error } = await supabase.auth.signInWithPassword({
    email,
    password
  });

  if (error) {
    $("login-message").textContent = error.message;
    return;
  }

  try {
    const allowed = await checkAdmin(data.user);

    if (!allowed) {
      await supabase.auth.signOut();
      $("login-message").textContent =
        "Access denied. This account is not an Astoria administrator.";
      return;
    }

    currentUser = data.user;
    showDashboard();
    await initialiseDashboard();

  } catch (error) {
    $("login-message").textContent =
      "Could not verify administrator access. Please try again.";
    console.error(error);
  }
}

async function logout() {
  await supabase.auth.signOut();
  currentUser = null;
  showLogin();
  $("login-form").reset();
  $("login-message").textContent = "You have signed out.";
}

async function restoreSession() {
  const { data, error } = await supabase.auth.getSession();

  if (error || !data.session) {
    showLogin();
    return;
  }

  try {
    const allowed = await checkAdmin(data.session.user);

    if (!allowed) {
      await supabase.auth.signOut();
      showLogin();
      $("login-message").textContent = "Administrator access required.";
      return;
    }

    currentUser = data.session.user;
    showDashboard();
    await initialiseDashboard();

  } catch (error) {
    console.error(error);
    showLogin();
    $("login-message").textContent = "Could not verify administrator access.";
  }
}

// ==========================================
// DASHBOARD
// ==========================================

async function initialiseDashboard() {
  $("connection-status").textContent = "Connected to Supabase.";
  $("admin-status").textContent =
    "Administrator verified: " + currentUser.email;

  await loadStatistics();
  openSection("overview");
}

async function loadStatistics() {
  const counts = [
    ["routes", "route-count"],
    ["aircraft", "aircraft-count"],
    ["flights", "flight-count"],
    ["bookings", "booking-count"]
  ];

  for (const [table, element] of counts) {
    const { count, error } = await supabase
      .from(table)
      .select("*", { count: "exact", head: true });

    $(element).textContent = error ? "!" : count;
  }
}

// ==========================================
// NAVIGATION
// ==========================================

function openSection(section) {
  currentSection = section;
  editingId = null;

  document.querySelectorAll(".nav-item").forEach(button => {
    button.classList.toggle(
      "active",
      button.dataset.section === section
    );
  });

  $("overview-section").classList.toggle(
    "hidden",
    section !== "overview"
  );

  $("management-section").classList.toggle(
    "hidden",
    section === "overview"
  );

  $("section-title").textContent =
    section === "overview" ? "Overview" : sections[section].title;

  if (section !== "overview") {
    renderForm();
    loadRecords();
  }
}

// ==========================================
// FORM BUILDER
// ==========================================

function createField(field, value = null) {
  const wrapper = document.createElement("div");
  wrapper.className = "field-wrap";

  const label = document.createElement("label");
  label.textContent = field.label;
  wrapper.appendChild(label);

  let input;

  if (field.type === "checkbox") {
    input = document.createElement("input");
    input.type = "checkbox";
    input.checked = value ?? false;

  } else if (field.type === "textarea" || field.type === "json") {
    input = document.createElement("textarea");

    if (field.type === "json") {
      input.value = JSON.stringify(value ?? {}, null, 2);
    } else {
      input.value = value ?? "";
    }

  } else if (field.type === "select") {
    input = document.createElement("select");

    const empty = document.createElement("option");
    empty.value = "";
    empty.textContent = "Choose an option";
    input.appendChild(empty);

    field.options.forEach(option => {
      const item = document.createElement("option");
      item.value = option;
      item.textContent = option;
      input.appendChild(item);
    });

    input.value = value ?? "";

  } else if (field.type === "route" || field.type === "aircraft") {
    input = document.createElement("select");

    const empty = document.createElement("option");
    empty.value = "";
    empty.textContent = "Choose " + field.label.toLowerCase();
    input.appendChild(empty);

    const source = field.type === "route" ? routeOptions : aircraftOptions;

    source.forEach(item => {
      const option = document.createElement("option");
      option.value = item.id;
      option.textContent = item.label;
      input.appendChild(option);
    });

    input.value = value ?? "";

  } else {
    input = document.createElement("input");
    input.type = field.type === "number" ? "number" : "text";
    input.value = value ?? "";
  }

  input.dataset.field = field.name;
  input.required = Boolean(field.required);

  if (field.type === "checkbox") {
    wrapper.classList.add("checkbox-field");
  }

  wrapper.appendChild(input);
  return wrapper;
}

let routeOptions = [];
let aircraftOptions = [];

async function loadReferenceOptions() {
  const [routes, aircraft] = await Promise.all([
    supabase.from("routes")
      .select("id,origin,destination")
      .eq("active", true),

    supabase.from("aircraft")
      .select("id,aircraft_name")
      .eq("active", true)
  ]);

  routeOptions = routes.data?.map(item => ({
    id: item.id,
    label: `${item.origin} → ${item.destination}`
  })) ?? [];

  aircraftOptions = aircraft.data?.map(item => ({
    id: item.id,
    label: item.aircraft_name
  })) ?? [];
}

function renderForm(record = null) {
  const config = sections[currentSection];

  $("management-title").textContent = config.title;
  $("management-description").textContent = config.description;

  const container = $("form-fields");
  container.replaceChildren();

  config.fields.forEach(field => {
    container.appendChild(
      createField(field, record ? record[field.name] : null)
    );
  });

  $("record-form").reset();
  // Re-apply values after reset.
  config.fields.forEach(field => {
    const input = container.querySelector(
      `[data-field="${field.name}"]`
    );

    if (!input) return;

    const value = record ? record[field.name] : null;

    if (field.type === "checkbox") {
      input.checked = value ?? false;
    } else if (field.type === "json") {
      input.value = JSON.stringify(value ?? {}, null, 2);
    } else {
      input.value = value ?? "";
    }
  });

  $("cancel-edit").classList.toggle("hidden", !record);

  const submit = $("record-form").querySelector(
    'button[type="submit"]'
  );

  submit.textContent = record ? "Update record" : "Save record";
}

// ==========================================
// SAVE RECORDS
// ==========================================

function collectFormData() {
  const config = sections[currentSection];
  const record = {};

  for (const field of config.fields) {
    const input = $("form-fields").querySelector(
      `[data-field="${field.name}"]`
    );

    let value;

    if (field.type === "checkbox") {
      value = input.checked;

    } else if (field.type === "json") {
      try {
        value = JSON.parse(input.value || "{}");
      } catch {
        throw new Error(
          `Invalid JSON in ${field.label}. Please check the formatting.`
        );
      }

    } else {
      value = input.value.trim();

      if (field.required && !value) {
        throw new Error(`${field.label} is required.`);
      }

      if (value === "") value = null;

      if (field.type === "number" && value !== null) {
        value = Number(value);
      }

      if (field.type === "datetime" && value !== null) {
        value = new Date(value).toISOString();
      }
    }

    record[field.name] = value;
  }

  return record;
}

async function saveRecord(event) {
  event.preventDefault();

  const button = $("record-form").querySelector(
    'button[type="submit"]'
  );

  button.disabled = true;

  try {
    const record = collectFormData();
    const table = sections[currentSection].table;

    let result;

    if (editingId) {
      result = await supabase
        .from(table)
        .update(record)
        .eq("id", editingId);
    } else {
      result = await supabase
        .from(table)
        .insert(record);
    }

    if (result.error) throw result.error;

    notify(editingId ? "Record updated successfully." : "Record created successfully.");

    editingId = null;
    renderForm();
    await loadRecords();
    await loadStatistics();

  } catch (error) {
    console.error(error);
    notify(error.message || "Could not save record.", true);

  } finally {
    button.disabled = false;
  }
}

// ==========================================
// LOAD RECORDS
// ==========================================

function formatValue(value) {
  if (value === null || value === undefined) return "—";
  if (typeof value === "boolean") return value ? "Yes" : "No";
  if (typeof value === "object") return JSON.stringify(value);
  return String(value);
}

async function loadRecords() {
  const config = sections[currentSection];

  await loadReferenceOptions();

  const { data, error } = await supabase
    .from(config.table)
    .select("*")
    .order("created_at", { ascending: false })
    .limit(100);

  if (error) {
    notify("Could not load records: " + error.message, true);
    return;
  }

  renderTable(data ?? []);
}

function renderTable(records) {
  const config = sections[currentSection];
  const head = $("records-head");
  const body = $("records-body");

  head.replaceChildren();
  body.replaceChildren();

  const headerRow = document.createElement("tr");

  config.columns.forEach(column => {
    const th = document.createElement("th");
    th.textContent = column.replaceAll("_", " ");
    headerRow.appendChild(th);
  });

  const actionsHeader = document.createElement("th");
  actionsHeader.textContent = "Actions";
  headerRow.appendChild(actionsHeader);

  head.appendChild(headerRow);

  if (!records.length) {
    const row = document.createElement("tr");
    const cell = document.createElement("td");
    cell.colSpan = config.columns.length + 1;
    cell.textContent = "No records found.";
    row.appendChild(cell);
    body.appendChild(row);
    return;
  }

  records.forEach(record => {
    const row = document.createElement("tr");

    config.columns.forEach(column => {
      const cell = document.createElement("td");

      let value = record[column];

      if (column === "route_id" && value) {
        value = routeOptions.find(item => item.id === value)?.label ?? value;
      }

      if (column === "aircraft_id" && value) {
        value = aircraftOptions.find(item => item.id === value)?.label ?? value;
      }

      cell.textContent = formatValue(value);
      row.appendChild(cell);
    });

    const actions = document.createElement("td");

    const edit = document.createElement("button");
    edit.className = "action-button";
    edit.textContent = "Edit";
    edit.addEventListener("click", () => editRecord(record));

    const remove = document.createElement("button");
    remove.className = "action-button delete-button";
    remove.textContent = "Delete";
    remove.addEventListener("click", () => deleteRecord(record.id));

    actions.append(edit, remove);
    row.appendChild(actions);
    body.appendChild(row);
  });
}

// ==========================================
// EDIT AND DELETE
// ==========================================

function editRecord(record) {
  editingId = record.id;
  renderForm(record);

  $("record-form").scrollIntoView({
    behavior: "smooth",
    block: "center"
  });
}

async function deleteRecord(id) {
  const config = sections[currentSection];

  if (!confirm("Are you sure you want to delete this record? This cannot be undone.")) {
    return;
  }

  const { error } = await supabase
    .from(config.table)
    .delete()
    .eq("id", id);

  if (error) {
    notify("Could not delete record: " + error.message, true);
    return;
  }

  notify("Record deleted.");
  await loadRecords();
  await loadStatistics();
}

// ==========================================
// EVENT LISTENERS
// ==========================================

$("login-form").addEventListener("submit", login);
$("logout-button").addEventListener("click", logout);
$("record-form").addEventListener("submit", saveRecord);

$("cancel-edit").addEventListener("click", () => {
  editingId = null;
  renderForm();
});

$("refresh-button").addEventListener("click", () => {
  loadRecords();
  loadStatistics();
});

document.querySelectorAll(".nav-item").forEach(button => {
  button.addEventListener("click", () => {
    openSection(button.dataset.section);
  });
});

// ==========================================
// START APPLICATION
// ==========================================

restoreSession();
