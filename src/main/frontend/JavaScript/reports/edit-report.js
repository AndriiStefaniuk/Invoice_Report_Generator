import { SessionManager } from "../session/session-manager.js";
import { translations } from "./edit-report-theme-language.js";
import { editReportErrorMessages } from "./edit-report-error-messages.js";
import { Validator } from "../validation/validator.js";
import { Formatter } from "../validation/formatter.js";

const backToReportsButton = document.getElementById("backToReportsBtn");
const periodStartDateField = document.getElementById("reportPeriodStartDate");
const periodEndDateField = document.getElementById("reportPeriodEndDate");
const weekOneRangeField = document.getElementById("week1DateRange");
const weekTwoRangeField = document.getElementById("week2DateRange");
const addSiteButton = document.getElementById("addSiteBtn");
const siteEditorList = document.getElementById("siteAddressesEditorList");
const weekOneHoursField = document.getElementById("week1HoursInput");
const weekTwoHoursField = document.getElementById("week2HoursInput");
const saveReportButton = document.getElementById("saveReportBtn");
const cancelEditButton = document.getElementById("cancelEditBtn");
const editReportForm = document.getElementById("editReportForm");

let originalReport = null;
let sitesList = [];

// Initialize immediately if DOM is already parsed, otherwise wait for DOMContentLoaded
document.addEventListener("DOMContentLoaded", initializePage);


/**
 * Runs initial setup, loads the editing report from SessionManager, and binds listeners
 */
function initializePage() {
    originalReport = SessionManager.getEditingReport();
    if (!originalReport) {
        window.location.href = "previous_reports.html";
        return;
    }

    loadReportIntoForm(originalReport);
    addEventListeners();
    addDecimalFieldListener(weekOneHoursField);
    addDecimalFieldListener(weekTwoHoursField);
}


/**
 * Populates the form fields and working sitesList from the stored report object
 * @param {Object} report Report object from SessionManager.getEditingReport()
 */
function loadReportIntoForm(report) {
    sitesList = [];
    const rawSites = Array.isArray(report.sites) ? report.sites : [];

    for (let i = 0; i < rawSites.length; i++) {
        const site = rawSites[i];
        const workItems = Array.isArray(site.work_done) ? site.work_done.slice() : [];
        sitesList.push({
            address: typeof site.site_address === "string" ? site.site_address : "",
            workDone: workItems
        });
    }

    weekOneHoursField.value = report.first_week_hours !== undefined && report.first_week_hours !== null
        ? String(report.first_week_hours) : "";

    weekTwoHoursField.value = report.second_week_hours !== undefined && report.second_week_hours !== null
        ? String(report.second_week_hours) : "";

    renderDateRanges();
    renderSites();
}


/**
 * Binds click, input, and keyboard listeners to form controls
 */
function addEventListeners() {
    // prevent accidental Enter-key form submission
    editReportForm.addEventListener("submit", (event) => {
        event.preventDefault();
    });

    backToReportsButton.addEventListener("click", (event) => {
        event.preventDefault();
        cancelEdit();
    });

    cancelEditButton.addEventListener("click", cancelEdit);
    saveReportButton.addEventListener("click", saveChanges);

    addSiteButton.addEventListener("click", () => {
        sitesList.push({
            address: "",
            workDone: [""]
        });
        renderSites();
    });

    // re-render localized read-only date ranges when language changes
    document.querySelectorAll(".lang-btn").forEach((button) => {
        button.addEventListener("click", () => {
            const nextLang = button.dataset.lang;
            renderDateRanges(nextLang);
            refreshFormErrorLanguage(nextLang);
        });
    });


    editReportForm.addEventListener("keydown", (event) => {
        if (event.key !== "Enter" && event.key !== "Return") {
            return;
        }

        if (!(event.target instanceof HTMLInputElement)) {
            return;
        }

        event.preventDefault();
        const inputFields = getEditableInputs();
        const currentIndex = inputFields.indexOf(event.target);

        if (currentIndex === -1) {
            return;
        }

        if (currentIndex + 1 < inputFields.length) {
            inputFields[currentIndex + 1].focus();
        } else {
            saveChanges();
        }
    });

    // events for dynamically created site and work done inputs/buttons
    siteEditorList.addEventListener("input", (event) => {
        const role = event.target.getAttribute("data-role");
        const siteIndex = Number(event.target.getAttribute("data-site-index"));

        if (role === "site-address") {
            sitesList[siteIndex].address = event.target.value;
            clearFormError();
        } else if (role === "work-item") {
            const workIndex = Number(event.target.getAttribute("data-work-index"));
            sitesList[siteIndex].workDone[workIndex] = event.target.value;
            clearFormError();
        }
    });

    siteEditorList.addEventListener("click", (event) => {
        const target = event.target.closest("[data-action]");
        if (!target) {
            return;
        }

        const action = target.getAttribute("data-action");
        const siteIndex = Number(target.getAttribute("data-site-index"));

        if (action === "remove-site") {
            sitesList.splice(siteIndex, 1);
            clearFormError();
            renderSites();
        } else if (action === "add-work") {
            sitesList[siteIndex].workDone.push("");
            clearFormError();
            renderSites();
        } else if (action === "remove-work") {
            const workIndex = Number(target.getAttribute("data-work-index"));
            sitesList[siteIndex].workDone.splice(workIndex, 1);
            clearFormError();
            renderSites();
        }
    });
}


