import { translations } from "./create-report-theme-language.js";

const reportStartDateField = document.getElementById("reportStartDate");
const periodRangeDisplay = document.getElementById("periodRange");
const siteAddressField = document.getElementById("siteAddressInput");
const addSiteButton = document.getElementById("btnAddSite");
const sitesListContainer = document.getElementById("sitesList");
const noSitesText = document.getElementById("noSitesText");
const weekOneHoursField = document.getElementById("weekOneHoursInput");
const weekTwoHoursField = document.getElementById("weekTwoHoursInput");
const generateReportButton = document.getElementById("generateReportButton");
const formMessageLabel = document.getElementById("formMessage");
const reportSavedPopup = document.getElementById("reportSavedPopup");
const goToMainButton = document.getElementById("btnGoToMain");
const addAnotherReportButton = document.getElementById("btnAddAnotherReport");
const siteSuggestionsList = document.getElementById("siteSuggestions");

const SAVED_SITES_KEY = "saved_report_sites";
const SAVED_WORK_KEY = "saved_report_work";

let savedSites = [];
let savedWorkItems = [];


// SVG icon for the red map pin shown beside each site address
const MAP_PIN_SVG =
    '<svg class="pin-icon" viewBox="0 0 24 32" aria-hidden="true">' +
    '<path fill="currentColor" d="M12 0C5.4 0 0 5.4 0 12c0 8.6 10.3 18.6 11 19.3.5.5 1.5.5 2 0C13.7 30.6 24 20.6 24 12 24 5.4 18.6 0 12 0z"/>' +
    '<circle cx="12" cy="12" r="4.5" fill="#fff"/></svg>';

// List of sites added by the user.
// Each item has the shape: { address: string, workDone: string[], draftWork: string }
let sitesList = [];
let attemptedGenerate = false;

// Initialize immediately if DOM is already parsed (e.g., with type="module"),
// otherwise wait for DOMContentLoaded.
if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initializePage);
} else {
    initializePage();
}


/**
 * Runs initial setup and binds all page event listeners
 */
function initializePage() {
    loadHistoryFromStorage();
    initializeDefaultDate();
    addEventListeners();
    addHoursFieldListener(weekOneHoursField);
    addHoursFieldListener(weekTwoHoursField);
    addGenerateButtonListener();
    addSuccessModalListeners();
    renderSites();
}


/**
 * Sets the default report start date to (today - 14 days) and updates the displayed two-week range
 */
function initializeDefaultDate() {
    const defaultDate = new Date();
    defaultDate.setDate(defaultDate.getDate() - 14);
    reportStartDateField.value = formatDateToIso(defaultDate);
    updatePeriodRangeDisplay();
}


/**
 * Binds click, input, and keyboard listeners to the form controls and dynamic site list
 */
