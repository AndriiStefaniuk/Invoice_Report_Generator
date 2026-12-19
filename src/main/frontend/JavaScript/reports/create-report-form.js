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
 - Runs initial setup and binds all page event listeners.
 */
function initializePage() {
    initializeDefaultDate();
    addEventListeners();
    addHoursFieldListener(weekOneHoursField);
    addHoursFieldListener(weekTwoHoursField);
    addGenerateButtonListener();
    renderSites();
}


/**
 - Sets the default report start date to today and updates the displayed two-week range.
 */
function initializeDefaultDate() {
    reportStartDateField.value = formatDateToIso(new Date());
    updatePeriodRangeDisplay();
}


/**
 - Binds click, input, and keyboard listeners to the static form controls and dynamic site list.
 */
function addEventListeners() {
    addSiteButton.addEventListener("click", () => {
        addSite(siteAddressField.value);
    });

    siteAddressField.addEventListener("keydown", (event) => {
        if (event.key === "Enter" || event.key === "Return") {
            event.preventDefault();
            addSite(event.target.value);
        }
    });

    siteAddressField.addEventListener("input", () => {
        clearFormMessage();
    });

    reportStartDateField.addEventListener("change", () => {
        updatePeriodRangeDisplay();
        clearFormMessage();
    });

    reportStartDateField.addEventListener("input", () => {
        updatePeriodRangeDisplay();
        clearFormMessage();
    });

    sitesListContainer.addEventListener("click", (event) => {
        const clickedButton = event.target.closest("button[data-action]");
        if (!clickedButton) {
            return;
        }

        const action = clickedButton.getAttribute("data-action");
        const siteIndex = Number(clickedButton.getAttribute("data-site-index"));

        if (action === "remove-site") {
            removeSite(siteIndex);
        } else if (action === "remove-work") {
            const workIndex = Number(clickedButton.getAttribute("data-work-index"));
            removeWorkItem(siteIndex, workIndex);
        } else if (action === "add-work") {
            addWorkItem(siteIndex);
        }
    });

    sitesListContainer.addEventListener("input", (event) => {
        if (event.target.getAttribute("data-role") === "work-input") {
            const siteIndex = Number(event.target.getAttribute("data-site-index"));
            sitesList[siteIndex].draftWork = event.target.value;
            clearFormMessage();
        }
    });

    sitesListContainer.addEventListener("keydown", (event) => {
        if (event.key === "Enter" && event.target.getAttribute("data-role") === "work-input") {
            event.preventDefault();
            const siteIndex = Number(event.target.getAttribute("data-site-index"));
            addWorkItem(siteIndex);
        }
    });
}


/**
 - Prevents invalid input on a weekly hours field by checking the `input` event.
 - Strips non-numeric characters and blocks more than two decimal places.
 - Also stops mouse wheel scrolling from accidentally changing the number.
 - @param {HTMLInputElement} hoursField - The hours input element to attach listeners to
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
 - Binds click event on the generate report button to validate and build the JSON payload.
 */
function addGenerateButtonListener() {
    generateReportButton.addEventListener("click", () => {
        generateReport();
    });
}


/**
 - Converts a Date object into ISO string format "YYYY-MM-DD" using local time.
 - @param {Date} date - Date object to format
 - @returns {string} Date formatted as YYYY-MM-DD
 */
function formatDateToIso(date) {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");
    return year + "-" + month + "-" + day;
}


/**
 - Parses a "YYYY-MM-DD" string into a local Date object.
 - @param {string} dateString - Raw value from the date input
 - @returns {Date|null} Parsed Date object, or null if invalid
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
 - Calculates the Monday of the selected week and the Sunday two weeks ahead,
 - then displays the covered period inside the period summary box.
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
 - Displays an error message at the bottom of the form.
 - @param {string} message - Error text to display
 */
function showFormError(message) {
    formMessageLabel.textContent = message;
    formMessageLabel.className = "form-message error";
}


/**
 - Clears the form-level error message.
 */
function clearFormMessage() {
    formMessageLabel.textContent = "";
    formMessageLabel.className = "form-message";
}


