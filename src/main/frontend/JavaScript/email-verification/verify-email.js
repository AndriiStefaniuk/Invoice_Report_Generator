import { SessionManager } from "../session/session-manager.js";
import { verifyEmailErrorMessages} from "./verify-email-errors.js";

const userEmailDisplay = document.getElementById("userEmailDisplay");
const codeInputs = Array.from(document.querySelectorAll(".code-input"));
const verifyButton = document.querySelector(".btn-submit");
const resendLink = document.querySelector(".resend-link");

const EXPECTED_CODE_LENGTH = 6;
const ALPHANUMERIC_CHAR_REGEX = /^[A-Za-z0-9]$/;
const NON_ALPHANUMERIC_REGEX = /[^A-Za-z0-9]/g;

document.addEventListener("DOMContentLoaded", () => initializePage());


/**
 * Runs initial setup, displays pending email from SessionManager, and binds listeners
 */
function initializePage() {
    const pendingEmail = SessionManager.getPendingEmail();
    if (pendingEmail && userEmailDisplay) {
        userEmailDisplay.textContent = pendingEmail;
    }

    addEventListeners();
    addCodeInputListeners();

    if (codeInputs.length > 0) {
        codeInputs[0].focus();
    }
}


/**
 * Binds click listeners for submit, resend, and language switcher buttons
 */
function addEventListeners() {
    if (verifyButton) {
        verifyButton.addEventListener("click", () => submitVerificationCode());
    }

    if (resendLink) {
        resendLink.addEventListener("click", (event) => {
            event.preventDefault();
            handleResendCode();
        });
    }

    document.querySelectorAll(".lang-btn").forEach((button) => {
        button.addEventListener("click", () => refreshFormErrorLanguage(button.dataset.lang));
    });
}


/**
 * Binds input, keyboard navigation, and paste listeners to the 6 verification code fields
 */
function addCodeInputListeners() {
    codeInputs.forEach((input, index) => {
        input.addEventListener("input", () => {
            clearFormError();
            input.classList.remove("has-error");

            const cleaned = input.value.replace(NON_ALPHANUMERIC_REGEX, "");
            input.value = cleaned.slice(0, 1);

            if (input.value && index < codeInputs.length - 1) {
                codeInputs[index + 1].focus();
            }
        });

        input.addEventListener("keydown", (event) => {
            if (event.key === "Backspace" && input.value === "" && index > 0) {
                codeInputs[index - 1].focus();
                codeInputs[index - 1].value = "";
                clearFormError();
                return;
            }

            if (event.key === "ArrowLeft" && index > 0) {
                event.preventDefault();
                codeInputs[index - 1].focus();
                return;
            }

            if (event.key === "ArrowRight" && index < codeInputs.length - 1) {
                event.preventDefault();
                codeInputs[index + 1].focus();
                return;
            }

            if (event.key === "Enter" || event.key === "Return") {
                event.preventDefault();
                if (index < codeInputs.length - 1 && ALPHANUMERIC_CHAR_REGEX.test(input.value)) {
                    codeInputs[index + 1].focus();
                } else {
                    submitVerificationCode();
                }
            }
        });

        input.addEventListener("paste", (event) => {
            event.preventDefault();
            clearFormError();

            const pastedText = (event.clipboardData || window.clipboardData).getData("text") || "";
            const cleanedChars = pastedText.replace(NON_ALPHANUMERIC_REGEX, "").slice(0, EXPECTED_CODE_LENGTH);

            if (!cleanedChars) {
                return;
            }

            for (let i = 0; i < codeInputs.length; i++) {
                codeInputs[i].classList.remove("has-error");
                codeInputs[i].value = cleanedChars[i] || "";
            }

            const focusIndex = Math.min(cleanedChars.length, codeInputs.length - 1);
            codeInputs[focusIndex].focus();
        });
    });
}


/**
 * Validates the 6 alphanumeric characters and builds the verifyEmail payload for the server
 */
