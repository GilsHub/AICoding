// Global Variables
let taskInput = document.getElementById("task-input");
let addButton = document.getElementById("addthing");
let tabs = document.querySelectorAll(".tab");
let searchInput = document.getElementById("search-input");
let prioritySelect = document.getElementById("priority-select");
let dueDateInput = document.getElementById("due-date-input");
let themeToggle = document.getElementById("theme-toggle");

let taskList = [];
let mode = "all";
let filterList = [];
let searchQuery = "";
let editingTaskId = null;

// Initialize
loadFromLocalStorage();
loadTheme();
render();

// Event Listeners
addButton.addEventListener("click", addTask);
taskInput.addEventListener("keypress", function(event) {
    if (event.key === "Enter") {
        addTask();
    }
});

searchInput.addEventListener("input", function(event) {
    searchQuery = event.target.value.toLowerCase();
    render();
});

tabs.forEach(tab => {
    tab.addEventListener("click", function(event) {
        // Remove active class from all tabs
        tabs.forEach(t => t.classList.remove("active"));
        // Add active class to clicked tab
        event.currentTarget.classList.add("active");
        filter(event);
    });
});

themeToggle.addEventListener("click", toggleTheme);

// Theme Toggle Function
function toggleTheme() {
    document.body.classList.toggle("dark-mode");
    const icon = themeToggle.querySelector("i");

    if (document.body.classList.contains("dark-mode")) {
        icon.classList.remove("fa-moon");
        icon.classList.add("fa-sun");
        localStorage.setItem("theme", "dark");
    } else {
        icon.classList.remove("fa-sun");
        icon.classList.add("fa-moon");
        localStorage.setItem("theme", "light");
    }
}

// Load Theme from LocalStorage
function loadTheme() {
    const savedTheme = localStorage.getItem("theme");
    if (savedTheme === "dark") {
        document.body.classList.add("dark-mode");
        const icon = themeToggle.querySelector("i");
        icon.classList.remove("fa-moon");
        icon.classList.add("fa-sun");
    }
}

// Add Task Function
function addTask() {
    if (taskInput.value.trim() === "") {
        alert("Please enter a task!");
        return;
    }

    if (editingTaskId) {
        // Edit existing task
        const task = taskList.find(t => t.id === editingTaskId);
        task.taskContent = taskInput.value;
        task.priority = prioritySelect.value;
        task.dueDate = dueDateInput.value;

        addButton.innerHTML = '<i class="fas fa-plus"></i> Add';
        editingTaskId = null;
    } else {
        // Create new task
        let task = {
            id: randomIdGenerate(),
            taskContent: taskInput.value,
            isComplete: false,
            priority: prioritySelect.value,
            dueDate: dueDateInput.value,
            createdAt: new Date().toISOString()
        };
        taskList.push(task);
    }

    // Reset inputs
    taskInput.value = "";
    dueDateInput.value = "";
    prioritySelect.value = "low";

    saveToLocalStorage();
    render();
}

