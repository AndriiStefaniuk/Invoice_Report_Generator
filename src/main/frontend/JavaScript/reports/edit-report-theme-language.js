import {
    initThemeToggle,
    initLanguageSwitcher,
    applyPageTranslations,
    getStartLanguage
} from "../theme-language/theme-language-core.js";

export const translations = {
    en: {
        editPageTitle: "Edit Report - Chuhax",
        editNavTitle: "Edit Report",
        backButtonAria: "Back to Reports",
        sitesHeader: "Sites & Work Done",
        btnAddSite: "+ Add Site",
        btnAddWork: "+ Add Work Item",
        siteAddressPlaceholder: "Site address",
        workItemPlaceholder: "Work done",
        removeSiteAria: "Remove site",
        removeWorkAria: "Remove work item",
        hoursHeader: "Hours Worked",
        week1Label: "Week 1",
        week2Label: "Week 2",
        unitHours: "Hours",
        btnSaveChanges: "Save Changes",
        btnCancel: "Cancel",
        themeButtonLabel: "Toggle dark mode",
        languageGroup: "Language",
        months: {
            "1": "Jan",
            "2": "Feb",
            "3": "Mar",
            "4": "Apr",
            "5": "May",
            "6": "Jun",
            "7": "Jul",
            "8": "Aug",
            "9": "Sep",
            "10": "Oct",
            "11": "Nov",
            "12": "Dec"
        }
    },
    fr: {
        editPageTitle: "Modifier le rapport - Chuhax",
        editNavTitle: "Modifier le rapport",
        backButtonAria: "Retour aux rapports",
        sitesHeader: "Chantiers et travaux effectués",
        btnAddSite: "+ Ajouter un chantier",
        btnAddWork: "+ Ajouter une tâche",
        siteAddressPlaceholder: "Adresse du chantier",
        workItemPlaceholder: "Travail effectué",
        removeSiteAria: "Supprimer le chantier",
        removeWorkAria: "Supprimer la tâche",
        hoursHeader: "Heures travaillées",
        week1Label: "Semaine 1",
        week2Label: "Semaine 2",
        unitHours: "Heures",
        btnSaveChanges: "Enregistrer les modifications",
        btnCancel: "Annuler",
        themeButtonLabel: "Basculer le mode sombre",
        languageGroup: "Langue",
        months: {
            "1": "Janv.",
            "2": "Févr.",
            "3": "Mars",
            "4": "Avr.",
            "5": "Mai",
            "6": "Juin",
            "7": "Juill.",
            "8": "Août",
            "9": "Sept.",
            "10": "Oct.",
            "11": "Nov.",
            "12": "Déc."
        }
    },
    uk: {
        editPageTitle: "Редагувати звіт - Chuhax",
        editNavTitle: "Редагувати звіт",
        backButtonAria: "Назад до звітів",
        sitesHeader: "Об’єкти та виконані роботи",
        btnAddSite: "+ Додати об’єкт",
        btnAddWork: "+ Додати роботу",
        siteAddressPlaceholder: "Адреса об’єкта",
        workItemPlaceholder: "Виконана робота",
        removeSiteAria: "Видалити об’єкт",
        removeWorkAria: "Видалити роботу",
        hoursHeader: "Відпрацьовані години",
        week1Label: "Тиждень 1",
        week2Label: "Тиждень 2",
        unitHours: "Год",
        btnSaveChanges: "Зберегти зміни",
        btnCancel: "Скасувати",
        themeButtonLabel: "Перемкнути темний режим",
        languageGroup: "Мова",
        months: {
            "1": "січ.",
            "2": "лют.",
            "3": "бер.",
            "4": "квіт.",
            "5": "трав.",
            "6": "черв.",
            "7": "лип.",
            "8": "серп.",
            "9": "вер.",
            "10": "жовт.",
            "11": "лист.",
            "12": "груд."
        }
    }
};

document.addEventListener("DOMContentLoaded", () => {
    initThemeToggle();
    initLanguageSwitcher(translations);
    applyPageTranslations(getStartLanguage(translations), translations);
});