
const modules = {
  student: [
    ["homework", "📝", "Homework"],
    ["notes", "📚", "Notes"],
    ["timetable", "🗓️", "Timetable"],
    ["exams", "📖", "Exams"],
    ["attendance", "✅", "Attendance"]
  ],
  home: [
    ["groceries", "🛒", "Groceries"],
    ["expenses", "💳", "Expenses"],
    ["household", "🧹", "Household Tasks"]
  ],
  personal: [
    ["goals", "🎯", "Daily Goals"],
    ["habits", "🔁", "Habit Tracker"]
  ]
};

const toolInfo = {
  homework: ["Homework", "Add and track your school assignments.", "Homework title", "Subject or details"],
  notes: ["Notes", "Save your important notes and ideas.", "Note title", "Write your note here..."],
  timetable: ["Timetable", "Keep your daily class schedule organised.", "Subject / Activity", "Time or details"],
  exams: ["Exams", "Keep track of your upcoming exams.", "Exam name", "Subject or details"],
  attendance: ["Attendance", "Record your attendance.", "School day / Subject", "Present or absent"],
  groceries: ["Groceries", "Manage your shopping list.", "Grocery item", "Quantity or details"],
  expenses: ["Expenses", "Keep a simple record of expenses.", "Expense name", "Amount or details"],
  household: ["Household Tasks", "Organise everyday home responsibilities.", "Task name", "Details"],
  goals: ["Daily Goals", "Add small goals and complete them.", "Goal title", "Details"],
  habits: ["Habit Tracker", "Build habits by tracking your progress.", "Habit name", "Details"]
};

let currentTool = "homework";
let selectedCalendarDate = getToday();
let calendarMonth = new Date().getMonth();
let calendarYear = new Date().getFullYear();

function getToday() {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
}

function getStorageKey(key) {
  return activeUser ? `yumatrix_user_${activeUser.id}_${key}` : null;
}

function getData(key) {
  if (!activeUser) return [];
  try {
    const data = JSON.parse(localStorage.getItem(getStorageKey(key)));
    return Array.isArray(data) ? data : [];
  } catch {
    return [];
  }
}

function saveData(key, data) {
  if (!activeUser) return;
  localStorage.setItem(getStorageKey(key), JSON.stringify(data));
}

function escapeHTML(value) {
  return String(value).replace(/[&<>"']/g, char => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#039;"
  })[char]);
}

function getTaskDate(task) {
  if (task.date) return task.date;
  return task.created ? task.created.slice(0, 10) : getToday();
}

/* PAGE NAVIGATION */

function showPage(page) {
  document.querySelectorAll(".page").forEach(item => item.classList.remove("active"));
  document.querySelectorAll(".nav-link").forEach(item => item.classList.remove("active"));

  const pageElement = document.getElementById(page + "Page");
  if (!pageElement) return;

  pageElement.classList.add("active");

  const nav = document.querySelector(`.nav-link[data-page="${page}"]`);
  if (nav) nav.classList.add("active");

  const titles = {
    dashboard: "Dashboard",
    student: "Student Life",
    home: "Home Manager",
    personal: "Personal Dashboard",
    planner: "Daily Planner",
    productivity: "Productivity"
  };

  document.getElementById("topbarTitle").textContent = titles[page] || "YUMATRIX";

  if (page === "student") renderTools("student");
  if (page === "home") renderTools("home");
  if (page === "personal") renderTools("personal");
  if (page === "planner") renderPlanner();
  if (page === "dashboard") renderDashboard();
  if (page === "productivity") renderProductivity();

  closeSidebar();
}

/* MODULE TOOLS */

function renderTools(group) {
  const tools = modules[group];
  const grid = document.getElementById(group + "Tools");

  grid.innerHTML = tools.map(([id, icon, name]) => `
    <button class="tool-card" data-tool="${id}">
      <div class="tool-icon">${icon}</div>
      <strong>${name}</strong>
    </button>
  `).join("");

  grid.querySelectorAll("[data-tool]").forEach(button => {
    button.addEventListener("click", () => openTool(button.dataset.tool));
  });

  const workspace = document.getElementById(group + "Workspace");

  if (!workspace.innerHTML.trim()) {
    workspace.innerHTML = `
      <div class="panel">
        <h3>Choose a tool</h3>
        <p>Select any card above to open that feature.</p>
      </div>
    `;
  }
}

