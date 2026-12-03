
const $ = id => document.getElementById(id);

/* ================= ADMIN ACCOUNT ================= */

const ADMIN_USERNAME = "admin";
const ADMIN_PASSWORD = "ArayaAdmin";

const ADMIN_SESSION = "arayaAdminLoggedIn";

/* ================= SHARED CUSTOMER DATA ================= */

const STORAGE = {
    customers: "arayaCustomers",
    bookings: "arayaBookings",
    packages: "arayaPackages"
};

let customers = [];
let bookings = [];


/* ================= STORAGE FUNCTIONS ================= */

function readData(key) {
    try {
        const data = JSON.parse(localStorage.getItem(key) || "[]");
        return Array.isArray(data) ? data : [];
    } catch {
        return [];
    }
}

function refreshData() {
    customers = readData(STORAGE.customers);
    bookings = readData(STORAGE.bookings);

    renderDashboard();
}

function saveBookings() {
    try {
        localStorage.setItem(
            STORAGE.bookings,
            JSON.stringify(bookings)
        );

        return true;
    } catch {
        alert("Unable to save reservation changes.");
        return false;
    }
}

function money(amount) {
    return "₱" + Number(amount || 0).toLocaleString("en-PH");
}

function escapeHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, char => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
    })[char]);
}

/* ================= ADMIN LOGIN ================= */

function initialize() {

    $("loginForm").addEventListener("submit", loginAdmin);

    $("logoutButton").addEventListener("click", logoutAdmin);

    $("refreshButton").addEventListener("click", refreshData);

    $("bookingSearch").addEventListener("input", renderBookings);

    $("customerSearch").addEventListener("input", renderCustomers);

    document.querySelectorAll(".tab-button").forEach(button => {
        button.addEventListener("click", () => {
            showTab(button.dataset.tab, button);
        });
    });

    $("bookingTable").addEventListener("click", event => {
        const button = event.target.closest("[data-action]");

        if (!button) return;

        updateReservation(
            button.dataset.id,
            button.dataset.action
        );
    });

    // Check whether the admin is already logged in.
    if (sessionStorage.getItem(ADMIN_SESSION) === "true") {
        showDashboard();
    } else {
        showLogin();
    }
}

function loginAdmin(event) {
    event.preventDefault();

    const username = $("adminUsername").value.trim();
    const password = $("adminPassword").value;

    if (
        username === ADMIN_USERNAME &&
        password === ADMIN_PASSWORD
    ) {
        sessionStorage.setItem(ADMIN_SESSION, "true");

        $("loginForm").reset();
        $("loginError").textContent = "";

        showDashboard();

    } else {
        $("loginError").textContent =
            "Incorrect username or password. Please try again.";
    }
}

function showLogin() {
    $("loginPage").hidden = false;
    $("dashboardPage").hidden = true;
}

function showDashboard() {
    $("loginPage").hidden = true;
    $("dashboardPage").hidden = false;

    refreshData();
}

function logoutAdmin() {
    if (!confirm("Are you sure you want to log out?")) return;

    sessionStorage.removeItem(ADMIN_SESSION);

    showLogin();
}

/* ================= DASHBOARD NAVIGATION ================= */

function showTab(tab, button) {

    document.querySelectorAll(".dashboard-tab").forEach(section => {
        section.hidden = section.id !== tab;
    });

    document.querySelectorAll(".tab-button").forEach(btn => {
        btn.classList.remove("active");
    });

    button.classList.add("active");
}

/* ================= DASHBOARD OVERVIEW ================= */

function renderDashboard() {

    const pending = bookings.filter(b => b.status === "Pending");

    const confirmed = bookings.filter(b => b.status === "Confirmed");

    const revenue = confirmed.reduce((sum, booking) => {
        return sum + Number(booking.total || 0);
    }, 0);

    $("totalBookings").textContent = bookings.length;

    $("totalCustomers").textContent = customers.length;

    $("pendingBookings").textContent = pending.length;

    $("totalRevenue").textContent = money(revenue);

    renderBookings();

    renderCustomers();
}

/* ================= RESERVATION MANAGEMENT ================= */

