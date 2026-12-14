
const API_URL = "http://localhost:5000/api/auth";

const form = document.getElementById("authForm");
const loginTab = document.getElementById("loginTab");
const registerTab = document.getElementById("registerTab");
const nameGroup = document.getElementById("nameGroup");
const formTitle = document.getElementById("formTitle");
const submitBtn = document.getElementById("submitBtn");
const message = document.getElementById("message");

const nameInput = document.getElementById("name");
const emailInput = document.getElementById("email");
const passwordInput = document.getElementById("password");

let isRegister = false;

// ==========================================
// SWITCH BETWEEN LOGIN AND REGISTER
// ==========================================

function setMode(register) {
    isRegister = register;

    loginTab.classList.toggle("active", !register);
    registerTab.classList.toggle("active", register);

    nameGroup.classList.toggle("hidden", !register);

    nameInput.required = register;

    passwordInput.autocomplete = register
        ? "new-password"
        : "current-password";

    formTitle.textContent = register
        ? "Create Account"
        : "Welcome Back!";

    submitBtn.textContent = register
        ? "Create Account"
        : "Sign In";

    message.textContent = "";
    message.style.color = "";
}

loginTab.addEventListener("click", () => {
    setMode(false);
});

registerTab.addEventListener("click", () => {
    setMode(true);
});


// ==========================================
// DISPLAY MESSAGE
// ==========================================

function showMessage(text, isError = true) {
    message.textContent = text;
    message.style.color = isError ? "#c43131" : "#16834a";
}


// ==========================================
// FORM SUBMISSION
// REGISTER AND LOGIN
// ==========================================

form.addEventListener("submit", async function (event) {
    console.log("LOGIN FORM SUBMITTED");

    event.preventDefault();

    const name = nameInput.value.trim();
    const email = emailInput.value.trim().toLowerCase();
    const password = passwordInput.value;

    // Validate input
    if (!email || !password) {
        showMessage("Please enter your email and password.");
        return;
    }

    if (isRegister && !name) {
        showMessage("Please enter your full name.");
        return;
    }

    if (password.length < 8 && isRegister) {
        showMessage("Password must contain at least 8 characters.");
        return;
    }

    // Select API endpoint
    const endpoint = isRegister
        ? "/register"
        : "/login";

    const requestData = isRegister
        ? { name, email, password }
        : { email, password };

    // Disable button while processing
    submitBtn.disabled = true;
    submitBtn.textContent = isRegister
        ? "Creating Account..."
        : "Signing In...";

    showMessage("Please wait...", false);

    try {
        // Send request to backend
        const response = await fetch(API_URL + endpoint, {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify(requestData)
        });

        const result = await response.json();

        // Handle backend errors
        if (!response.ok) {
            throw new Error(
                result.message || "Something went wrong."
            );
        }

        // ==================================
        // REGISTRATION SUCCESS
        // ==================================

        if (isRegister) {
            showMessage(
                "Account created successfully! Please sign in.",
                false
            );

            form.reset();
            setMode(false);

            showMessage(
                "Account created successfully! Please sign in.",
                false
            );

            return;
        }

        // ==================================
        // LOGIN SUCCESS
        // ==================================

        if (!result.token || !result.user) {
            throw new Error("Invalid login response from server.");
        }

        // Save JWT authentication token
        localStorage.setItem("bs_token", result.token);

        // Save logged-in user details
        localStorage.setItem(
            "bs_ses",
            JSON.stringify({
                name: result.user.name,
                email: result.user.email
            })
        );

        // Redirect to dashboard
        showMessage("Login successful! Redirecting...", false);

        window.location.href = "dashboard.html";

    } catch (error) {
        console.error("Authentication error:", error);

        if (error instanceof TypeError) {
            showMessage(
                "Unable to connect to server. Please make sure your backend is running."
            );
        } else {
            showMessage(error.message);
        }

    } finally {
        submitBtn.disabled = false;

        submitBtn.textContent = isRegister
            ? "Create Account"
            : "Sign In";
    }
});


// ==========================================
// INITIALIZE LOGIN MODE
// ==========================================

setMode(false);