function addEventListeners() {
    addSiteButton.addEventListener("click", () => {
        addSite(siteAddressField.value);
    });

    weekOneHoursField.addEventListener("keydown", (event) => {
        if (event.key === "Enter" || event.key === "Return") {
            event.preventDefault();
            weekTwoHoursField.focus();
        }
    });

    weekTwoHoursField.addEventListener("keydown", (event) => {
        if (event.key === "Enter" || event.key === "Return") {
            event.preventDefault();
            generateReport();
        }
    });

    siteAddressField.addEventListener("keydown", (event) => {
        if (event.key === "Enter" || event.key === "Return") {
            event.preventDefault();
            addSite(event.target.value);
        }
    });

    reportStartDateField.addEventListener("change", () => {
        updatePeriodRangeDisplay();
        clearFormMessage();
    });

    reportStartDateField.addEventListener("input", () => {
        updatePeriodRangeDisplay();
        clearFormMessage();
    });

    sitesListContainer.addEventListener("keydown", (event) => {
        if (event.key === "Enter" && event.target.getAttribute("data-role") === "work-input") {
            event.preventDefault();
            const siteIndex = Number(event.target.getAttribute("data-site-index"));
            addWorkItem(siteIndex);
        }
    });

    siteAddressField.addEventListener("focus", () => {
        hideAllDropdowns();
        renderSuggestionsDropdown(siteSuggestionsList, savedSites, siteAddressField.value, "site");
    });

    siteAddressField.addEventListener("input", () => {
        clearFormMessage();
        renderSuggestionsDropdown(siteSuggestionsList, savedSites, siteAddressField.value, "site");
    });

    siteSuggestionsList.addEventListener("mousedown", (event) => {
        // Prevent input blur before click registers
        event.preventDefault();
    });

    siteSuggestionsList.addEventListener("click", (event) => {
        const target = event.target.closest("[data-action]");
        if (!target) {
            return;
        }

        const action = target.getAttribute("data-action");
        const value = target.getAttribute("data-value");

        if (action === "select-suggestion") {
            siteAddressField.value = value;
            siteSuggestionsList.hidden = true;
            siteAddressField.focus();
        } else if (action === "delete-suggestion") {
            removeValueFromList(savedSites, value);
            renderSuggestionsDropdown(siteSuggestionsList, savedSites, siteAddressField.value, "site");
        }
    });

    sitesListContainer.addEventListener("focusin", (event) => {
        if (event.target.getAttribute("data-role") === "work-input") {
            const siteIndex = Number(event.target.getAttribute("data-site-index"));
            const dropdown = sitesListContainer.querySelector(
                'ul[data-role="work-suggestions"][data-site-index="' + siteIndex + '"]'
            );
            hideAllDropdowns();
            renderSuggestionsDropdown(dropdown, savedWorkItems, event.target.value, "work", siteIndex);
        }
    });

    sitesListContainer.addEventListener("mousedown", (event) => {
        if (event.target.closest(".suggestions-dropdown")) {
            event.preventDefault();
        }
    });

    sitesListContainer.addEventListener("click", (event) => {
        const target = event.target.closest("[data-action]");
        if (!target) {
            return;
        }

        const action = target.getAttribute("data-action");
        const siteIndex = Number(target.getAttribute("data-site-index"));

        if (action === "remove-site") {
            removeSite(siteIndex);
        } else if (action === "remove-work") {
            const workIndex = Number(target.getAttribute("data-work-index"));
            removeWorkItem(siteIndex, workIndex);
        } else if (action === "add-work") {
            addWorkItem(siteIndex);
        } else if (action === "select-suggestion") {
            const value = target.getAttribute("data-value");
            sitesList[siteIndex].draftWork = value;
            const input = sitesListContainer.querySelector(
                'input[data-role="work-input"][data-site-index="' + siteIndex + '"]'
            );
            const dropdown = sitesListContainer.querySelector(
                'ul[data-role="work-suggestions"][data-site-index="' + siteIndex + '"]'
            );
            if (input) {
                input.value = value;
                input.focus();
            }
            if (dropdown) {
                dropdown.hidden = true;
            }
        } else if (action === "delete-suggestion") {
            const value = target.getAttribute("data-value");
            removeValueFromList(savedWorkItems, value);
            const input = sitesListContainer.querySelector(
                'input[data-role="work-input"][data-site-index="' + siteIndex + '"]'
            );
            const dropdown = sitesListContainer.querySelector(
                'ul[data-role="work-suggestions"][data-site-index="' + siteIndex + '"]'
            );
            renderSuggestionsDropdown(dropdown, savedWorkItems, input ? input.value : "", "work", siteIndex);
        }
    });

    sitesListContainer.addEventListener("input", (event) => {
        if (event.target.getAttribute("data-role") === "work-input") {
            const siteIndex = Number(event.target.getAttribute("data-site-index"));
            sitesList[siteIndex].draftWork = event.target.value;
            clearFormMessage();
            const dropdown = sitesListContainer.querySelector(
                'ul[data-role="work-suggestions"][data-site-index="' + siteIndex + '"]'
            );
            renderSuggestionsDropdown(dropdown, savedWorkItems, event.target.value, "work", siteIndex);
        }
    });

    document.addEventListener("click", (event) => {
        if (!event.target.closest(".autocomplete-wrapper")) {
            hideAllDropdowns();
        }
    });
}


/**
 * Prevents invalid input on a weekly hours field by checking the "input" event.
 * Blocks non-numeric characters and blocks more than two decimal places.
 * Stops mouse wheel scrolling from accidentally changing the number.
 * @param {HTMLInputElement} hoursField The hours input element to attach listeners to
 */