function submitVerificationCode() {
    clearFormError();

    let firstEmptyIndex = -1;
    let code = "";

    for (let i = 0; i < codeInputs.length; i++) {
        const value = codeInputs[i].value.replace(NON_ALPHANUMERIC_REGEX, "").trim();
        codeInputs[i].value = value;

        if (!ALPHANUMERIC_CHAR_REGEX.test(value)) {
            codeInputs[i].classList.add("has-error");
            if (firstEmptyIndex === -1) {
                firstEmptyIndex = i;
            }
        } else {
            codeInputs[i].classList.remove("has-error");
            code += value;
        }
    }

    if (firstEmptyIndex !== -1 || code.length !== EXPECTED_CODE_LENGTH) {
        showFormError("errorIncompleteCode");
        if (firstEmptyIndex !== -1) {
            codeInputs[firstEmptyIndex].focus();
        }
        return;
    }

    const pendingToken = SessionManager.getPendingToken();
    if (!pendingToken) {
        showFormError("errorMissingToken");
        return;
    }

    const payload = {
        "pending_token": pendingToken,
        "code": code
    };

    // TODO: Send verifyEmail payload to the server
    // On success:
    //   - save auth token
    //   - SessionManager.setUserSettings(response.user_settings)
    //   - SessionManager.clearPendingVerification()
    //   - window.location.href = "main.html"
}


/**
 * Handles resend verification code button pressed
 */
function handleResendCode() {
    clearFormError();

    const pendingToken = SessionManager.getPendingToken();
    if (!pendingToken) {
        showFormError("errorMissingToken");
        return;
    }

    // TODO: Send resend verification code request to the server
}


/**
 * Updates the text of an active error message when the user switches languages
 * @param {string} language Active language code
 */
function refreshFormErrorLanguage(language) {
    const errorEl = document.getElementById("verifyFormError");
    if (!errorEl) return;

    const errorKey = errorEl.getAttribute("data-error-key");
    if (!errorKey) return;

    const errorDict = verifyEmailErrorMessages[language] || verifyEmailErrorMessages.en;
    errorEl.textContent = errorDict[errorKey] || "";
}


/**
 * Creates a DOM element with optional class name and text content
 * @param {string} tagName HTML tag name
 * @param {string} className Optional CSS class name
 * @param {string} textContent Optional plain text inside the element
 * @returns {HTMLElement} Created element
 */
function createElement(tagName, className, textContent) {
    const element = document.createElement(tagName);
    if (className) {
        element.className = className;
    }
    if (textContent !== undefined) {
        element.textContent = textContent;
    }
    return element;
}


/**
 * Displays an error message above the Verify button
 * @param {string} errorKey Key from verifyEmailErrorMessages
 */
function showFormError(errorKey) {
    let errorEl = document.getElementById("verifyFormError");
    if (!errorEl) {
        errorEl = createElement("div");
        errorEl.id = "verifyFormError";
        errorEl.style.color = "#d93025";
        errorEl.style.fontSize = "13px";
        errorEl.style.fontWeight = "600";
        errorEl.style.textAlign = "center";
        errorEl.style.marginBottom = "16px";

        verifyButton.parentElement.insertBefore(errorEl, verifyButton);
    }

    const language = getSelectedLanguage();
    const errorDict = verifyEmailErrorMessages[language] || verifyEmailErrorMessages.en;
    errorEl.setAttribute("data-error-key", errorKey);
    errorEl.textContent = errorDict[errorKey] || "";
}


/**
 * Clears the form-level error message if present
 */
function clearFormError() {
    const errorEl = document.getElementById("verifyFormError");
    if (errorEl) {
        errorEl.removeAttribute("data-error-key");
        errorEl.textContent = "";
    }
}


/**
 * Returns the currently active language code
 * Defaults to "en" if no language button is currently marked as pressed
 * @returns {string} Active language code ("en", "fr", or "uk")
 */
function getSelectedLanguage() {
    const languageButton = document.querySelector('.lang-btn[aria-pressed="true"]');
    if (languageButton) {
        return languageButton.getAttribute("data-lang");
    }
    return document.documentElement.lang || "en";
}