import {
    initThemeToggle,
    initLanguageSwitcher,
    applyPageTranslations,
    getStartLanguage
} from "../theme-language/theme-language-core.js";

export const translations = {
    en: {
        pageTitle: "Save Report - Chuhax",
        navTitle: "Save Report",
        backButtonAria: "Back to Dashboard",
        datesSectionLabel: "Report Period",
        legendStartDate: "Report Date",
        sitesSectionLabel: "Site Address(es)",
        legendSiteAddress: "New Site Address",
        siteAddressPlaceholder: "Enter a site address...",
        btnAddSite: "ADD SITE",
        addedSitesTitle: "Added Sites:",
        noSitesText: "No sites added yet.",
        removeSiteAria: "Remove site address",
        noWorkText: "Add at least one work item for this site.",
        legendWorkDone: "Work done at this site",
        workDonePlaceholder: "Describe one task...",
        btnAddWork: "ADD WORK",
        removeWorkAria: "Remove work item",
        hoursSectionLabel: "Weekly Hours Worked",
        legendWeekOneHours: "Hours Worked: Week 1",
        legendWeekTwoHours: "Hours Worked: Week 2",
        btnGenerate: "SAVE REPORT",
        themeButtonLabel: "Toggle dark mode",
        languageGroup: "Language",
        errorEmptySite: "Enter a site address.",
        errorInvalidDate: "Pick a date for the report period.",
        errorPeriodNotEnded: "The selected two-week period has not ended yet.",
        errorNoSites: "Add at least one site.",
        errorSiteNeedsWork: "Every site needs at least one work item.",
        errorInvalidWeekOneHours: "Enter valid Week 1 hours (0 to 168, up to 2 decimal places).",
        errorInvalidWeekTwoHours: "Enter valid Week 2 hours (0 to 168, up to 2 decimal places).",
        errorFormIncomplete: "Please fill in all required fields.",
        successModalTitle: "Report Saved",
        successModalText: "Your report has been added and can be viewed in the Report History tab.",
        btnGoToMain: "Go to Main Page",
        btnAddAnotherReport: "Add Another Report",
        removeSavedSiteAria: "Remove saved site",
        removeSavedWorkAria: "Remove saved work item"
    },
    fr: {
        pageTitle: "Enregistrer le rapport - Chuhax",
        navTitle: "Enregistrer le rapport",
        backButtonAria: "Retour au tableau de bord",
        datesSectionLabel: "Période du rapport",
        legendStartDate: "Date du rapport",
        sitesSectionLabel: "Adresse(s) du site",
        legendSiteAddress: "Nouvelle adresse du site",
        siteAddressPlaceholder: "Entrez une adresse...",
        btnAddSite: "AJOUTER",
        addedSitesTitle: "Sites ajoutés :",
        noSitesText: "Aucun site ajouté pour le moment.",
        removeSiteAria: "Supprimer l'adresse",
        noWorkText: "Ajoutez au moins une tâche pour ce site.",
        legendWorkDone: "Travaux effectués sur ce site",
        workDonePlaceholder: "Décrivez une tâche...",
        btnAddWork: "AJOUTER TÂCHE",
        removeWorkAria: "Supprimer la tâche",
        hoursSectionLabel: "Heures travaillées par semaine",
        legendWeekOneHours: "Heures travaillées : Semaine 1",
        legendWeekTwoHours: "Heures travaillées : Semaine 2",
        btnGenerate: "ENREGISTRER LE RAPPORT",
        themeButtonLabel: "Basculer le mode sombre",
        languageGroup: "Langue",
        errorEmptySite: "Entrez une adresse de site.",
        errorInvalidDate: "Choisissez une date pour la période du rapport.",
        errorPeriodNotEnded: "La période de deux semaines sélectionnée n'est pas encore terminée.",
        errorNoSites: "Ajoutez au moins un site.",
        errorSiteNeedsWork: "Chaque site doit avoir au moins une tâche.",
        errorInvalidWeekOneHours: "Entrez des heures valides pour la semaine 1 (0 à 168, jusqu'à 2 décimales).",
        errorInvalidWeekTwoHours: "Entrez des heures valides pour la semaine 2 (0 à 168, jusqu'à 2 décimales).",
        errorFormIncomplete: "Veuillez remplir tous les champs obligatoires.",
        successModalTitle: "Rapport enregistré",
        successModalText: "Votre rapport a été ajouté et peut être consulté dans l'onglet Historique des rapports.",
        btnGoToMain: "Aller à la page principale",
        btnAddAnotherReport: "Ajouter un autre rapport",
        removeSavedSiteAria: "Supprimer le site enregistré",
        removeSavedWorkAria: "Supprimer la tâche enregistrée"
    },
    uk: {
        pageTitle: "Зберегти звіт - Chuhax",
        navTitle: "Зберегти звіт",
        backButtonAria: "Назад до панелі керування",
        datesSectionLabel: "Період звіту",
        legendStartDate: "Дата звіту",
        sitesSectionLabel: "Адреса(и) об'єктів",
        legendSiteAddress: "Нова адреса об'єкта",
        siteAddressPlaceholder: "Введіть адресу об'єкта...",
        btnAddSite: "ДОДАТИ",
        addedSitesTitle: "Додані об'єкти:",
        noSitesText: "Об'єкти ще не додано.",
        removeSiteAria: "Видалити адресу",
        noWorkText: "Додайте принаймні один вид робіт для цього об'єкта.",
        legendWorkDone: "Виконані роботи на цьому об'єкті",
        workDonePlaceholder: "Опишіть одне завдання...",
        btnAddWork: "ДОДАТИ РОБОТУ",
        removeWorkAria: "Видалити роботу",
        hoursSectionLabel: "Відпрацьовані години за тиждень",
        legendWeekOneHours: "Відпрацьовані години: Тиждень 1",
        legendWeekTwoHours: "Відпрацьовані години: Тиждень 2",
        btnGenerate: "ЗБЕРЕГТИ ЗВІТ",
        themeButtonLabel: "Перемкнути темний режим",
        languageGroup: "Мова",
        errorEmptySite: "Введіть адресу об'єкта.",
        errorInvalidDate: "Виберіть дату для періоду звіту.",
        errorPeriodNotEnded: "Вибраний двотижневий період ще не завершився.",
        errorNoSites: "Додайте принаймні один об'єкт.",
        errorSiteNeedsWork: "Для кожного об'єкта потрібно додати принаймні одну роботу.",
        errorInvalidWeekOneHours: "Введіть дійсні години за тиждень 1 (від 0 до 168, до 2 знаків після коми).",
        errorInvalidWeekTwoHours: "Введіть дійсні години за тиждень 2 (від 0 до 168, до 2 знаків після коми).",
        errorFormIncomplete: "Будь ласка, заповніть усі обов'язкові поля.",
        successModalTitle: "Звіт збережено",
        successModalText: "Ваш звіт додано, і його можна переглянути на вкладці історії звітів.",
        btnGoToMain: "На головну сторінку",
        btnAddAnotherReport: "Додати ще один звіт",
        removeSavedSiteAria: "Видалити збережений об'єкт",
        removeSavedWorkAria: "Видалити збережену роботу"
    }
};

document.addEventListener("DOMContentLoaded", () => {
    initThemeToggle();
    initLanguageSwitcher(translations, updateActiveErrors);

    const activeLanguage = getStartLanguage(translations);
    applyPageTranslations(activeLanguage, translations);
});

/**
 - Checks the DOM for currently displayed validation error labels and updates their text
 - content to match the selected language.
 - Looks up error templates using data-error-key in the translations dictionary.
 - @param {string} language - Target two-letter language code (e.g., "en", "fr", "uk")
 */
function updateActiveErrors(language) {
    const formMessageLabel = document.getElementById("formMessage");
    if (!formMessageLabel) return;

    const errorKey = formMessageLabel.getAttribute("data-error-key");
    if (errorKey && translations[language] && translations[language][errorKey]) {
        formMessageLabel.textContent = translations[language][errorKey];
    }
}

document.addEventListener("DOMContentLoaded", () => {
    initThemeToggle();
    initLanguageSwitcher(translations, updateActiveErrors);

    const activeLanguage = getStartLanguage(translations);
    applyPageTranslations(activeLanguage, translations);
    updateActiveErrors(activeLanguage);
});