// Render Function
function render() {
    let list = getFilteredList();

    // Apply search filter
    if (searchQuery) {
        list = list.filter(task =>
            task.taskContent.toLowerCase().includes(searchQuery)
        );
    }

    updateProgressBar();

    let resultHTML = "";

    if (list.length === 0) {
        resultHTML = `
            <div class="empty-state">
                <i class="fas fa-clipboard-list"></i>
                <p>No tasks found</p>
            </div>
        `;
    } else {
        for (let i = 0; i < list.length; i++) {
            const task = list[i];
            const priorityClass = `priority-${task.priority}`;
            const dueDateInfo = getDueDateInfo(task.dueDate);

            resultHTML += `
                <div class="task ${priorityClass}">
                    <div class="task-left">
                        <div class="task-content-wrapper">
                            <div class="${task.isComplete ? 'task-done' : 'task-contents'}">
                                ${task.taskContent}
                            </div>
                        </div>
                        <div class="task-meta">
                            <span class="priority-badge ${task.priority}">
                                <i class="fas fa-flag"></i> ${task.priority}
                            </span>
                            ${dueDateInfo ? `<span class="due-date-text ${dueDateInfo.overdue ? 'overdue' : ''}">
                                <i class="fas fa-calendar"></i> ${dueDateInfo.text}
                            </span>` : ''}
                        </div>
                    </div>
                    <div class="task-buttons">
                        <button class="task-button check-button" onclick="toggleComplete('${task.id}')">
                            <i class="fas fa-${task.isComplete ? 'undo' : 'check'}"></i>
                            ${task.isComplete ? 'Undo' : 'Done'}
                        </button>
                        <button class="task-button edit-button" onclick="editTask('${task.id}')">
                            <i class="fas fa-edit"></i> Edit
                        </button>
                        <button class="task-button delete-button" onclick="deleteTask('${task.id}')">
                            <i class="fas fa-trash"></i> Delete
                        </button>
                    </div>
                </div>
            `;
        }
    }

    document.getElementById("task-board").innerHTML = resultHTML;
}

// Get Filtered List based on current mode
function getFilteredList() {
    if (mode === "all") {
        return taskList;
    } else if (mode === "ondoing") {
        return taskList.filter(task => !task.isComplete);
    } else if (mode === "done") {
        return taskList.filter(task => task.isComplete);
    }
    return taskList;
}

// Update Progress Bar
function updateProgressBar() {
    const totalTasks = taskList.length;
    const completedTasks = taskList.filter(task => task.isComplete).length;
    const percentage = totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0;

    document.getElementById("progress-bar").style.width = percentage + "%";
    document.getElementById("progress-text").textContent = percentage + "% Complete";
    document.getElementById("task-count").textContent = `${completedTasks}/${totalTasks} tasks`;
}

// Get Due Date Info
function getDueDateInfo(dueDate) {
    if (!dueDate) return null;

    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const due = new Date(dueDate);
    const diffTime = due - today;
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

    let text = "";
    let overdue = false;

    if (diffDays < 0) {
        text = `Overdue by ${Math.abs(diffDays)} day${Math.abs(diffDays) > 1 ? 's' : ''}`;
        overdue = true;
    } else if (diffDays === 0) {
        text = "Due today";
    } else if (diffDays === 1) {
        text = "Due tomorrow";
    } else {
        text = `Due in ${diffDays} days`;
    }

    return { text, overdue };
}

// Toggle Complete Status
function toggleComplete(id) {
    const task = taskList.find(t => t.id === id);
    if (task) {
        task.isComplete = !task.isComplete;
        saveToLocalStorage();
        render();
    }
}

// Edit Task
function editTask(id) {
    const task = taskList.find(t => t.id === id);
    if (task) {
        taskInput.value = task.taskContent;
        prioritySelect.value = task.priority;
        dueDateInput.value = task.dueDate;
        editingTaskId = id;

        addButton.innerHTML = '<i class="fas fa-save"></i> Update';
        taskInput.focus();
    }
}

// Delete Task
function deleteTask(id) {
    if (confirm("Are you sure you want to delete this task?")) {
        taskList = taskList.filter(task => task.id !== id);
        saveToLocalStorage();
        render();
    }
}

// Filter Tasks by Tab
function filter(event) {
    let target = event.target;

    // Handle click on icon inside tab
    if (target.tagName === "I") {
        target = target.parentElement;
    }

    mode = target.id;
    render();
}

// Random ID Generator
function randomIdGenerate() {
    return '_' + Math.random().toString(36).substring(2, 11);
}

// LocalStorage Functions
function saveToLocalStorage() {
    localStorage.setItem("taskList", JSON.stringify(taskList));
}

function loadFromLocalStorage() {
    const saved = localStorage.getItem("taskList");
    if (saved) {
        taskList = JSON.parse(saved);
    }
}