function addHoursFieldListener(hoursField) {
    hoursField.addEventListener("input", () => {
        const value = hoursField.value;
        const decimalIndex = value.indexOf(".");

        if (decimalIndex !== -1) {
            const integerPart = value.slice(0, decimalIndex);
            const decimalPart = value.slice(decimalIndex + 1).replace(/\./g, "");
            if (decimalPart.length > 2) {
                hoursField.value = integerPart + "." + decimalPart.slice(0, 2);
            }
        }
        clearFormMessage();
    });

    hoursField.addEventListener("wheel", () => {
        hoursField.blur();
    });
}


/**
 * Binds click event on the generate report button to validate and build the JSON payload
 */
function addGenerateButtonListener() {
    generateReportButton.addEventListener("click", () => {
        generateReport();
    });
}


/**
 * Makes the "Go to Main Page" and "Add Another Report" buttons work
 * in the pop-up when report is saved.
 */
function addSuccessModalListeners() {
    goToMainButton.addEventListener("click", () => {
        window.location.href = "main.html";
    });

    addAnotherReportButton.addEventListener("click", () => {
        window.location.reload();
    });
}


/**
 * Displays the centered success modal after a report is saved and focuses the primary action.
 */
function showSuccessModal() {
    reportSavedPopup.hidden = false;
    goToMainButton.focus();
}


/**
 * Converts a Date object into ISO string format "YYYY-MM-DD" using local time
 * @param {Date} date Date object to format
 * @returns {string} Date formatted as YYYY-MM-DD
 */
function formatDateToIso(date) {
    const year = date.getFullYear();
    // turn the zero indexed month into 2 digit month representation
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");
    return year + "-" + month + "-" + day;
}


/**
 * Parses a "YYYY-MM-DD" string into a local Date object
 * @param {string} dateString Raw value from the date input
 * @returns {Date|null} Parsed Date object, or null if invalid
 */
function parseIsoDate(dateString) {
    if (!dateString || typeof dateString !== "string") {
        return null;
    }

    const parts = dateString.split("-");
    if (parts.length !== 3) {
        return null;
    }

    const year = Number(parts[0]);
    const month = Number(parts[1]);
    const day = Number(parts[2]);

    if (Number.isNaN(year) || Number.isNaN(month) || Number.isNaN(day)) {
        return null;
    }

    return new Date(year, month - 1, day);
}


/**
 * Calculates the Monday of the selected week and the Sunday two weeks ahead,
 * displays the covered period inside the period summary box.
 */
function updatePeriodRangeDisplay() {
    const selectedDate = parseIsoDate(reportStartDateField.value);
    if (!selectedDate) {
        periodRangeDisplay.textContent = "-";
        return;
    }

    // JavaScript getDay(): Sunday = 0, Monday = 1 ... Saturday = 6
    // Convert so Monday = 0, Sunday = 6
    const offsetFromMonday = (selectedDate.getDay() + 6) % 7;
    const periodMonday = new Date(
        selectedDate.getFullYear(),
        selectedDate.getMonth(),
        selectedDate.getDate() - offsetFromMonday
    );
    const periodSunday = new Date(
        periodMonday.getFullYear(),
        periodMonday.getMonth(),
        periodMonday.getDate() + 13
    );

    const language = document.documentElement.lang || "en";
    const dateFormatOptions = {
        weekday: "short",
        day: "numeric",
        month: "short",
        year: "numeric"
    };

    const mondayText = periodMonday.toLocaleDateString(language, dateFormatOptions);
    const sundayText = periodSunday.toLocaleDateString(language, dateFormatOptions);
    periodRangeDisplay.textContent = mondayText + " \u2013 " + sundayText;
}


/**
 * Displays an error message at the bottom of the form
 * @param {string} errorKey Translation key from translations
 */
function showFormError(errorKey) {
    formMessageLabel.setAttribute("data-error-key", errorKey);
    formMessageLabel.textContent = getTranslation(errorKey);
    formMessageLabel.className = "form-message error";
}


/**
 * Clears the form-level error message (at the bottom of the form)
 */
function clearFormMessage() {
    formMessageLabel.removeAttribute("data-error-key");
    formMessageLabel.textContent = "";
    formMessageLabel.className = "form-message";
}

