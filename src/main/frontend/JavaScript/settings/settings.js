import { settingsErrorMessages } from './settings-error-messages.js';
import { Validator } from '../validation/validator.js';
import { Formatter } from '../validation/formatter.js';
import { SessionManager } from '../session/session-manager.js';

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
    loadUserSettings();

    document.getElementById("btnEditProfile").addEventListener("click", () => toggleEdit("profile"));
    document.getElementById("btnEditBilling").addEventListener("click", () => toggleEdit("billing"));
    saveButton.addEventListener("click", saveChanges);

    addEventListeners();
    addHourlyRateListener();
});


/**
 * Fetches user settings from SessionManager and populates the form fields
 */
function loadUserSettings() {
    const settings = SessionManager.getUserSettings();
    if (!settings) return;

    fullNameField.value = settings.full_name || "";
    phoneNumberField.value = settings.phone_number || "";
    homeAddressField.value = (settings.home_address || "").replace("|", "\n");

    const hstRaw = settings.hst_number || "";
    hstNumberField.value = hstRaw.length > 9 ? hstRaw.slice(0, 9) + " " + hstRaw.slice(9) : hstRaw;

    hourlyRateField.value = typeof settings.hourly_rate === "number" ? settings.hourly_rate.toFixed(2) : "";
}


/**
 * Enables editing the inputs belonging to the requested section
 * @param {string} sectionName - Identifier of section to unlock ('profile' or 'billing')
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
 * Prevents invalid input on the hourly rate field by checking `beforeinput` and `input`
 * Blocks any input that would result in more than two decimal places or invalid characters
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
 * Binds input, change, and keyboard navigation listeners to all form and address fields
 */
