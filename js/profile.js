
const session = JSON.parse(localStorage.getItem("bs_ses") || "null");

if (!session) {
    window.location.replace("index.html");
} else {
    const name = session.name || "User";
    const email = session.email || "";

    document.getElementById("profileName").textContent = name;
    document.getElementById("nameValue").textContent = name;
    document.getElementById("emailValue").textContent = email;
    document.getElementById("avatar").textContent =
        name.charAt(0).toUpperCase();

    function logout() {
        localStorage.removeItem("bs_ses");
        window.location.replace("index.html");
    }

    document.getElementById("logoutBtn").addEventListener("click", logout);
    document.getElementById("logoutMain").addEventListener("click", logout);
}
