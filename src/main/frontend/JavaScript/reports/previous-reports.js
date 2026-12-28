import {SessionManager} from "../session/session-manager.js";
import {translations} from "./previous-reports-themes-language.js";
import {Formatter} from "../validation/formatter.js";

const periodStartDateField = document.getElementById("reportPeriodStartDate")
const periodEndDateField = document.getElementById("reportPeriodEndDate")
const siteListField = document.getElementById("siteAddressesList");
const weekOneRangeField = document.getElementById("week1DateRange");
const weekOneHoursField = document.getElementById("week1HoursVal");
const weekTwoRangeField = document.getElementById("week2DateRange");
const weekTwoHoursField = document.getElementById("week2HoursVal");
const totalEarnedField = document.getElementById("totalEarnedVal");
const editReportButton = document.getElementById("editReportBtn");
const downloadReportButton = document.getElementById("downloadReportBtn");
const emptyReportsContainer = document.getElementById("emptyReportsState");
const reportDetailsContainer = document.getElementById("reportDetailsContainer");
const previousReportButton = document.getElementById("btnPrevReport");
const nextReportButton = document.getElementById("btnNextReport");

let reportsArray = null;
let currentReportIndex = 0;

document.addEventListener("DOMContentLoaded", event => {
    addEventListeners();
    reportsArray = SessionManager.getPastReports();
    if(!reportsArray || reportsArray.length === 0) {
        emptyReportsContainer.hidden = false
        reportDetailsContainer.hidden = true
        return
    }

    editReportButton.addEventListener("click", handleEditReport);

    sortPastReportsByDate(reportsArray);
    currentReportIndex = reportsArray.length - 1 // start at the newest report
    renderCurrentReport()

})


/**
 * Adds EventListeners to DOM elements.
 * Adds on click listeners for next/previous report buttons, language buttons
 */
function addEventListeners(){
    previousReportButton.addEventListener("click", () => {
        currentReportIndex -= 1
        renderCurrentReport()
    })

    nextReportButton.addEventListener("click",() => {
        currentReportIndex += 1
        renderCurrentReport()
    })

    document.querySelectorAll(".lang-btn").forEach((button) => {
        // rerenders report in a new language to display translated weekly ranges
        button.addEventListener("click", () => renderWeekRanges(button.dataset.lang));
    })
}


/**
 * Renders the currently selected report (at currentReportIndex in reportsArray)
 * into the DOM: date range, sites & work done, weekly hours, and total earned.
 * Toggles the empty state if no reports exist.
 */
function renderCurrentReport() {
    currentReportIndex = currentReportIndex < 0 ? 0 : currentReportIndex
    currentReportIndex = currentReportIndex >= reportsArray.length ? reportsArray.length - 1 : currentReportIndex

    // restrict navigation buttons to now allow to scroll past existing reports
    previousReportButton.hidden = currentReportIndex === 0;
    nextReportButton.hidden = currentReportIndex >= reportsArray.length - 1;

    const currentReport = reportsArray[currentReportIndex]

    renderSites()
    renderWeekRanges()
    weekOneHoursField.textContent = currentReport.first_week_hours
    weekTwoHoursField.textContent = currentReport.second_week_hours
    totalEarnedField.textContent = Formatter.getFormatedTotalEarned(currentReport.total_amount)
}


/**
 * Renders sites list and related work done on each site
 */
function renderSites(){
    // delete all existing sites
    siteListField.replaceChildren()

    const siteArray = reportsArray[currentReportIndex].sites || [];

    for(const site of siteArray){
        // site address
        const siteBlock = document.createElement("li")
        siteBlock.classList.add("site-block")

        const addressContainer = document.createElement("div")
        addressContainer.classList.add("site-item")

        const pinIcon = document.createElement("span")
        pinIcon.classList.add("site-pin")
        pinIcon.setAttribute("aria-hidden", "true");
        pinIcon.innerHTML = `
          <svg viewBox="0 0 24 24" width="20" height="20" fill="#EA4335" xmlns="http://www.w3.org/2000/svg" style="display: block;">
            <path d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7zm0 9.5a2.5 2.5 0 0 1 0-5 2.5 2.5 0 0 1 0 5z"/>
          </svg>
        `;
        addressContainer.appendChild(pinIcon)

        const addressLine = document.createElement("span")
        addressLine.textContent = site.site_address
        addressContainer.appendChild(addressLine)

        // work done on the site
        const siteWorkList = document.createElement("ul")
        siteWorkList.classList.add("site-work-list")

        for(const workDone of site.work_done || []) {
            const workField = document.createElement("li")
            workField.textContent = workDone
            siteWorkList.appendChild(workField)

        }

        siteBlock.appendChild(addressContainer)
        siteBlock.appendChild(siteWorkList)
        siteListField.appendChild(siteBlock)
    }
}

/**
 * Renders two-week range, Week 1 and Week 2 date range labels in the DOM for the currently selected report
 * in currently selected language
 */
function renderWeekRanges(language = getSelectedLanguage()) {
    if (!reportsArray || reportsArray.length === 0) return;

    const currentReport = reportsArray[currentReportIndex];
    const monthsDict = translations[language]?.months || translations.en.months;

    weekOneRangeField.textContent = Formatter.getFirstWeekRange(
        monthsDict, currentReport.period_start_date, language);

    weekTwoRangeField.textContent = Formatter.getSecondWeekRange(
        monthsDict, currentReport.period_start_date, language);

    periodStartDateField.textContent = Formatter.formatIsoToDisplayDate(
        monthsDict, currentReport.period_start_date, language)

    periodEndDateField.textContent = Formatter.formatIsoToDisplayDate(
        monthsDict, currentReport.period_end_date, language)
}


/**
 * Stores the currently displayed report in sessionStorage and moves to the editing page
 */
function handleEditReport() {
    if (!reportsArray || reportsArray.length === 0) return;

    const currentReport = reportsArray[currentReportIndex];
    SessionManager.setEditingReport(currentReport);
    window.location.href = "edit-report.html";
}


/**
 * Sorts reportsArray from oldest to newest report by begin date
 * Mutates reportsArray in place
 * @param reportsArray Array Object populated with OutgoingReportDataDto objects
 */
function sortPastReportsByDate(reportsArray) {
    reportsArray.sort((a, b) => {
        if (b.period_start_date === a.period_start_date) return 0;
        if (b.period_start_date < a.period_start_date) return 1;
        if (b.period_start_date > a.period_start_date) return -1;
    });
}


/**
 * Returns the currently active language code
 * Defaults to "en" if no language button is currently marked as pressed
 * @returns {string} Active language code (e.g., "en", "fr", or "uk")
 */
function getSelectedLanguage() {
    const languageButton = document.querySelector('.lang-btn[aria-pressed="true"]');
    return languageButton ? languageButton.getAttribute("data-lang") : "en";
}