/**
 * Blocks invalid characters and more than two decimal places on numeric text inputs
 * @param {HTMLInputElement} field Input element to set the listener to
 */
function addDecimalFieldListener(field) {
    field.addEventListener("beforeinput", (event) => {
        if (!event.data) {
            return;
        }

        let start = field.selectionStart;
        let end = field.selectionEnd;

        if (start === null || start === undefined) {
            start = field.value.length;
        }
        if (end === null || end === undefined) {
            end = field.value.length;
        }

        const nextValue = field.value.slice(0, start) + event.data + field.value.slice(end);
        if (!/^\d*(\.\d{0,2})?$/.test(nextValue)) {
            event.preventDefault();
        }
    });

    // cleanup for pasted text
    field.addEventListener("input", () => {
        const cleaned = field.value.replace(/[^0-9.]/g, "");
        const match = cleaned.match(/^\d*(\.\d{0,2})?/);

        if (match && field.value !== match[0]) {
            field.value = match[0];
        }
        clearFormError();
    });
}


/**
 * Renders the read-only two-week period range and Week 1 / Week 2 labels
 * @param {string} language Active language code (defaults to currently pressed button)
 */
function renderDateRanges(language = getSelectedLanguage()) {
    if (!originalReport) return;

    const monthsDict = translations[language]?.months || translations.en.months;

    periodStartDateField.textContent = Formatter.formatIsoToDisplayDate(
        monthsDict, originalReport.period_start_date, language);

    periodEndDateField.textContent = Formatter.formatIsoToDisplayDate(
        monthsDict, originalReport.period_end_date, language);

    weekOneRangeField.textContent = Formatter.getFirstWeekRange(
        monthsDict, originalReport.period_start_date, language);

    weekTwoRangeField.textContent = Formatter.getSecondWeekRange(
        monthsDict, originalReport.period_start_date, language);
}


/**
 * Rebuilds the editable site blocks and nested work-done rows inside siteEditorList
 */