/* OPEN A TOOL */

function openTool(tool) {
  currentTool = tool;

  const info = toolInfo[tool];
  if (!info) return;

  let workspaceId = "plannerWorkspace";

  if (modules.student.some(item => item[0] === tool)) workspaceId = "studentWorkspace";
  if (modules.home.some(item => item[0] === tool)) workspaceId = "homeWorkspace";
  if (modules.personal.some(item => item[0] === tool)) workspaceId = "personalWorkspace";

  const workspace = document.getElementById(workspaceId);
  const isNote = tool === "notes";
  const isExpense = tool === "expenses";

  workspace.innerHTML = `
    <div class="panel">
      <div class="eyebrow">YUMATRIX TOOL</div>
      <h3>${info[0]}</h3>
      <p>${info[1]}</p>
      <form id="toolForm">
        <div class="form-grid">
          <input id="itemTitle" type="text" placeholder="${info[2]}" required>
          ${isNote
            ? `<textarea id="itemDetails" placeholder="${info[3]}"></textarea>`
            : `<input id="itemDetails" type="${isExpense ? "number" : "text"}" placeholder="${info[3]}">`
          }
          <input id="itemDate" type="date" aria-label="Date">
        </div>
        <button class="primary-btn" type="submit">＋ Add ${info[0]}</button>
      </form>
    </div>
    <div class="panel">
      <h3>Your ${info[0]}</h3>
      <div class="task-list" id="currentTaskList"></div>
    </div>
  `;

  document.getElementById("toolForm").addEventListener("submit", event => {
    event.preventDefault();
    addItem(tool);
  });

  renderItems(tool);
}

function addItem(tool) {
  const title = document.getElementById("itemTitle").value.trim();
  const details = document.getElementById("itemDetails").value.trim();
  const date = document.getElementById("itemDate").value;

  if (!title) return;

  const items = getData(tool);
  items.unshift({
    id: Date.now().toString(),
    title,
    details,
    date,
    done: false,
    created: new Date().toISOString()
  });

  saveData(tool, items);
  openTool(tool);
  refreshDashboardData();
}

/* QUICK ADD */

function setupQuickAdd() {
  const form = document.getElementById("quickAddForm");
  const dateInput = document.getElementById("quickTaskDate");

  dateInput.value = getToday();

  form.addEventListener("submit", event => {
    event.preventDefault();

    const title = document.getElementById("quickTaskTitle").value.trim();
    const details = document.getElementById("quickTaskTime").value.trim();
    const date = dateInput.value;

    if (!title) return;

    const tasks = getData("planner");
    tasks.unshift({
      id: Date.now().toString(),
      title,
      details,
      date,
      done: false,
      created: new Date().toISOString()
    });

    saveData("planner", tasks);
    form.reset();
    dateInput.value = getToday();

    document.getElementById("quickAddMessage").textContent =
      "✓ Task successfully added to your Daily Planner!";

    refreshDashboardData();
  });
}

/* GENERIC ITEM LIST */

function renderItems(tool) {
  const list = document.getElementById("currentTaskList");
  if (!list) return;

  const items = getData(tool);

  if (!items.length) {
    list.innerHTML = `<div class="empty-state">Nothing here yet. Add your first item above.</div>`;
    return;
  }

  list.innerHTML = items.map(item => `
    <div class="task-item ${item.done ? "done" : ""}">
      <div>
        <strong>${escapeHTML(item.title)}</strong>
        ${item.details ? `<small>${escapeHTML(item.details)}</small>` : ""}
        ${item.date ? `<small>📅 ${escapeHTML(item.date)}</small>` : ""}
      </div>
      <div class="task-actions">
        <button data-toggle="${escapeHTML(item.id)}">${item.done ? "Undo" : "Done"}</button>
        <button data-delete="${escapeHTML(item.id)}">Delete</button>
      </div>
    </div>
  `).join("");

  list.querySelectorAll("[data-toggle]").forEach(button => {
    button.addEventListener("click", () => toggleItem(tool, button.dataset.toggle));
  });

  list.querySelectorAll("[data-delete]").forEach(button => {
    button.addEventListener("click", () => deleteItem(tool, button.dataset.delete));
  });
}

