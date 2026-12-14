
const API_URL = "http://localhost:5000/api/ipos";

const session = JSON.parse(localStorage.getItem("bs_ses") || "null");
const token =
    localStorage.getItem("bs_token") ||
    localStorage.getItem("token");

if (!session || !token) {
    window.location.replace("index.html");
} else {
    const tableBody = document.getElementById("ipoTableBody");
    const modal = document.getElementById("ipoModal");
    const form = document.getElementById("ipoForm");
    const searchInput = document.getElementById("searchInput");
    const statusFilter = document.getElementById("statusFilter");
    const emptyMessage = document.getElementById("emptyMessage");

    let ipos = [];
    let editingId = null;

    // Common API request function
    async function apiRequest(url, options = {}) {
        const response = await fetch(url, {
            ...options,
            headers: {
                "Content-Type": "application/json",
                Authorization: `Bearer ${token}`,
                ...(options.headers || {})
            }
        });

        const result = await response.json();

        if (response.status === 401 || response.status === 403) {
            localStorage.removeItem("bs_ses");
            localStorage.removeItem("bs_token");
            localStorage.removeItem("token");
            window.location.replace("index.html");
            throw new Error("Session expired. Please log in again.");
        }

        if (!response.ok) {
            throw new Error(result.message || "Something went wrong");
        }

        return result;
    }

    // Load IPO records from MongoDB
    async function loadIPOs() {
        try {
            tableBody.innerHTML =
                '<tr><td colspan="8">Loading IPO records...</td></tr>';

            ipos = await apiRequest(API_URL);

            renderIPOs();

        } catch (error) {
            console.error(error);
            tableBody.innerHTML = "";
            emptyMessage.textContent = error.message;
            emptyMessage.style.display = "block";
        }
    }

    // Display IPO records
    function renderIPOs() {
        const search = searchInput.value.trim().toLowerCase();
        const status = statusFilter.value;

        const filtered = ipos.filter(ipo => {
            const matchesSearch =
                String(ipo.co || "").toLowerCase().includes(search) ||
                String(ipo.sym || "").toLowerCase().includes(search);

            return matchesSearch &&
                (!status || ipo.st === status);
        });

        tableBody.replaceChildren();

        emptyMessage.textContent = "No IPO records found.";
        emptyMessage.style.display =
            filtered.length ? "none" : "block";

        filtered.forEach(ipo => {
            const row = document.createElement("tr");

            const values = [
                ipo.co,
                ipo.sym,
                ipo.price,
                ipo.size,
                formatDate(ipo.od),
                formatDate(ipo.cd),
                ipo.st
            ];

            values.forEach(value => {
                const cell = document.createElement("td");
                cell.textContent = value ?? "";
                row.appendChild(cell);
            });

            const actions = document.createElement("td");

            const editButton = document.createElement("button");
            editButton.textContent = "Edit";
            editButton.className = "action-btn";
            editButton.addEventListener("click", () => openEdit(ipo._id));

            const deleteButton = document.createElement("button");
            deleteButton.textContent = "Delete";
            deleteButton.className = "action-btn delete-btn";
            deleteButton.addEventListener("click", () => deleteIPO(ipo._id));

            actions.append(editButton, deleteButton);
            row.appendChild(actions);

            tableBody.appendChild(row);
        });
    }

    // Format MongoDB dates for date inputs and table
    function formatDate(date) {
        if (!date) return "";

        const parsed = new Date(date);

        if (Number.isNaN(parsed.getTime())) return "";

        return parsed.toISOString().slice(0, 10);
    }

    // Open Add IPO modal
    function openAdd() {
        editingId = null;
        form.reset();

        document.getElementById("modalTitle").textContent = "Add IPO";
        modal.classList.remove("hidden");
    }

    // Open Edit IPO modal
    function openEdit(id) {
        const ipo = ipos.find(item => item._id === id);

        if (!ipo) return;

        editingId = id;
        form.reset();

        for (const key of [
            "co", "sym", "price", "size",
            "od", "cd", "gmp", "sub", "st"
        ]) {
            form.elements[key].value =
                key === "od" || key === "cd"
                    ? formatDate(ipo[key])
                    : ipo[key] ?? "";
        }

        document.getElementById("modalTitle").textContent = "Edit IPO";
        modal.classList.remove("hidden");
    }

    // Save new IPO or update existing IPO
    form.addEventListener("submit", async event => {
        event.preventDefault();

        const data = new FormData(form);
        const ipo = Object.fromEntries(data.entries());

        ipo.size = Number(ipo.size);
        ipo.gmp = Number(ipo.gmp);
        ipo.sub = Number(ipo.sub);

        if (ipo.cd < ipo.od) {
            alert("Close date cannot be earlier than open date.");
            return;
        }

        try {
            if (editingId) {
                await apiRequest(`${API_URL}/${editingId}`, {
                    method: "PUT",
                    body: JSON.stringify(ipo)
                });

                alert("IPO updated successfully!");

            } else {
                await apiRequest(API_URL, {
                    method: "POST",
                    body: JSON.stringify(ipo)
                });

                alert("IPO added successfully!");
            }

            modal.classList.add("hidden");
            form.reset();

            await loadIPOs();

        } catch (error) {
            alert(error.message);
        }
    });

    // Delete IPO
    async function deleteIPO(id) {
        if (!confirm("Are you sure you want to delete this IPO?")) {
            return;
        }

        try {
            await apiRequest(`${API_URL}/${id}`, {
                method: "DELETE"
            });

            alert("IPO deleted successfully!");

            await loadIPOs();

        } catch (error) {
            alert(error.message);
        }
    }

    // Button events
    document.getElementById("addBtn")
        .addEventListener("click", openAdd);

    document.getElementById("cancelBtn")
        .addEventListener("click", () => {
            modal.classList.add("hidden");
            form.reset();
        });

    searchInput.addEventListener("input", renderIPOs);
    statusFilter.addEventListener("change", renderIPOs);

    // Logout
    document.getElementById("logoutBtn")
        .addEventListener("click", () => {
            localStorage.removeItem("bs_ses");
            localStorage.removeItem("bs_token");
            localStorage.removeItem("token");

            window.location.replace("index.html");
        });

    // Initial load
    loadIPOs();
}