function renderSites() {
    siteEditorList.replaceChildren();

    const lang = getSelectedLanguage();
    const dict = translations[lang] || translations.en;

    for (let i = 0; i < sitesList.length; i++) {
        const site = sitesList[i];

        const siteBlock = createElement("div", "site-editor-block");

        // Site address row
        const addressRow = createElement("div", "site-address-row");
        const addressInput = document.createElement("input");
        addressInput.type = "text";
        addressInput.className = "text-input";
        addressInput.placeholder = dict.siteAddressPlaceholder;
        addressInput.setAttribute("data-translate-placeholder", "siteAddressPlaceholder");
        addressInput.value = site.address;
        addressInput.setAttribute("data-role", "site-address");
        addressInput.setAttribute("data-site-index", i);

        const removeSiteButton = createElement("button", "btn-remove", "\u00D7");
        removeSiteButton.type = "button";
        removeSiteButton.setAttribute("data-action", "remove-site");
        removeSiteButton.setAttribute("data-site-index", i);
        removeSiteButton.setAttribute("aria-label", dict.removeSiteAria);
        removeSiteButton.setAttribute("data-translate-aria-label", "removeSiteAria");

        addressRow.appendChild(addressInput);
        addressRow.appendChild(removeSiteButton);
        siteBlock.appendChild(addressRow);

        // Work-done rows
        const workList = createElement("div", "work-done-list");
        for (let j = 0; j < site.workDone.length; j++) {
            const workRow = createElement("div", "work-done-row");

            const workInput = document.createElement("input");
            workInput.type = "text";
            workInput.className = "text-input";
            workInput.placeholder = dict.workItemPlaceholder;
            workInput.setAttribute("data-translate-placeholder", "workItemPlaceholder");
            workInput.value = site.workDone[j];
            workInput.setAttribute("data-role", "work-item");
            workInput.setAttribute("data-site-index", i);
            workInput.setAttribute("data-work-index", j);

            const removeWorkButton = createElement("button", "btn-remove", "\u00D7");
            removeWorkButton.type = "button";
            removeWorkButton.setAttribute("data-action", "remove-work");
            removeWorkButton.setAttribute("data-site-index", i);
            removeWorkButton.setAttribute("data-work-index", j);
            removeWorkButton.setAttribute("aria-label", dict.removeWorkAria);
            removeWorkButton.setAttribute("data-translate-aria-label", "removeWorkAria");

            workRow.appendChild(workInput);
            workRow.appendChild(removeWorkButton);
            workList.appendChild(workRow);
        }

        const addWorkButton = createElement("button", "btn-small", dict.btnAddWork);
        addWorkButton.type = "button";
        addWorkButton.setAttribute("data-translate", "btnAddWork");
        addWorkButton.setAttribute("data-action", "add-work");
        addWorkButton.setAttribute("data-site-index", i);
        workList.appendChild(addWorkButton);

        siteBlock.appendChild(workList);
        siteEditorList.appendChild(siteBlock);
    }
}


/**
 * Builds a normalized list of sites with trimmed strings and empty work items removed
 * @returns {Array<{ address: string, workDone: string[] }>}
 */
function getCleanedSites() {
    const cleaned = [];

    for (let i = 0; i < sitesList.length; i++) {
        const site = sitesList[i];
        const cleanedWork = [];

        for (let j = 0; j < site.workDone.length; j++) {
            const trimmedWork = site.workDone[j].trim();
            if (trimmedWork !== "") {
                cleanedWork.push(trimmedWork);
            }
        }

        cleaned.push({
            address: site.address.trim(),
            workDone: cleanedWork
        });
    }

    return cleaned;
}


/**
 * Checks whether any editable field differs from the original report loaded from SessionManager
 * @param {Array<{ address: string, workDone: string[] }>} cleanedSites
 * @returns {boolean} True if at least one change was made, false otherwise
 */
function hasChanges(cleanedSites) {
    const currentWeek1 = parseFloat(weekOneHoursField.value.trim());
    const currentWeek2 = parseFloat(weekTwoHoursField.value.trim());

    if (currentWeek1 !== Number(originalReport.first_week_hours)) return true;
    if (currentWeek2 !== Number(originalReport.second_week_hours)) return true;

    const origSites = Array.isArray(originalReport.sites) ? originalReport.sites : [];
    if (cleanedSites.length !== origSites.length) return true;

    for (let i = 0; i < cleanedSites.length; i++) {
        const origSite = origSites[i];
        if (cleanedSites[i].address !== (origSite.site_address || "").trim()) return true;

        const origWork = Array.isArray(origSite.work_done) ? origSite.work_done : [];
        if (cleanedSites[i].workDone.length !== origWork.length) return true;

        for (let j = 0; j < cleanedSites[i].workDone.length; j++) {
            if (cleanedSites[i].workDone[j] !== (origWork[j] || "").trim()) return true;
        }
    }
    return false;
}