function addEventListeners() {
    // main profile and billing fields
    for (let i = 0; i < inputFields.length; i++) {
        const field = inputFields[i];

        // live re-check phone and hst after a failed save, otherwise clear error
        field.addEventListener("input", () => {
            if (attemptedSave && field === phoneNumberField) {
                Validator.isPhoneNumberValid(field.value) ? removeMarkFieldError(field) : markFieldError(field, "invalidPhoneNumber");
            } else if (attemptedSave && field === hstNumberField) {
                Validator.isHSTValid(field.value) ? removeMarkFieldError(field) : markFieldError(field, "invalidHstNumber");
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
 * Highlights the fieldset border red and shows a localized error message below it
 * @param {HTMLElement} inputElement The input, select, or textarea element to highlight
 * @param {string} errorKey The error key from the dictionary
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
 * Removes the red error border and error message label for a field if present
 * @param {HTMLElement} htmlElement The input, select, or textarea element to clear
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
 * Checks whether the user entered text into any of the separate address edit fields
 * @returns {boolean}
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
 * Clears the separate address edit inputs, removes error marks, and hides the section
 */
function closeAddressEditSection() {
    for (let i = 0; i < addressFields.length; i++) {
        addressFields[i].value = "";
        removeMarkFieldError(addressFields[i]);
    }
    addressEditSection.classList.remove("open");
}


/**
 * Validates all separate address edit fields and marks any invalid entries
 * @returns {boolean}
 */
function areAddressFieldsValid() {
    let valid = true;

    if (!Validator.isPostalCodeValid(postalCodeField.value)) {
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

    if (!Validator.isCityValid(cityField.value)) {
        valid = false;
        cityField.focus();
        markFieldError(cityField, "invalidCity");
    } else {
        removeMarkFieldError(cityField);
    }

    if (!Validator.isAddressLine2Valid(addressLine2Field.value)) {
        valid = false;
        addressLine2Field.focus();
        markFieldError(addressLine2Field, "invalidAddressLine2");
    } else {
        removeMarkFieldError(addressLine2Field);
    }

    if (!Validator.isStreetAddressValid(streetAddressField.value)) {
        valid = false;
        streetAddressField.focus();
        markFieldError(streetAddressField, "invalidStreetAddress");
    } else {
        removeMarkFieldError(streetAddressField);
    }

    return valid;
}


/**
 * Validates all settings fields, normalizes values, locks fields back to read-only,
 * hides the address edit section, and hides the save button if all checks pass
 */
function saveChanges() {
    attemptedSave = true;
    let readyToSave = true;

    const isEditingProfile = !fullNameField.hasAttribute("readonly") || !phoneNumberField.hasAttribute("readonly");
    const isEditingBilling = !hstNumberField.hasAttribute("readonly") || !hourlyRateField.hasAttribute("readonly");
    const isEditingAddress = addressEditSection.classList.contains("open");
    const isUpdatingAddress = isEditingAddress && hasAddressEditInput();

    // validate billing fields only if billing section is unlocked
    if (isEditingBilling) {
        if (hourlyRateField.value.trim() === "") {
            readyToSave = false;
            hourlyRateField.focus();
            markFieldError(hourlyRateField, "required");
        } else if (!Validator.isHourlyRateValid(hourlyRateField.value)) {
            readyToSave = false;
            hourlyRateField.focus();
            markFieldError(hourlyRateField, "invalidHourlyRate");
        }

        if (hstNumberField.value.trim() === "") {
            readyToSave = false;
            hstNumberField.focus();
            markFieldError(hstNumberField, "required");
        } else if (!Validator.isHSTValid(hstNumberField.value)) {
            readyToSave = false;
            hstNumberField.focus();
            markFieldError(hstNumberField, "invalidHstNumber");
        }
    }

    // validate address fields only if user entered something in the open address editor
    if (isUpdatingAddress && !areAddressFieldsValid()) {
        readyToSave = false;
    }

    // validate profile fields only if profile section is unlocked
    if (isEditingProfile) {
        if (!isUpdatingAddress && homeAddressField.value.trim() === "") {
            readyToSave = false;
            markFieldError(homeAddressField, "required");
        }

        if (phoneNumberField.value.trim() === "") {
            readyToSave = false;
            phoneNumberField.focus();
            markFieldError(phoneNumberField, "required");
        } else if (!Validator.isPhoneNumberValid(phoneNumberField.value)) {
            readyToSave = false;
            phoneNumberField.focus();
            markFieldError(phoneNumberField, "invalidPhoneNumber");
        }

        if (fullNameField.value.trim() === "") {
            readyToSave = false;
            fullNameField.focus();
            markFieldError(fullNameField, "required");
        } else if (!Validator.isFullNameValid(fullNameField.value)) {
            readyToSave = false;
            fullNameField.focus();
            markFieldError(fullNameField, "invalidFullName");
        }
    }

    if (!readyToSave) return;

    // keep existing session values for sections that were not edited
    const currentSettings = SessionManager.getUserSettings() || {};

    // build normalized settings object
    const hstClean = isEditingBilling ? Formatter.getHSTNumber(hstNumberField.value) : (currentSettings.hst_number || "");

    const updatedSettings = {
        "username": currentSettings.username || "",
        "full_name": isEditingProfile ? Formatter.toTitleCase(fullNameField.value) : (currentSettings.full_name || ""),
        "phone_number": isEditingProfile ? Formatter.getPhoneNumber(phoneNumberField.value) : (currentSettings.phone_number || ""),
        "home_address": isUpdatingAddress
            ? Formatter.getHomeAddress(streetAddressField.value,
                addressLine2Field.value,
                cityField.value,
                provinceField.value.toUpperCase(),
                postalCodeField.value)
            : (currentSettings.home_address || homeAddressField.value.trim().replace("\n", "|")),
        "hst_number": hstClean,
        "hourly_rate": isEditingBilling ? parseFloat(hourlyRateField.value) : currentSettings.hourly_rate
    };

    // TODO update cached settings in session storage (send updatedSettings to server and call setUserSettings() after server confirmation)
    SessionManager.setUserSettings(updatedSettings);

    // update displayed values on the page
    fullNameField.value = updatedSettings["full_name"];
    phoneNumberField.value = updatedSettings["phone_number"];
    hstNumberField.value = hstClean.length > 9 ? hstClean.slice(0, 9) + " " + hstClean.slice(9) : hstClean;
    hourlyRateField.value = typeof updatedSettings["hourly_rate"] === "number" ? updatedSettings["hourly_rate"].toFixed(2) : "";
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
}