/**
 * Looks up a translation string by key for the current document language
 * Defaults to English if the language or key is missing
 * @param {string} key Translation key from translations
 * @returns {string} Localized string
 */
function getTranslation(key) {
    const lang = document.documentElement.lang || "en";
    const langDict = translations[lang] || translations.en;
    return langDict[key] || translations.en[key] || key;
}

/**
 * Creates a DOM element with optional class name and text content.
 * @param {string} tagName HTML tag name (e.g., "div", "button")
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
 * Rebuilds the list of site cards and their nested work items inside sitesListContainer
 * @param {number|null} focusSiteIndex Optional index of the site whose work input should be focused
 */
function renderSites(focusSiteIndex = null) {
    sitesListContainer.replaceChildren();

    if (sitesList.length === 0) {
        noSitesText.hidden = false;
        return;
    } else {
        noSitesText.hidden = true;
    }

    for (let i = 0; i < sitesList.length; i++) {
        const site = sitesList[i];
        const card = createElement("div", "site-card");

        if (attemptedGenerate && site.workDone.length === 0) {
            card.classList.add("has-error");
        }

        // Site header: red map pin, address, remove button beside it
        const header = createElement("div", "site-header");
        header.insertAdjacentHTML("beforeend", MAP_PIN_SVG);
        header.appendChild(createElement("div", "site-address", site.address));

        const removeSiteButton = createElement("button", "remove-btn", "\u00D7");
        removeSiteButton.type = "button";
        removeSiteButton.setAttribute("data-action", "remove-site");
        removeSiteButton.setAttribute("data-site-index", i);
        removeSiteButton.setAttribute("aria-label", getTranslation("removeSiteAria") + ": " + site.address);
        header.appendChild(removeSiteButton);
        card.appendChild(header);

        // work items list inside this site
        if (site.workDone.length === 0) {
            card.appendChild(createElement("p", "no-work", getTranslation("noWorkText")));
        } else {
            const workUl = createElement("ul", "work-list");
            for (let j = 0; j < site.workDone.length; j++) {
                const taskText = site.workDone[j];
                const workLi = createElement("li");
                workLi.appendChild(createElement("span", "work-text", taskText));

                const removeWorkButton = createElement("button", "remove-btn small", "\u00D7");
                removeWorkButton.type = "button";
                removeWorkButton.setAttribute("data-action", "remove-work");
                removeWorkButton.setAttribute("data-site-index", i);
                removeWorkButton.setAttribute("data-work-index", j);
                removeWorkButton.setAttribute("aria-label", getTranslation("removeWorkAria") + ": " + taskText);

                workLi.appendChild(removeWorkButton);
                workUl.appendChild(workLi);
            }
            card.appendChild(workUl);
        }

        // input row for adding a new work item to this site
        const workFieldset = createElement("fieldset", "custom-fieldset work-fieldset");
        workFieldset.appendChild(createElement("legend", "", getTranslation("legendWorkDone")));

        const inputRow = createElement("div", "input-row");
        const workWrapper = createElement("div", "autocomplete-wrapper");

        const workInput = document.createElement("input");
        workInput.type = "text";
        workInput.autocomplete = "off";
        workInput.placeholder = getTranslation("workDonePlaceholder");
        workInput.value = site.draftWork;
        workInput.setAttribute("data-role", "work-input");
        workInput.setAttribute("data-site-index", i);

        const workDropdown = createElement("ul", "suggestions-dropdown");
        workDropdown.setAttribute("data-role", "work-suggestions");
        workDropdown.setAttribute("data-site-index", i);
        workDropdown.hidden = true;

        workWrapper.appendChild(workInput);
        workWrapper.appendChild(workDropdown);

        const addWorkButton = createElement("button", "btn-add", getTranslation("btnAddWork"));
        addWorkButton.type = "button";
        addWorkButton.setAttribute("data-action", "add-work");
        addWorkButton.setAttribute("data-site-index", i);

        inputRow.appendChild(workWrapper);
        inputRow.appendChild(addWorkButton);
        workFieldset.appendChild(inputRow);
        card.appendChild(workFieldset);

        sitesListContainer.appendChild(card);
    }

    if (focusSiteIndex !== null) {
        const targetInput = sitesListContainer.querySelector(
            'input[data-role="work-input"][data-site-index="' + focusSiteIndex + '"]'
        );
        if (targetInput) {
            targetInput.focus();
        }
    }
}