function toggleItem(tool, id) {
  const items = getData(tool).map(item =>
    item.id === id ? { ...item, done: !item.done } : item
  );

  saveData(tool, items);

  if (tool === "planner") renderPlanner();
  else openTool(tool);

  refreshDashboardData();
}

function deleteItem(tool, id) {
  const items = getData(tool).filter(item => item.id !== id);
  saveData(tool, items);

  if (tool === "planner") renderPlanner();
  else openTool(tool);

  refreshDashboardData();
}

/* DAILY PLANNER CALENDAR */

function renderPlanner() {
  const workspace = document.getElementById("plannerWorkspace");
  if (!workspace) return;

  workspace.innerHTML = `
    <div class="calendar-layout">
      <div class="panel calendar-panel">
        <div class="calendar-top">
          <div>
            <div class="eyebrow">YOUR SCHEDULE</div>
            <h3>Monthly Calendar</h3>
          </div>
          <div class="calendar-controls">
            <button id="previousMonth" aria-label="Previous month">‹</button>
            <button id="nextMonth" aria-label="Next month">›</button>
          </div>
        </div>

        <div class="calendar-month-title" id="calendarMonthTitle"></div>
        <div class="calendar-grid calendar-weekdays">
          <span>Sun</span><span>Mon</span><span>Tue</span>
          <span>Wed</span><span>Thu</span><span>Fri</span><span>Sat</span>
        </div>
        <div class="calendar-grid" id="calendarDays"></div>
        <div class="calendar-legend">
          <span><i class="legend-today"></i> Today</span>
          <span><i class="legend-task"></i> Has tasks</span>
          <span><i class="legend-selected"></i> Selected</span>
        </div>
      </div>

      <div class="panel selected-day-panel">
        <div class="eyebrow">YOUR SELECTED DATE</div>
        <h3 id="selectedDateTitle"></h3>
        <div class="day-summary" id="selectedDaySummary"></div>

        <form id="calendarTaskForm">
          <input id="calendarTaskTitle" type="text" placeholder="Add a task for this date..." required>
          <input id="calendarTaskDetails" type="text" placeholder="Time or details (optional)">
          <button class="primary-btn" type="submit">＋ Add Task</button>
        </form>

        <div class="task-section-title">⏳ Pending Tasks</div>
        <div class="task-list" id="calendarPendingTasks"></div>

        <div class="task-section-title completed-heading">✓ Completed Tasks</div>
        <div class="task-list" id="calendarCompletedTasks"></div>
      </div>
    </div>
  `;

  document.getElementById("previousMonth").addEventListener("click", () => {
    calendarMonth--;
    if (calendarMonth < 0) {
      calendarMonth = 11;
      calendarYear--;
    }
    renderCalendarGrid();
  });

  document.getElementById("nextMonth").addEventListener("click", () => {
    calendarMonth++;
    if (calendarMonth > 11) {
      calendarMonth = 0;
      calendarYear++;
    }
    renderCalendarGrid();
  });

  document.getElementById("calendarTaskForm").addEventListener("submit", event => {
    event.preventDefault();

    const title = document.getElementById("calendarTaskTitle").value.trim();
    const details = document.getElementById("calendarTaskDetails").value.trim();

    if (!title) return;

    const tasks = getData("planner");
    tasks.unshift({
      id: Date.now().toString(),
      title,
      details,
      date: selectedCalendarDate,
      done: false,
      created: new Date().toISOString()
    });

    saveData("planner", tasks);
    renderPlanner();
    refreshDashboardData();
  });

  renderCalendarGrid();
}