/**
 - Creates a DOM element with optional class name and text content.
 - @param {string} tagName - HTML tag name (e.g., "div", "button")
 - @param {string} className - Optional CSS class name
 - @param {string} textContent - Optional plain text inside the element
 - @returns {HTMLElement} Created element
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
 - Rebuilds the list of site cards and their nested work items inside sitesListContainer.
 - @param {number|null} focusSiteIndex - Optional index of the site whose work input should receive focus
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

        // Site header: red map pin + address + remove button beside it
        const header = createElement("div", "site-header");
        header.insertAdjacentHTML("beforeend", MAP_PIN_SVG);
        header.appendChild(createElement("div", "site-address", site.address));

        const removeSiteButton = createElement("button", "remove-btn", "\u00D7");
        removeSiteButton.type = "button";
        removeSiteButton.setAttribute("data-action", "remove-site");
        removeSiteButton.setAttribute("data-site-index", i);
        removeSiteButton.setAttribute("aria-label", "Remove site: " + site.address);
        header.appendChild(removeSiteButton);
        card.appendChild(header);

        // Work items list inside this site
        if (site.workDone.length === 0) {
            card.appendChild(createElement("p", "no-work", "Add at least one work item for this site."));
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
                removeWorkButton.setAttribute("aria-label", "Remove work item: " + taskText);

                workLi.appendChild(removeWorkButton);
                workUl.appendChild(workLi);
            }
            card.appendChild(workUl);
        }

        // Input row for adding a new work item to this site
        const workFieldset = createElement("fieldset", "custom-fieldset work-fieldset");
        workFieldset.appendChild(createElement("legend", "", "Work done at this site"));

        const inputRow = createElement("div", "input-row");
        const workInput = document.createElement("input");
        workInput.type = "text";
        workInput.autocomplete = "off";
        workInput.placeholder = "Describe one task...";
        workInput.value = site.draftWork;
        workInput.setAttribute("data-role", "work-input");
        workInput.setAttribute("data-site-index", i);

        const addWorkButton = createElement("button", "btn-add", "ADD WORK");
        addWorkButton.type = "button";
        addWorkButton.setAttribute("data-action", "add-work");
        addWorkButton.setAttribute("data-site-index", i);

        inputRow.appendChild(workInput);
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
 - Adds a new site to sitesList and moves focus directly into that site's work-done input.
 - If the site already exists, jumps focus to the existing site instead of duplicating it.
 - @param {string} rawSiteValue - Value entered in the site input field
 */
function addSite(rawSiteValue) {
    const address = (typeof rawSiteValue === "string" ? rawSiteValue : siteAddressField.value).trim();

    if (address === "") {
        showFormError("Enter a site address.");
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
 - Removes a site at the given index from sitesList.
 - @param {number} siteIndex - Index of the site to remove
 */
function removeSite(siteIndex) {
    sitesList.splice(siteIndex, 1);
    clearFormMessage();
    renderSites();
}


/**
 - Adds the draft work text inside a site card into that site's workDone array.
 - If the work item already exists on the same site (case-insensitive),
 - consumes the input without adding a duplicate or showing an error.
 - @param {number} siteIndex - Index of the site receiving the work item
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
 - Removes a specific work item from a site.
 - @param {number} siteIndex - Index of the site
 - @param {number} workIndex - Index of the work item to remove
 */
function removeWorkItem(siteIndex, workIndex) {
    sitesList[siteIndex].workDone.splice(workIndex, 1);
    clearFormMessage();
    renderSites();
}


/**
 - Checks whether a weekly hours value is valid:
 - - non-empty string
 - - non-negative number
 - - at most two decimal places
 - - no more than 168 hours in a week
 - @param {string} hoursString - Raw value from the hours input field
 - @returns {boolean} True if valid, false otherwise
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
 - Returns true if all required fields in the report form are filled in.
 - @returns {boolean} True if date, at least one site with work, and both hours fields are filled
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
 - Builds the JSON object matching IncomingReportDataDto on the server:
 - - sites: [{ site_address, work_done }]
 - - period_start_date: "YYYY-MM-DD"
 - - first_week_hours: number
 - - second_week_hours: number
 - @returns {Object} Report data ready to be serialized as JSON
 */
function getReportData() {
    const formattedSites = [];

    for (let i = 0; i < sitesList.length; i++) {
        formattedSites.push({
            "site_address": sitesList[i].address,
            "work_done": sitesList[i].workDone.slice()
        });
    }

    return {
        "sites": formattedSites,
        "period_start_date": reportStartDateField.value,
        "first_week_hours": parseFloat(weekOneHoursField.value),
        "second_week_hours": parseFloat(weekTwoHoursField.value)
    };
}


/**
 - Validates all report fields. If valid, builds and logs the report JSON payload.
 */
function generateReport() {
    attemptedGenerate = true;
    renderSites();

    if (!parseIsoDate(reportStartDateField.value)) {
        reportStartDateField.focus();
        showFormError("Pick a date for the report period.");
        return;
    }

    if (sitesList.length === 0) {
        siteAddressField.focus();
        showFormError("Add at least one site.");
        return;
    }

    for (let i = 0; i < sitesList.length; i++) {
        if (sitesList[i].workDone.length === 0) {
            showFormError("Every site needs at least one work item.");
            renderSites(i);
            return;
        }
    }

    if (!isWeeklyHoursValid(weekOneHoursField.value)) {
        weekOneHoursField.focus();
        showFormError("Enter valid Week 1 hours (0 to 168, up to 2 decimal places).");
        return;
    }

    if (!isWeeklyHoursValid(weekTwoHoursField.value)) {
        weekTwoHoursField.focus();
        showFormError("Enter valid Week 2 hours (0 to 168, up to 2 decimal places).");
        return;
    }

    if (!isFormFilled()) {
        showFormError("Please fill in all required fields.");
        return;
    }

    clearFormMessage();
    const reportData = getReportData();
    console.log(reportData);
}