/**
 * Loads saved site addresses and work items from localStorage into working arrays
 */
function loadHistoryFromStorage() {
    try {
        const rawSites = localStorage.getItem(SAVED_SITES_KEY);
        const parsedSites = rawSites ? JSON.parse(rawSites) : [];
        savedSites = Array.isArray(parsedSites) ? parsedSites : [];
    } catch (error) {
        savedSites = [];
    }

    try {
        const rawWork = localStorage.getItem(SAVED_WORK_KEY);
        const parsedWork = rawWork ? JSON.parse(rawWork) : [];
        savedWorkItems = Array.isArray(parsedWork) ? parsedWork : [];
    } catch (error) {
        savedWorkItems = [];
    }
}


/**
 * Adds a value into a working array if it does not already exist ignoring cases
 * @param {string[]} list  array to update
 * @param {string} rawValue candidate string to add
 */
function addUniqueValue(list, rawValue) {
    if (!rawValue || typeof rawValue !== "string") {
        return;
    }

    const trimmed = rawValue.trim();
    if (trimmed === "") {
        return;
    }

    for (let i = 0; i < list.length; i++) {
        if (list[i].toLowerCase() === trimmed.toLowerCase()) {
            return;
        }
    }

    list.push(trimmed);
}


/**
 * Removes a value from a working array, ignores cases
 * Does not write to localStorage
 * @param {string[]} list target array
 * @param {string} valueToRemove value to delete from the list
 */
function removeValueFromList(list, valueToRemove) {
    const target = valueToRemove.toLowerCase();
    for (let i = list.length - 1; i >= 0; i--) {
        if (list[i].toLowerCase() === target) {
            list.splice(i, 1);
        }
    }
}


/**
 * Merges all sites and work items from the current report into the working arrays
 * and persists both arrays to localStorage.
 */
function saveHistoryToStorage() {
    for (let i = 0; i < sitesList.length; i++) {
        addUniqueValue(savedSites, sitesList[i].address);

        for (let j = 0; j < sitesList[i].workDone.length; j++) {
            addUniqueValue(savedWorkItems, sitesList[i].workDone[j]);
        }
    }

    localStorage.setItem(SAVED_SITES_KEY, JSON.stringify(savedSites));
    localStorage.setItem(SAVED_WORK_KEY, JSON.stringify(savedWorkItems));
}


/**
 * Hides the site suggestions dropdown and all work suggestion dropdowns
 */
function hideAllDropdowns() {
    siteSuggestionsList.hidden = true;
    const workDropdowns = sitesListContainer.querySelectorAll(".suggestions-dropdown");
    for (let i = 0; i < workDropdowns.length; i++) {
        workDropdowns[i].hidden = true;
    }
}

/**
 * Normalizes a string for flexible matching by turning to lower case it and stripping
 * all whitespace and punctuation characters
 * @param {string} value Raw string to normalize
 * @returns {string} Lowercase alphanumeric string without spaces or punctuation
 */
function normalizeForSearch(value) {
    if (!value || typeof value !== "string") {
        return "";
    }

    return value.toLowerCase().replace(/[\s\p{P}\p{S}]+/gu, "");
}

/**
 * Renders filtered autocomplete suggestions into a dropdown list.
 * Each row supports selecting the value or removing it via the cross button.
 * @param {HTMLUListElement} dropdownElement Target <ul> element
 * @param {string[]} sourceList Working list of saved values
 * @param {string} query Current input text to filter by
 * @param {string} suggestionType Either "site" or "work"
 * @param {number|null} siteIndex Site index when rendering a work dropdown
 */