function renderCalendarGrid() {
  const monthTitle = document.getElementById("calendarMonthTitle");
  const daysContainer = document.getElementById("calendarDays");

  if (!monthTitle || !daysContainer) return;

  const monthName = new Date(calendarYear, calendarMonth, 1)
    .toLocaleDateString("en-IN", { month: "long", year: "numeric" });

  monthTitle.textContent = monthName;

  const firstDay = new Date(calendarYear, calendarMonth, 1).getDay();
  const daysInMonth = new Date(calendarYear, calendarMonth + 1, 0).getDate();
  const tasks = getData("planner");

  let html = "";

  for (let i = 0; i < firstDay; i++) {
    html += `<div class="calendar-empty"></div>`;
  }

  for (let day = 1; day <= daysInMonth; day++) {
    const date = `${calendarYear}-${String(calendarMonth + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
    const isToday = date === getToday();
    const isSelected = date === selectedCalendarDate;
    const hasTasks = tasks.some(task => getTaskDate(task) === date);

    html += `
      <button class="calendar-day ${isToday ? "is-today" : ""} ${isSelected ? "is-selected" : ""} ${hasTasks ? "has-tasks" : ""}"
        data-calendar-date="${date}">
        <span>${day}</span>
        ${hasTasks ? `<i></i>` : ""}
      </button>
    `;
  }

  daysContainer.innerHTML = html;

  daysContainer.querySelectorAll("[data-calendar-date]").forEach(button => {
    button.addEventListener("click", () => {
      selectedCalendarDate = button.dataset.calendarDate;
      renderCalendarGrid();
    });
  });

  renderSelectedDay();
}

function renderSelectedDay() {
  const tasks = getData("planner").filter(task =>
    getTaskDate(task) === selectedCalendarDate
  );

  const dateTitle = new Date(selectedCalendarDate + "T12:00:00")
    .toLocaleDateString("en-IN", {
      weekday: "long",
      day: "numeric",
      month: "long",
      year: "numeric"
    });

  document.getElementById("selectedDateTitle").textContent = dateTitle;

  const completed = tasks.filter(task => task.done).length;
  const pending = tasks.length - completed;

  document.getElementById("selectedDaySummary").innerHTML = `
    <span>${tasks.length} Total</span>
    <span>${pending} Pending</span>
    <span>${completed} Completed</span>
  `;

  const pendingContainer = document.getElementById("calendarPendingTasks");
  const completedContainer = document.getElementById("calendarCompletedTasks");

  pendingContainer.innerHTML = tasks.filter(task => !task.done).length
    ? tasks.filter(task => !task.done).map(task => calendarTaskHTML(task)).join("")
    : `<div class="empty-state">No pending tasks for this date.</div>`;

  completedContainer.innerHTML = tasks.filter(task => task.done).length
    ? tasks.filter(task => task.done).map(task => calendarTaskHTML(task)).join("")
    : `<div class="empty-state">Completed tasks will appear here.</div>`;

  [pendingContainer, completedContainer].forEach(container => {
    container.querySelectorAll("[data-calendar-toggle]").forEach(button => {
      button.addEventListener("click", () => toggleItem("planner", button.dataset.calendarToggle));
    });

    container.querySelectorAll("[data-calendar-delete]").forEach(button => {
      button.addEventListener("click", () => deleteItem("planner", button.dataset.calendarDelete));
    });
  });
}

function calendarTaskHTML(task) {
  return `
    <div class="task-item ${task.done ? "done" : ""}">
      <div class="calendar-task-info">
        <strong>${escapeHTML(task.title)}</strong>
        ${task.details ? `<small>${escapeHTML(task.details)}</small>` : ""}
      </div>
      <div class="task-actions">
        <button data-calendar-toggle="${escapeHTML(task.id)}">${task.done ? "Undo" : "Done"}</button>
        <button data-calendar-delete="${escapeHTML(task.id)}">Delete</button>
      </div>
    </div>
  `;
}

/* STATISTICS */

function allKeys() {
  return [
    "homework", "notes", "timetable", "exams", "attendance",
    "groceries", "expenses", "household", "goals", "habits", "planner"
  ];
}

function totalItems() {
  return allKeys().reduce((sum, key) => sum + getData(key).length, 0);
}

function completedItems() {
  return allKeys().reduce((sum, key) =>
    sum + getData(key).filter(item => item.done).length, 0);
}

function renderStats(elementId) {
  const element = document.getElementById(elementId);
  if (!element) return;

  const total = totalItems();
  const completed = completedItems();

  element.innerHTML = `
    <div class="stat-card"><strong>${total}</strong><span>Total Items</span></div>
    <div class="stat-card"><strong>${completed}</strong><span>Completed</span></div>
    <div class="stat-card"><strong>${total - completed}</strong><span>Pending</span></div>
  `;
}

/* LIVE DASHBOARD */

function updateLiveOverview() {
  const now = new Date();

  const dateElement = document.getElementById("liveDate");
  const timeElement = document.getElementById("liveTime");

  if (dateElement) {
    dateElement.textContent = now.toLocaleDateString("en-IN", {
      weekday: "short", day: "numeric", month: "short", year: "numeric"
    });
  }

  if (timeElement) {
    timeElement.textContent = now.toLocaleTimeString("en-IN", {
      hour: "2-digit", minute: "2-digit", second: "2-digit"
    });
  }

  const todaysTasks = getData("planner").filter(task => getTaskDate(task) === getToday());
  const completed = todaysTasks.filter(task => task.done).length;
  const total = todaysTasks.length;
  const progress = total ? Math.round(completed / total * 100) : 0;

  const progressElement = document.getElementById("dailyProgress");
  const progressBar = document.getElementById("progressBar");
  const progressDetail = document.getElementById("progressDetail");

  if (progressElement) progressElement.textContent = progress + "%";
  if (progressBar) progressBar.style.width = progress + "%";

  if (progressDetail) {
    progressDetail.textContent = total
      ? `${completed} of ${total} tasks completed today`
      : "No tasks added for today";
  }
}

function renderDashboard() {
  renderStats("dashboardStats");
  updateLiveOverview();
}

function renderProductivity() {
  renderStats("productivityStats");

  const message = document.getElementById("progressMessage");
  if (!message) return;

  const total = totalItems();
  const completed = completedItems();

  message.textContent = total === 0
    ? "Start adding tasks and goals to see your activity here."
    : `You have added ${total} items and completed ${completed}. Keep going!`;
}

function refreshDashboardData() {
  renderDashboard();
  renderProductivity();
}

/* MOBILE SIDEBAR */

function closeSidebar() {
  document.getElementById("sidebar").classList.remove("open");
  document.getElementById("mobileOverlay").classList.remove("show");
}

/* OFFLINE FAMILY ACCOUNTS */

let activeUser = null;
let quickAddInitialized = false;

function getAccounts() {
  try {
    const accounts = JSON.parse(localStorage.getItem("yumatrix_accounts") || "[]");
    return Array.isArray(accounts) ? accounts : [];
  } catch {
    return [];
  }
}

function saveAccounts(accounts) {
  localStorage.setItem("yumatrix_accounts", JSON.stringify(accounts));
}

function makeSalt() {
  const bytes = new Uint8Array(16);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, value => value.toString(16).padStart(2, "0")).join("");
}

async function hashPin(pin, salt) {
  if (!window.crypto || !crypto.subtle) {
    throw new Error("Please open YUMATRIX using Live Preview or localhost so PIN protection can work.");
  }
  const data = new TextEncoder().encode(salt + ":" + pin);
  const digest = await crypto.subtle.digest("SHA-256", data);
  return Array.from(new Uint8Array(digest), value => value.toString(16).padStart(2, "0")).join("");
}

function migrateOldDataToFirstAccount(userId) {
  const keys = [
    "homework", "notes", "timetable", "exams", "attendance",
    "groceries", "expenses", "household", "goals", "habits", "planner"
  ];
  keys.forEach(key => {
    const oldKey = "yumatrix_" + key;
    const newKey = `yumatrix_user_${userId}_${key}`;
    const oldData = localStorage.getItem(oldKey);
    if (oldData !== null && localStorage.getItem(newKey) === null) {
      localStorage.setItem(newKey, oldData);
    }
  });
}

function showAuth(mode = "login") {
  document.getElementById("authScreen").style.display = "flex";
  document.querySelector(".app-shell").style.display = "none";
  document.getElementById("loginForm").hidden = mode !== "login";
  document.getElementById("registerForm").hidden = mode !== "register";
  document.getElementById("authHeading").textContent =
    mode === "login" ? "Welcome back" : "Create your account";
  document.getElementById("authDescription").textContent =
    mode === "login"
      ? "Login with your username and 4-digit PIN."
      : "Create your own private YUMATRIX family profile.";
  document.getElementById("loginMessage").textContent = "";
  document.getElementById("registerMessage").textContent = "";
}

function startApp(user) {
  activeUser = user;
  localStorage.setItem("yumatrix_active_user", user.id);
  document.getElementById("authScreen").style.display = "none";
  document.querySelector(".app-shell").style.display = "flex";
  document.getElementById("currentUserLabel").textContent = user.username;
  if (!quickAddInitialized) {
    setupQuickAdd();
    quickAddInitialized = true;
  }
  showPage("dashboard");
  updateLiveOverview();
}

function logout() {
  localStorage.removeItem("yumatrix_active_user");
  activeUser = null;
  document.getElementById("loginForm").reset();
  document.getElementById("registerForm").reset();
  showAuth("login");
}

document.getElementById("showRegister").addEventListener("click", () => showAuth("register"));
document.getElementById("showLogin").addEventListener("click", () => showAuth("login"));

document.getElementById("registerPin").addEventListener("input", event => {
  event.target.value = event.target.value.replace(/\D/g, "").slice(0, 4);
});
document.getElementById("confirmPin").addEventListener("input", event => {
  event.target.value = event.target.value.replace(/\D/g, "").slice(0, 4);
});
document.getElementById("loginPin").addEventListener("input", event => {
  event.target.value = event.target.value.replace(/\D/g, "").slice(0, 4);
});

document.getElementById("registerForm").addEventListener("submit", async event => {
  event.preventDefault();
  const message = document.getElementById("registerMessage");
  const username = document.getElementById("registerUsername").value.trim();
  const pin = document.getElementById("registerPin").value;
  const confirmPin = document.getElementById("confirmPin").value;

  if (username.length < 3) {
    message.textContent = "Username must have at least 3 characters.";
    return;
  }
  if (!/^\d{4}$/.test(pin)) {
    message.textContent = "PIN must contain exactly 4 digits.";
    return;
  }
  if (pin !== confirmPin) {
    message.textContent = "The PINs do not match. Please try again.";
    return;
  }

  const accounts = getAccounts();
  if (accounts.some(account => account.username.toLowerCase() === username.toLowerCase())) {
    message.textContent = "This username is already taken. Choose another one.";
    return;
  }

  try {
    message.textContent = "Creating your account...";
    const salt = makeSalt();
    const pinHash = await hashPin(pin, salt);
    const user = {
      id: "user_" + Date.now().toString(36) + "_" + Math.random().toString(36).slice(2, 8),
      username,
      salt,
      pinHash
    };

    if (accounts.length === 0) migrateOldDataToFirstAccount(user.id);
    accounts.push(user);
    saveAccounts(accounts);
    document.getElementById("registerForm").reset();
    startApp(user);
  } catch (error) {
    message.textContent = error.message || "Could not create account. Please try again.";
  }
});

document.getElementById("loginForm").addEventListener("submit", async event => {
  event.preventDefault();
  const message = document.getElementById("loginMessage");
  const username = document.getElementById("loginUsername").value.trim();
  const pin = document.getElementById("loginPin").value;

  if (!/^\d{4}$/.test(pin)) {
    message.textContent = "Enter your complete 4-digit PIN.";
    return;
  }

  try {
    const account = getAccounts().find(item =>
      item.username.toLowerCase() === username.toLowerCase()
    );
    if (!account) {
      message.textContent = "Incorrect username or PIN.";
      return;
    }

    const enteredHash = await hashPin(pin, account.salt);
    if (enteredHash !== account.pinHash) {
      message.textContent = "Incorrect username or PIN.";
      document.getElementById("loginPin").value = "";
      return;
    }

    document.getElementById("loginForm").reset();
    startApp(account);
  } catch (error) {
    message.textContent = error.message || "Login could not be completed.";
  }
});

document.getElementById("logoutButton").addEventListener("click", logout);

/* APP NAVIGATION EVENTS */

document.querySelectorAll("[data-page]").forEach(button => {
  button.addEventListener("click", () => showPage(button.dataset.page));
});

document.getElementById("menuButton").addEventListener("click", () => {
  document.getElementById("sidebar").classList.toggle("open");
  document.getElementById("mobileOverlay").classList.toggle("show");
});

document.getElementById("mobileOverlay").addEventListener("click", closeSidebar);

/* START YUMATRIX */

const savedUserId = localStorage.getItem("yumatrix_active_user");
const savedUser = getAccounts().find(user => user.id === savedUserId);

if (savedUser) {
  startApp(savedUser);
} else {
  localStorage.removeItem("yumatrix_active_user");
  showAuth("login");
}

setInterval(() => {
  if (activeUser) updateLiveOverview();
}, 1000);

console.log("YUMATRIX loaded successfully.");