function renderBookings() {

    if (!$("bookingTable")) return;

    const search = $("bookingSearch").value.trim().toLowerCase();

    const filtered = bookings.filter(booking => {

        return (
            String(booking.reference || "").toLowerCase().includes(search) ||
            String(booking.name || "").toLowerCase().includes(search) ||
            String(booking.email || "").toLowerCase().includes(search) ||
            String(booking.contact || "").toLowerCase().includes(search)
        );

    });

    $("bookingTable").innerHTML = filtered.map(booking => {

        const status = booking.status || "Pending";

        return `
            <tr>
                <td>
                    <strong>${escapeHTML(booking.reference)}</strong>
                </td>

                <td>
                    ${escapeHTML(booking.name)}
                    <br>
                    <small>${escapeHTML(booking.email)}</small>
                </td>

                <td>${escapeHTML(booking.contact)}</td>

                <td>${escapeHTML(booking.package)}</td>

                <td>${escapeHTML(booking.date)}</td>

                <td>${escapeHTML(booking.guests)}</td>

                <td><strong>${money(booking.total)}</strong></td>

                <td>
                    <span class="status ${escapeHTML(status.toLowerCase())}">
                        ${escapeHTML(status)}
                    </span>
                </td>

                <td>
                    ${
                        status === "Pending"
                        ? `
                            <button
                                class="action-btn confirm-btn"
                                data-action="Confirmed"
                                data-id="${escapeHTML(booking.id)}">
                                Confirm
                            </button>

                            <button
                                class="action-btn cancel-btn"
                                data-action="Cancelled"
                                data-id="${escapeHTML(booking.id)}">
                                Cancel
                            </button>
                        `
                        : "No action"
                    }
                </td>
            </tr>
        `;

    }).join("") || `
        <tr>
            <td colspan="9" class="no-data">
                No reservations found.
            </td>
        </tr>
    `;
}

/* ================= UPDATE RESERVATION ================= */

function updateReservation(id, newStatus) {

    refreshBookingsOnly();

    const booking = bookings.find(b => b.id === id);

    if (!booking || booking.status !== "Pending") {
        alert("This reservation is no longer pending.");
        return;
    }

    if (
        newStatus !== "Confirmed" &&
        newStatus !== "Cancelled"
    ) {
        return;
    }

    const message = newStatus === "Confirmed"
        ? "Are you sure you want to confirm this reservation?"
        : "Are you sure you want to cancel this reservation?";

    if (!confirm(message)) return;

    bookings = bookings.map(b => {

        if (b.id === id) {
            return {
                ...b,
                status: newStatus
            };
        }

        return b;
    });

    if (saveBookings()) {
        refreshData();

        alert("Reservation successfully " +
            (newStatus === "Confirmed" ? "confirmed!" : "cancelled!"));
    }
}

function refreshBookingsOnly() {
    bookings = readData(STORAGE.bookings);
}

/* ================= CUSTOMER MANAGEMENT ================= */

function renderCustomers() {

    if (!$("customerTable")) return;

    const search = $("customerSearch").value.trim().toLowerCase();

    const filtered = customers.filter(customer => {

        return (
            String(customer.name || "").toLowerCase().includes(search) ||
            String(customer.email || "").toLowerCase().includes(search)
        );

    });

    $("customerTable").innerHTML = filtered.map(customer => {

        const count = bookings.filter(booking =>
            String(booking.email || "").toLowerCase() ===
            String(customer.email || "").toLowerCase()
        ).length;

        return `
            <tr>
                <td>
                    <strong>${escapeHTML(customer.name)}</strong>
                </td>

                <td>${escapeHTML(customer.email)}</td>

                <td>${escapeHTML(customer.registered || "Not available")}</td>

                <td>${count}</td>
            </tr>
        `;

    }).join("") || `
        <tr>
            <td colspan="4" class="no-data">
                No registered customers found.
            </td>
        </tr>
    `;
}

/* ================= AUTOMATIC DATA REFRESH ================= */

// Automatically update the dashboard if the customer
// website changes its localStorage data in another tab.

window.addEventListener("storage", event => {

    if (
        event.key === STORAGE.bookings ||
        event.key === STORAGE.customers
    ) {
        if (sessionStorage.getItem(ADMIN_SESSION) === "true") {
            refreshData();
        }
    }

});


// START SYSTEM
initialize();