function renderSuggestionsDropdown(dropdownElement, sourceList, query, suggestionType, siteIndex = null) {
    if (!dropdownElement) {
        return;
    }

    const normalizedQuery = normalizeForSearch(query);
    const matches = [];

    for (let i = 0; i < sourceList.length; i++) {
        if (
            normalizedQuery === "" ||
            normalizeForSearch(sourceList[i]).includes(normalizedQuery)
        ) {
            matches.push(sourceList[i]);
        }
    }

    dropdownElement.replaceChildren();

    if (matches.length === 0) {
        dropdownElement.hidden = true;
        return;
    }

    for (let i = 0; i < matches.length; i++) {
        const value = matches[i];
        const item = createElement("li");

        const textSpan = createElement("span", "suggestion-text", value);
        textSpan.setAttribute("data-action", "select-suggestion");
        textSpan.setAttribute("data-type", suggestionType);
        textSpan.setAttribute("data-value", value);
        if (siteIndex !== null) {
            textSpan.setAttribute("data-site-index", siteIndex);
        }

        const removeButton = createElement("button", "remove-btn small", "\u00D7");
        removeButton.type = "button";
        removeButton.setAttribute("data-action", "delete-suggestion");
        removeButton.setAttribute("data-type", suggestionType);
        removeButton.setAttribute("data-value", value);
        removeButton.setAttribute(
            "aria-label",
            getTranslation(suggestionType === "site" ? "removeSavedSiteAria" : "removeSavedWorkAria") + ": " + value
        );
        if (siteIndex !== null) {
            removeButton.setAttribute("data-site-index", siteIndex);
        }

        item.appendChild(textSpan);
        item.appendChild(removeButton);
        dropdownElement.appendChild(item);
    }

    dropdownElement.hidden = false;
}


/**
 * Adds a new site to sitesList and moves focus to that site's work-done input
 * If the site already exists, jumps focus to the existing site instead of duplicating it
 * @param {string} rawSiteValue Value entered in the site input field
 */
function addSite(rawSiteValue) {
    const address = (typeof rawSiteValue === "string" ? rawSiteValue : siteAddressField.value).trim();

    if (address === "") {
        showFormError("errorEmptySite");
        siteAddressField.focus();
        return;
    }

    for (let i = 0; i < sitesList.length; i++) {
        if (sitesList[i].address.toLowerCase() === address.toLowerCase()) {
            clearFormMessage();
            siteAddressField.value = "";
            renderSites(i);
            return;
        }
    }

    clearFormMessage();
    sitesList.push({
        address: address,
        workDone: [],
        draftWork: ""
    });
    siteAddressField.value = "";
    renderSites(sitesList.length - 1);
}


/**
 * Removes a site at the given index from sitesList
 * @param {number} siteIndex index of the site to remove
 */
function removeSite(siteIndex) {
    sitesList.splice(siteIndex, 1);
    clearFormMessage();
    renderSites();
}


/**
 * Adds the draft work text inside a site card into that site's workDone array.
 * If the work item already exists on the same site, ignores cases
 * consumes the input without adding a duplicate
 * @param {number} siteIndex Index of the site receiving the work item
 */
function addWorkItem(siteIndex) {
    const site = sitesList[siteIndex];
    const workText = site.draftWork.trim();

    if (workText === "") {
        return;
    }

    for (let i = 0; i < site.workDone.length; i++) {
        if (site.workDone[i].toLowerCase() === workText.toLowerCase()) {
            site.draftWork = "";
            clearFormMessage();
            renderSites(siteIndex);
            return;
        }
    }

    site.workDone.push(workText);
    site.draftWork = "";
    clearFormMessage();
    renderSites(siteIndex);
}


/**
 * Removes a specific work item from a site.
 * @param {number} siteIndex Index of the site
 * @param {number} workIndex Index of the work item to remove
 */
function removeWorkItem(siteIndex, workIndex) {
    sitesList[siteIndex].workDone.splice(workIndex, 1);
    clearFormMessage();
    renderSites();
}


/**
 * Returns true if the two-week period covering the given date has already ended
 * (Example, its Sunday end date is today or earlier).
 * @param {Date} selectedDate Date object representing the user's selected date
 * @returns {boolean} True if period end date is not in the future
 */
