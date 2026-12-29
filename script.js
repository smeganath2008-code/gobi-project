```javascript
const STORAGE_KEY = "campusResolveComplaints";

function getComplaints() {
    try {
        return JSON.parse(localStorage.getItem(STORAGE_KEY)) || [];
    } catch {
        return [];
    }
}

function saveComplaints(data) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
}

function createTicketId() {
    const complaints = getComplaints();
    let maxNumber = 1000;

    complaints.forEach(item => {
        const number = Number(item.id.replace("CR-", ""));
        if (number > maxNumber) maxNumber = number;
    });

    return "CR-" + (maxNumber + 1);
}

function showTab(tab) {
    ["raise", "track", "dashboard"].forEach(name => {
        document.getElementById(name).classList.toggle("hidden", name !== tab);
    });

    document.querySelectorAll(".tab").forEach(button => {
        button.classList.toggle("active", button.dataset.tab === tab);
    });

    document.querySelectorAll(".nav-btn").forEach(button => {
        button.classList.toggle("active",
            button.getAttribute("onclick") === `showTab('${tab}')`
        );
    });

    if (tab === "dashboard") renderDashboard();

    document.getElementById("workspace").scrollIntoView({
        behavior: "smooth",
        block: "start"
    });
}

function goHome() {
    document.querySelectorAll(".nav-btn").forEach(button => {
        button.classList.remove("active");
    });
    document.querySelector(".nav-btn").classList.add("active");

    document.getElementById("home").scrollIntoView({
        behavior: "smooth"
    });
}

document.getElementById("complaintForm").addEventListener("submit", function(e) {
    e.preventDefault();

    const complaint = {
        id: createTicketId(),
        name: document.getElementById("studentName").value.trim(),
        email: document.getElementById("studentEmail").value.trim().toLowerCase(),
        title: document.getElementById("complaintTitle").value.trim(),
        category: document.getElementById("category").value,
        priority: document.getElementById("priority").value,
        department: document.getElementById("department").value,
        description: document.getElementById("description").value.trim(),
        status: "Pending",
        date: new Date().toLocaleDateString()
    };

    if (!complaint.name || !complaint.email ||
        !complaint.title || !complaint.category ||
        !complaint.description) {
        showMessage("submitMessage", "Please fill in all required fields.", false);
        return;
    }

    const complaints = getComplaints();
    complaints.push(complaint);
    saveComplaints(complaints);

    showMessage(
        "submitMessage",
        "Complaint submitted successfully! Your ticket ID is " +
        complaint.id + ". Please save this ID to track your complaint.",
        true
    );

    this.reset();
    updateStats();
});

document.getElementById("trackForm").addEventListener("submit", function(e) {
    e.preventDefault();

    const id = document.getElementById("ticketId").value.trim().toUpperCase();
    const email = document.getElementById("trackEmail").value.trim().toLowerCase();

    const complaint = getComplaints().find(item =>
        item.id.toUpperCase() === id && item.email.toLowerCase() === email
    );

    const result = document.getElementById("trackResult");

    if (!complaint) {
        result.innerHTML = '<div class="message error">No matching complaint found. Please check your ticket ID and email.</div>';
        return;
    }

    result.innerHTML = `
        <div class="card">
            <span class="tag">${escapeHTML(complaint.id)}</span>
            <h3>${escapeHTML(complaint.title)}</h3>
            <p>Category: ${escapeHTML(complaint.category)}</p>
            <p>Department: ${escapeHTML(complaint.department)}</p>
            <p>Submitted: ${escapeHTML(complaint.date)}</p>
            <p>Priority: ${escapeHTML(complaint.priority)}</p>
            <p>Status:
                <span class="status ${complaint.status.replace(" ","-")}">
                    ${escapeHTML(complaint.status)}
                </span>
            </p>
            <p>${escapeHTML(complaint.description)}</p>
        </div>
    `;
});

function renderDashboard() {
    const complaints = getComplaints();
    const search = document.getElementById("searchInput").value.toLowerCase();

    const filtered = complaints.filter(item =>
        item.id.toLowerCase().includes(search) ||
        item.name.toLowerCase().includes(search) ||
        item.title.toLowerCase().includes(search)
    );

    const tbody = document.getElementById("complaintTable");
    tbody.innerHTML = "";

    filtered.forEach(item => {
        const row = document.createElement("tr");

        [item.id, item.name, item.title, item.priority].forEach(value => {
            const td = document.createElement("td");
            td.textContent = value;
            row.appendChild(td);
        });

        const statusCell = document.createElement("td");
        const badge = document.createElement("span");

        badge.className = "status " + item.status.replace(" ","-");
        badge.textContent = item.status;

        statusCell.appendChild(badge);
        row.appendChild(statusCell);

        const actionCell = document.createElement("td");
        const select = document.createElement("select");
        select.className = "small-select";

        ["Pending", "In Progress", "Resolved", "Rejected"].forEach(status => {
            const option = document.createElement("option");
            option.value = status;
            option.textContent = status;
            option.selected = status === item.status;
            select.appendChild(option);
        });

        select.addEventListener("change", function() {
            updateStatus(item.id, this.value);
        });

        actionCell.appendChild(select);
        row.appendChild(actionCell);
        tbody.appendChild(row);
    });

    document.getElementById("emptyMessage").classList.toggle(
        "hidden", filtered.length > 0
    );

    updateStats();
}

function updateStatus(id, status) {
    const complaints = getComplaints();
    const item = complaints.find(c => c.id === id);

    if (!item) return;

    item.status = status;
    saveComplaints(complaints);
    renderDashboard();
}

function updateStats() {
    const complaints = getComplaints();

    const total = complaints.length;
    const pending = complaints.filter(c => c.status === "Pending").length;
    const progress = complaints.filter(c => c.status === "In Progress").length;
    const resolved = complaints.filter(c => c.status === "Resolved").length;

    document.getElementById("totalCount").textContent = total;
    document.getElementById("pendingCount").textContent = pending;
    document.getElementById("progressCount").textContent = progress;
    document.getElementById("resolvedCount").textContent = resolved;

    document.getElementById("heroTotal").textContent = total;
    document.getElementById("heroPending").textContent = pending;
    document.getElementById("heroProgress").textContent = progress;
    document.getElementById("heroResolved").textContent = resolved;
}

function showMessage(id, message, success) {
    const box = document.getElementById(id);
    box.textContent = message;
    box.className = "message " + (success ? "success" : "error");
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

function exportCSV() {
    const complaints = getComplaints();

    if (!complaints.length) {
        alert("No complaints available to export.");
        return;
    }

    const columns = [
        "Ticket ID", "Student", "Email", "Title",
        "Category", "Priority", "Department",
        "Status", "Date", "Description"
    ];

    const rows = complaints.map(c => [
        c.id, c.name, c.email, c.title,
        c.category, c.priority, c.department,
        c.status, c.date, c.description
    ]);

    function csvCell(value) {
        let text = String(value ?? "");
        if (/^[=+\-@\t\r]/.test(text)) text = "'" + text;
        return '"' + text.replace(/"/g, '""') + '"';
    }

    const csv = [columns, ...rows]
        .map(row => row.map(csvCell).join(","))
        .join("\r\n");

    const blob = new Blob(["\uFEFF" + csv], {
        type: "text/csv;charset=utf-8;"
    });

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = url;
    link.download = "CampusResolve_Complaints.csv";
    link.click();

    URL.revokeObjectURL(url);
}

updateStats();
```
