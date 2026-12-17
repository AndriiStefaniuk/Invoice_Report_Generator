import { settingsErrorMessages } from './settings-error-messages.js';

const fullNameField = document.getElementById("fullName");
const phoneNumberField = document.getElementById("phoneNumber");
const homeAddressField = document.getElementById("homeAddress");
const hstNumberField = document.getElementById("hstNumber");
const hourlyRateField = document.getElementById("hourlyRate");

const addressEditSection = document.getElementById("addressEditSection");
const streetAddressField = document.getElementById("streetAddress");
const addressLine2Field = document.getElementById("addressLine2");
const cityField = document.getElementById("city");
const provinceField = document.getElementById("province");
const postalCodeField = document.getElementById("postalCode");

const saveButton = document.getElementById("saveButton");

let attemptedSave = false;

const inputFields = [
    fullNameField,
    phoneNumberField,
    homeAddressField,
    hstNumberField,
    hourlyRateField
];

const addressFields = [
    streetAddressField,
    addressLine2Field,
    cityField,
    provinceField,
    postalCodeField
];


// initialize page listeners once dom is ready
document.addEventListener('DOMContentLoaded', () => {
    document.getElementById("btnEditProfile").addEventListener("click", () => toggleEdit("profile"));
    document.getElementById("btnEditBilling").addEventListener("click", () => toggleEdit("billing"));
    saveButton.addEventListener("click", saveChanges);

    addEventListeners();
    addHourlyRateListener();
});


/**
 - Enables editing the inputs belonging to the requested section
 - @param {string} sectionName - Identifier of section to unlock ('profile' or 'billing')
 */
function toggleEdit(sectionName) {
    let targetFieldIds = [];

    if (sectionName === "profile") {
        targetFieldIds = ["fullName", "phoneNumber"];
        addressEditSection.classList.add("open");
    } else if (sectionName === "billing") {
        targetFieldIds = ["hstNumber", "hourlyRate"];
    }

    // unlock fields and highlight outer fieldset boxes
    for (let i = 0; i < targetFieldIds.length; i++) {
        const inputElement = document.getElementById(targetFieldIds[i]);
        const fieldsetElement = document.getElementById("fs-" + targetFieldIds[i]);

        if (inputElement && fieldsetElement && inputElement.hasAttribute("readonly")) {
            inputElement.removeAttribute("readonly");
            fieldsetElement.classList.add("editing");
        }
    }

    saveButton.style.display = "block";
}


/**
 - Prevents invalid input on the hourly rate field by checking `beforeinput` and `input`
 - Blocks any input that would result in more than two decimal places or invalid characters
 */
function addHourlyRateListener() {
    // block invalid keystrokes before they appear
    hourlyRateField.addEventListener("beforeinput", (event) => {
        if (hourlyRateField.hasAttribute("readonly") || !event.data) {
            return;
        }

        let start = hourlyRateField.selectionStart;
        let end = hourlyRateField.selectionEnd;

        if (start === null || start === undefined) {
            start = hourlyRateField.value.length;
        }
        if (end === null || end === undefined) {
            end = hourlyRateField.value.length;
        }
        const nextValue = hourlyRateField.value.slice(0, start) + event.data + hourlyRateField.value.slice(end);

        if (!/^\d*(\.\d{0,2})?$/.test(nextValue)) {
            event.preventDefault();
        }
    });

    // fallback cleanup for pasted text
    hourlyRateField.addEventListener("input", () => {
        const cleaned = hourlyRateField.value.replace(/[^0-9.]/g, "");
        const match = cleaned.match(/^\d*(\.\d{0,2})?/);

        if (match && hourlyRateField.value !== match[0]) {
            hourlyRateField.value = match[0];
        }
    });
}


/**
 - Binds input, change, and keyboard navigation listeners to all form and address fields
 */