function isPeriodEnded(selectedDate) {
    if (!selectedDate) {
        return false;
    }

    const offsetFromMonday = (selectedDate.getDay() + 6) % 7;
    const periodMonday = new Date(
        selectedDate.getFullYear(),
        selectedDate.getMonth(),
        selectedDate.getDate() - offsetFromMonday
    );
    const periodSunday = new Date(
        periodMonday.getFullYear(),
        periodMonday.getMonth(),
        periodMonday.getDate() + 13
    );

    const today = new Date();
    today.setHours(0, 0, 0, 0);
    periodSunday.setHours(0, 0, 0, 0);

    return periodSunday <= today;
}

/**
 * Checks whether a weekly hours value is valid:
 *      non-empty string
 *      non-negative number
 *      at most two decimal places
 *      no more than 168 hours in a week
 * @param {string} hoursString  Raw value from the hours input field
 * @returns {boolean} True if valid, false otherwise
 */
function isWeeklyHoursValid(hoursString) {
    if (!hoursString || typeof hoursString !== "string") {
        return false;
    }

    const trimmed = hoursString.trim();
    const validHoursRegex = /^\d+(\.\d{1,2})?$/;
    if (!validHoursRegex.test(trimmed)) {
        return false;
    }

    const hoursValue = parseFloat(trimmed);
    if (hoursValue < 0 || hoursValue > 168) {
        return false;
    }

    return true;
}


/**
 * Returns true if all required fields in the report form are filled in.
 * @returns {boolean} True if date, at least one site with work, and both hours fields are filled
 */
function isFormFilled() {
    if (!parseIsoDate(reportStartDateField.value)) {
        return false;
    }

    if (sitesList.length === 0) {
        return false;
    }

    for (let i = 0; i < sitesList.length; i++) {
        if (sitesList[i].workDone.length === 0) {
            return false;
        }
    }

    if (weekOneHoursField.value.trim() === "" || weekTwoHoursField.value.trim() === "") {
        return false;
    }

    return true;
}


/**
 * Builds the JSON object matching IncomingReportDataDto on the server:
 *      sites: [{ site_address, work_done }]
 *      period_start_date: "YYYY-MM-DD"
 *      first_week_hours: number
 *      second_week_hours: number
 * @returns {Object} Report data ready to be serialized as JSON
 */
function getReportData() {
    const formattedSites = [];

    for (let i = 0; i < sitesList.length; i++) {
        const cleanedWork = [];
        for (let j = 0; j < sitesList[i].workDone.length; j++) {
            cleanedWork.push(sitesList[i].workDone[j].trim());
        }

        formattedSites.push({
            "site_address": sitesList[i].address.trim(),
            "work_done": cleanedWork
        });
    }

    return {
        "sites": formattedSites,
        "period_start_date": reportStartDateField.value.trim(),
        "first_week_hours": parseFloat(weekOneHoursField.value.trim()),
        "second_week_hours": parseFloat(weekTwoHoursField.value.trim())
    };
}


/**
 * Validates all report fields. If valid, builds the report JSON object
 */
function generateReport() {
    attemptedGenerate = true;
    renderSites();

    const selectedDate = parseIsoDate(reportStartDateField.value);
    if (!selectedDate) {
        reportStartDateField.focus();
        showFormError("errorInvalidDate");
        return;
    }

    if (!isPeriodEnded(selectedDate)) {
        reportStartDateField.focus();
        showFormError("errorPeriodNotEnded");
        return;
    }

    if (sitesList.length === 0) {
        siteAddressField.focus();
        showFormError("errorNoSites");
        return;
    }

    for (let i = 0; i < sitesList.length; i++) {
        if (sitesList[i].workDone.length === 0) {
            showFormError("errorSiteNeedsWork");
            renderSites(i);
            return;
        }
    }

    if (!isWeeklyHoursValid(weekOneHoursField.value)) {
        weekOneHoursField.focus();
        showFormError("errorInvalidWeekOneHours");
        return;
    }

    if (!isWeeklyHoursValid(weekTwoHoursField.value)) {
        weekTwoHoursField.focus();
        showFormError("errorInvalidWeekTwoHours");
        return;
    }

    if (!isFormFilled()) {
        showFormError("errorFormIncomplete");
        return;
    }

    clearFormMessage();
    saveHistoryToStorage();
    const token = localStorage.getItem("token") || "";
    const payload = {
        "token": token,
        "report_data": getReportData()
    };
    console.log(payload);
    showSuccessModal();
}