/**
 * Validates all editable fields and displays an error message if invalid
 * @param {Array<{ address: string, workDone: string[] }>} cleanedSites
 * @returns {boolean} True if all fields are valid, false otherwise
 */
function validateForm(cleanedSites) {
    if (cleanedSites.length === 0) {
        showFormError("errorNoSites");
        return false;
    }

    for (let i = 0; i < cleanedSites.length; i++) {
        if (cleanedSites[i].address === "") {
            showFormError("errorEmptySiteAddress");
            return false;
        }
        if (cleanedSites[i].workDone.length === 0) {
            showFormError("errorSiteNeedsWork");
            return false;
        }
    }

    if (!Validator.isWeeklyHoursValid(weekOneHoursField.value)) {
        weekOneHoursField.focus();
        showFormError("errorInvalidWeekOneHours");
        return false;
    }

    if (!Validator.isWeeklyHoursValid(weekTwoHoursField.value)) {
        weekTwoHoursField.focus();
        showFormError("errorInvalidWeekTwoHours");
        return false;
    }

    return true;
}

/**
 * Updates the text of an active error message when the user switches languages
 * @param {string} language Active language code
 */
function refreshFormErrorLanguage(language) {
    const errorEl = document.getElementById("editFormError");
    if (!errorEl) return;

    const errorKey = errorEl.getAttribute("data-error-key");
    if (!errorKey) return;

    const errorDict = editReportErrorMessages[language] || editReportErrorMessages.en;
    errorEl.textContent = errorDict[errorKey] || "";
}


/**
 * Discards changes, removes the editing report from sessionStorage, and returns to past reports page
 */
function cancelEdit() {
    SessionManager.clearEditingReport();
    window.location.href = "previous_reports.html";
}


/**
 * Validates and builds the updated report payload
 * If no changes were made, clears the editing report and redirects back
 * If changes were made, prepares the payload, clears past_reports and editing_report,
 * and redirects to past reports page
 */
function saveChanges() {
    clearFormError();
    const cleanedSites = getCleanedSites();

    if (!hasChanges(cleanedSites)) {
        SessionManager.clearEditingReport();
        window.location.href = "previous_reports.html";
        return;
    }

    if (!validateForm(cleanedSites)) {
        return;
    }

    const token = localStorage.getItem("token") || "";
    const payload = {
        "token": token,
        "report_data": Formatter.formatReportData(
            cleanedSites,
            originalReport.period_start_date,
            weekOneHoursField.value,
            weekTwoHoursField.value
        )
    };

    // TODO: Send updated report payload to the server

    // delete all cached reports and the currently editing report from sessionStorage
    SessionManager.clearPastReports();
    SessionManager.clearEditingReport();

    window.location.href = "previous_reports.html";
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
 * Displays an error message above the Save/Cancel buttons
 * @param {string} errorKey Key from editReportErrorMessages
 */
function showFormError(errorKey) {
    let errorEl = document.getElementById("editFormError");
    if (!errorEl) {
        errorEl = createElement("div");
        errorEl.id = "editFormError";
        errorEl.style.color = "#d93025";
        errorEl.style.fontSize = "13px";
        errorEl.style.fontWeight = "600";
        errorEl.style.textAlign = "center";

        const actionsGroup = saveReportButton.parentElement;
        actionsGroup.parentElement.insertBefore(errorEl, actionsGroup);
    }

    const language = getSelectedLanguage();
    const errorDict = editReportErrorMessages[language] || editReportErrorMessages.en;
    errorEl.setAttribute("data-error-key", errorKey);
    errorEl.textContent = errorDict[errorKey] || "";
}


/**
 * Clears the form-level error message if present
 */
function clearFormError() {
    const errorEl = document.getElementById("editFormError");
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

/**
 * Returns all editable input elements in DOM order, ending with the weekly hours fields
 * @returns {HTMLInputElement[]}
 */
function getEditableInputs() {
    const dynamicInputs = Array.from(
        siteEditorList.querySelectorAll('input[data-role="site-address"], input[data-role="work-item"]')
    );
    dynamicInputs.push(weekOneHoursField, weekTwoHoursField);
    return dynamicInputs;
}