function addEventListeners() {
    // main profile and billing fields
    for (let i = 0; i < inputFields.length; i++) {
        const field = inputFields[i];

        // live re-check phone and hst after a failed save, otherwise clear error
        field.addEventListener("input", () => {
            if (attemptedSave && field === phoneNumberField) {
                isPhoneNumberValid(field.value) ? removeMarkFieldError(field) : markFieldError(field, "invalidPhoneNumber");
            } else if (attemptedSave && field === hstNumberField) {
                isHSTValid(field.value) ? removeMarkFieldError(field) : markFieldError(field, "invalidHstNumber");
            } else {
                removeMarkFieldError(field);
            }
        });

        // advance focus on desktop enter
        field.addEventListener("keydown", (e) => {
            if ((e.key === "Enter" || e.key === "Return") && field !== homeAddressField && field !== hourlyRateField) {
                e.preventDefault();
                if (i + 1 < inputFields.length && !inputFields[i + 1].hasAttribute("readonly")) {
                    inputFields[i + 1].focus();
                }
            }
        });

        // advance focus on mobile virtual keyboard next button
        field.addEventListener("beforeinput", (event) => {
            if (event.inputType === "insertLineBreak" && field !== homeAddressField && field !== hourlyRateField) {
                event.preventDefault();
                if (i + 1 < inputFields.length && !inputFields[i + 1].hasAttribute("readonly")) {
                    inputFields[i + 1].focus();
                }
            }
        });
    }

    // clear error markers on address edit fields as user types or selects
    for (let i = 0; i < addressFields.length; i++) {
        addressFields[i].addEventListener("input", () => removeMarkFieldError(addressFields[i]));
        addressFields[i].addEventListener("change", () => removeMarkFieldError(addressFields[i]));
    }
}


/**
 - Highlights the fieldset border red and shows a localized error message below it
 - @param {HTMLElement} inputElement The input, select, or textarea element to highlight
 - @param {string} errorKey The error key from the dictionary
 */
function markFieldError(inputElement, errorKey) {
    if (!inputElement) return;

    const languageButton = document.querySelector('.lang-btn[aria-pressed="true"]');
    const language = languageButton ? languageButton.getAttribute("data-lang") : "en";

    const fieldsetElement = document.getElementById("fs-" + inputElement.id);
    if (!fieldsetElement || !fieldsetElement.parentElement) return;

    fieldsetElement.style.borderColor = "#d93025";
    fieldsetElement.style.borderWidth = "2px";

    // reuse existing error span or create a new one below the fieldset
    let errorLabel = fieldsetElement.nextElementSibling;
    if (!errorLabel || !errorLabel.classList.contains("field-error-message")) {
        errorLabel = document.createElement("span");
        errorLabel.className = "field-error-message";
        errorLabel.style.color = "#d93025";
        errorLabel.style.fontSize = "12px";
        errorLabel.style.display = "block";
        errorLabel.style.marginTop = "-10px";
        errorLabel.style.marginBottom = "12px";
        fieldsetElement.insertAdjacentElement("afterend", errorLabel);
    }

    errorLabel.setAttribute("data-error-key", errorKey);
    errorLabel.textContent = settingsErrorMessages[language][errorKey] || " ";
}


/**
 - Removes the red error border and error message label for a field if present
 - @param {HTMLElement} htmlElement The input, select, or textarea element to clear
 */
function removeMarkFieldError(htmlElement) {
    if (!htmlElement) return;

    const fieldsetElement = document.getElementById("fs-" + htmlElement.id);
    if (!fieldsetElement) return;

    fieldsetElement.style.borderColor = "";
    fieldsetElement.style.borderWidth = "";

    const message = fieldsetElement.nextElementSibling;
    if (message && message.classList.contains("field-error-message")) {
        fieldsetElement.parentElement.removeChild(message);
    }
}


/**
 - Checks whether the user entered text into any of the separate address edit fields
 - @returns {boolean}
 */
