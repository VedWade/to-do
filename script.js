const STORAGE_KEY = "todo-tasks";

// Elements we will use again and again
const input = document.getElementById("task-input");
const addButton = document.getElementById("add-btn");
const message = document.getElementById("message");
const list = document.getElementById("task-list");
const filters = document.getElementById("filters");
const emptyState = document.getElementById("empty");

// The single source of truth
let tasks = [];
let currentFilter = "all";

// Read saved tasks, ignoring anything missing or broken
function loadTasks() {
  try {
    const data = JSON.parse(localStorage.getItem(STORAGE_KEY));
    if (!Array.isArray(data)) return [];
    return data.filter(function (task) {
      return task && typeof task.id === "string" &&
        typeof task.text === "string" && typeof task.completed === "boolean";
    });
  } catch (error) {
    return [];
  }
}

function saveTasks() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
  } catch (error) {
    message.textContent = "Couldn't save. Browser storage is blocked or full.";
  }
}

function addTask() {
  const text = input.value.trim();
  if (text === "") {
    message.textContent = "Type a task before adding it.";
    input.focus();
    return;
  }
  message.textContent = "";
  const id = Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
  tasks.push({ id: id, text: text, completed: false });
  input.value = "";
  input.focus();
  // Make sure the new task is visible
  if (currentFilter === "completed") setFilter("all");
  saveTasks();
  renderTasks();
}

function toggleTask(id) {
  const task = tasks.find(function (t) { return t.id === id; });
  if (!task) return;
  task.completed = !task.completed;
  saveTasks();
  renderTasks();
}

function deleteTask(id) {
  tasks = tasks.filter(function (t) { return t.id !== id; });
  saveTasks();
  renderTasks();
}

// Build one <li> safely: user text goes in through textContent only
function createTaskElement(task) {
  const item = document.createElement("li");
  item.className = task.completed ? "task done" : "task";
  item.dataset.id = task.id;

  const checkbox = document.createElement("input");
  checkbox.type = "checkbox";
  checkbox.checked = task.completed;
  checkbox.id = "task-" + task.id;

  const label = document.createElement("label");
  label.htmlFor = checkbox.id;
  label.textContent = task.text;

  const button = document.createElement("button");
  button.type = "button";
  button.className = "delete-btn";
  button.textContent = "Delete";
  button.setAttribute("aria-label", "Delete task: " + task.text);

  item.append(checkbox, label, button);
  return item;
}

function renderTasks() {
  const visible = tasks.filter(function (task) {
    if (currentFilter === "active") return !task.completed;
    if (currentFilter === "completed") return task.completed;
    return true;
  });

  list.replaceChildren(...visible.map(createTaskElement));

  const emptyMessages = {
    all: "No tasks yet. Add your first one above.",
    active: "No active tasks.",
    completed: "No completed tasks yet."
  };
  emptyState.textContent = visible.length === 0 ? emptyMessages[currentFilter] : "";
  updateStats();
}

function updateStats() {
  const done = tasks.filter(function (t) { return t.completed; }).length;
  document.getElementById("total").textContent = tasks.length;
  document.getElementById("completed").textContent = done;
  document.getElementById("pending").textContent = tasks.length - done;
  document.getElementById("progress").value = tasks.length ? done / tasks.length : 0;
}

function setFilter(filter) {
  currentFilter = filter;
  filters.querySelectorAll("button").forEach(function (button) {
    const selected = button.dataset.filter === filter;
    button.classList.toggle("active", selected);
    button.setAttribute("aria-pressed", selected);
  });
}

addButton.addEventListener("click", addTask);

input.addEventListener("keydown", function (event) {
  // isComposing: don't add while an IME is still typing a word
  if (event.key === "Enter" && !event.isComposing) addTask();
});

// Event delegation: one listener handles every checkbox
list.addEventListener("change", function (event) {
  if (event.target.type !== "checkbox") return;
  const id = event.target.closest(".task").dataset.id;
  toggleTask(id);
  // Keep keyboard users where they were after the re-render
  const again = document.getElementById("task-" + id);
  if (again) again.focus();
});

// One listener handles every delete button
list.addEventListener("click", function (event) {
  if (!event.target.matches(".delete-btn")) return;
  deleteTask(event.target.closest(".task").dataset.id);
  input.focus();
});

filters.addEventListener("click", function (event) {
  const button = event.target.closest("button");
  if (!button) return;
  setFilter(button.dataset.filter);
  renderTasks();
});

tasks = loadTasks();
renderTasks();