function hasAddressEditInput() {
    for (let i = 0; i < addressFields.length; i++) {
        if (addressFields[i].value.trim() !== "") {
            return true;
        }
    }
    return false;
}


/**
 - Clears the separate address edit inputs, removes error marks, and hides the section
 */
function closeAddressEditSection() {
    for (let i = 0; i < addressFields.length; i++) {
        addressFields[i].value = "";
        removeMarkFieldError(addressFields[i]);
    }
    addressEditSection.classList.remove("open");
}


/**
 - Checks whether full name passes length and character requirements
 - @param {string} fullName Full name string to evaluate
 - @returns {boolean}
 */
function isFullNameValid(fullName) {
    if (!fullName || typeof fullName !== "string") return false;
    const trimmed = fullName.trim();
    if (trimmed.length < 3 || trimmed.length > 100) return false;

    const parts = trimmed.split(/\s+/);
    if (parts.length < 2) return false;

    const regexPattern = /^[\p{L}\p{M}'-]+$/u;
    for (let i = 0; i < parts.length; i++) {
        if (parts[i].length < 2 || parts[i].length > 50 || !regexPattern.test(parts[i])) {
            return false;
        }
    }
    return true;
}


/**
 - Checks whether phone number is a valid 10-digit canadian number
 - @param {string} phoneNumber The phone number string to evaluate
 - @returns {boolean}
 */
function isPhoneNumberValid(phoneNumber) {
    if (!phoneNumber || typeof phoneNumber !== "string") return false;

    let cleaned = phoneNumber.trim().replace(/^\+/, "").replaceAll(/[\s\-().]/g, "");
    if (!/^\d+$/.test(cleaned)) return false;

    if (cleaned.length === 11 && cleaned.startsWith("1")) {
        cleaned = cleaned.slice(1);
    }

    if (cleaned.length !== 10) return false;
    return /^[2-9](?!11)\d{2}[2-9](?!11)\d{6}$/.test(cleaned) && !/^(\d)\1{9}$/.test(cleaned);
}


/**
 - Checks whether street address is valid (supports French accents and safe delimiters)
 - @param {string} street The street address string to evaluate
 - @returns {boolean}
 */
function isStreetAddressValid(street) {
    if (!street || typeof street !== "string") return false;
    const trimmed = street.trim();

    if (trimmed.length < 3 || trimmed.length > 100) return false;
    if (!/\d/.test(trimmed) || !/[\p{L}\p{M}]/u.test(trimmed)) return false;
    if (/([-./'#])\1/.test(trimmed)) return false;

    return /^[\p{L}\p{M}\d][\d\p{L}\p{M}\-.,'#/\s]*[\p{L}\p{M}\d.,]$/u.test(trimmed);
}


/**
 - Checks whether optional addressLine2 (apt, suite, unit) is valid
 - @param {string} addressLine2 Secondary address string to evaluate
 - @returns {boolean}
 */
function isAddressLine2Valid(addressLine2) {
    if (typeof addressLine2 !== "string") return false;
    const trimmed = addressLine2.trim();

    if (trimmed.length === 0) return true;
    if (trimmed.length > 50 || trimmed.endsWith("#")) return false;
    if (/([#.,\/-])\1/.test(trimmed) || (trimmed.match(/#/g) || []).length > 1) return false;

    return /^[A-Za-z0-9#](?:[A-Za-z0-9 \-.,\/]*[A-Za-z0-9.])?$/u.test(trimmed);
}


/**
 - Checks whether city is valid (supports Latin accented characters and safe delimiters)
 - @param {string} city The city string to evaluate
 - @returns {boolean}
 */
function isCityValid(city) {
    if (!city || typeof city !== "string") return false;
    const trimmed = city.trim();

    if (trimmed.length < 2 || trimmed.length > 60 || /(['. -])\1/.test(trimmed)) return false;
    return /^\p{sc=Latin}[\p{sc=Latin}.' -]*[\p{sc=Latin}.]$/u.test(trimmed);
}


/**
 - Checks whether Canadian postal code is valid (A1A 1A1, space optional)
 - @param {string} postalCode The postal code string to evaluate
 - @returns {boolean}
 */
function isPostalCodeValid(postalCode) {
    if (!postalCode || typeof postalCode !== "string") return false;
    const cleaned = postalCode.replaceAll(/\s+/g, "").toUpperCase();
    return /^[ABCEGHJ-NPRSTVXY]\d[ABCEGHJ-NPRSTV-Z]\d[ABCEGHJ-NPRSTV-Z]\d$/.test(cleaned);
}


/**
 - Checks whether HST number matches 9 digits + 2 letters + 4 digits
 - @param {string} HSTNumber HST number string to check
 - @returns {boolean}
 */
function isHSTValid(HSTNumber) {
    if (!HSTNumber || typeof HSTNumber !== "string") return false;
    const cleaned = HSTNumber.replaceAll(/[\s-]/g, "").toUpperCase();
    return /^\d{9}[A-Z]{2}\d{4}$/u.test(cleaned);
}


/**
 - Checks whether hourly rate is a positive number with up to two decimal places
 - @param {string} hourlyRate Hourly rate string to evaluate
 - @returns {boolean}
 */
function isHourlyRateValid(hourlyRate) {
    if (!hourlyRate || typeof hourlyRate !== "string") return false;
    return /^\d+(\.\d{1,2})?$/.test(hourlyRate) && parseFloat(hourlyRate) > 0;
}


/**
 - Validates all separate address edit fields and marks any invalid entries
 - @returns {boolean}
 */
function areAddressFieldsValid() {
    let valid = true;

    if (!isPostalCodeValid(postalCodeField.value)) {
        valid = false;
        postalCodeField.focus();
        markFieldError(postalCodeField, "invalidPostalCode");
    } else {
        removeMarkFieldError(postalCodeField);
    }

    if (provinceField.value === "") {
        valid = false;
        provinceField.focus();
        markFieldError(provinceField, "required");
    } else {
        removeMarkFieldError(provinceField);
    }

    if (!isCityValid(cityField.value)) {
        valid = false;
        cityField.focus();
        markFieldError(cityField, "invalidCity");
    } else {
        removeMarkFieldError(cityField);
    }

    if (!isAddressLine2Valid(addressLine2Field.value)) {
        valid = false;
        addressLine2Field.focus();
        markFieldError(addressLine2Field, "invalidAddressLine2");
    } else {
        removeMarkFieldError(addressLine2Field);
    }

    if (!isStreetAddressValid(streetAddressField.value)) {
        valid = false;
        streetAddressField.focus();
        markFieldError(streetAddressField, "invalidStreetAddress");
    } else {
        removeMarkFieldError(streetAddressField);
    }

    return valid;
}


/**
 - Converts a string into title case, preserving hyphens, apostrophes, and lowercase possessive 's
 - @param {string} string raw string to format
 - @returns {string}
 */
function toTitleCase(string) {
    if (!string || typeof string !== "string") return "";

    const words = string.trim().toLowerCase().split(/\s+/);
    for (let i = 0; i < words.length; i++) {
        const parts = words[i].split(/([-'])/g);
        for (let j = 0; j < parts.length; j++) {
            if (parts[j] !== "s" || parts[Math.max(0, j - 1)] !== "'") {
                parts[j] = parts[j].slice(0, 1).toUpperCase() + parts[j].slice(1).toLowerCase();
            }
        }
        words[i] = parts.join("");
    }
    return words.join(" ");
}


/**
 - Formats phone number as XXX-XXX-XXXX
 - @returns {string}
 */
function getPhoneNumber() {
    let cleaned = phoneNumberField.value.trim().replace(/^\+/, "").replaceAll(/[\s\-().]/g, "");
    if (cleaned.length === 11 && cleaned.startsWith("1")) {
        cleaned = cleaned.slice(1);
    }
    return cleaned.slice(0, 3) + "-" + cleaned.slice(3, 6) + "-" + cleaned.slice(6);
}


/**
 - Builds the formatted home address string with "|" separating street and city lines
 - @returns {string}
 */
function buildHomeAddressWithPipe() {
    const street = streetAddressField.value.trim();
    const unit = addressLine2Field.value.trim();
    const city = toTitleCase(cityField.value.trim());
    const province = provinceField.value.toUpperCase();
    const rawPostal = postalCodeField.value.replaceAll(/\s+/g, "").toUpperCase();
    const postalCode = rawPostal.slice(0, 3) + " " + rawPostal.slice(3);

    const fullStreet = unit !== "" ? street + ", " + unit : street;
    return fullStreet + "|" + city + ", " + province + " " + postalCode;
}


/**
 - Validates all settings fields, normalizes values, locks fields back to read-only,
 - hides the address edit section, and hides the save button if all checks pass
 */
function saveChanges() {
    attemptedSave = true;
    let readyToSave = true;

    const isEditingAddress = addressEditSection.classList.contains("open");
    const isUpdatingAddress = isEditingAddress && hasAddressEditInput();

    // validate main fields
    if (!isHourlyRateValid(hourlyRateField.value)) {
        readyToSave = false;
        hourlyRateField.focus();
        markFieldError(hourlyRateField, "invalidHourlyRate");
    }

    if (!isHSTValid(hstNumberField.value)) {
        readyToSave = false;
        hstNumberField.focus();
        markFieldError(hstNumberField, "invalidHstNumber");
    }

    if (isUpdatingAddress && !areAddressFieldsValid()) {
        readyToSave = false;
    }

    if (!isPhoneNumberValid(phoneNumberField.value)) {
        readyToSave = false;
        phoneNumberField.focus();
        markFieldError(phoneNumberField, "invalidPhoneNumber");
    }

    if (!isFullNameValid(fullNameField.value)) {
        readyToSave = false;
        fullNameField.focus();
        markFieldError(fullNameField, "invalidFullName");
    }

    // mark any empty main fields as required
    for (let i = 0; i < inputFields.length; i++) {
        if (inputFields[i].value.trim() === "") {
            readyToSave = false;
            markFieldError(inputFields[i], "required");
        }
    }

    if (!readyToSave) return;

    // build normalized settings object
    const hstClean = hstNumberField.value.replaceAll(/[\s-]/g, "").toUpperCase();
    const updatedSettings = {
        "full_name": toTitleCase(fullNameField.value),
        "phone_number": getPhoneNumber(),
        "home_address": isUpdatingAddress
            ? buildHomeAddressWithPipe()
            : homeAddressField.value.trim().replace("\n", "|"),
        "hst_number": hstClean,
        "hourly_rate": parseFloat(hourlyRateField.value)
    };

    // update displayed values on the page
    fullNameField.value = updatedSettings["full_name"];
    phoneNumberField.value = updatedSettings["phone_number"];
    hstNumberField.value = hstClean.slice(0, 9) + " " + hstClean.slice(9);
    hourlyRateField.value = updatedSettings["hourly_rate"].toFixed(2);
    homeAddressField.value = updatedSettings["home_address"].replace("|", "\n");

    // lock all fields back to read-only and reset ui state
    for (let i = 0; i < inputFields.length; i++) {
        const fieldsetElement = document.getElementById("fs-" + inputFields[i].id);
        if (fieldsetElement) {
            inputFields[i].setAttribute("readonly", "true");
            fieldsetElement.classList.remove("editing");
            removeMarkFieldError(inputFields[i]);
        }
    }

    if (isEditingAddress) {
        closeAddressEditSection();
    }

    attemptedSave = false;
    saveButton.style.display = "none";
    console.log(updatedSettings);
}