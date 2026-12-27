import {
    initThemeToggle,
    initLanguageSwitcher,
    applyPageTranslations,
    getStartLanguage
} from "../theme-language/theme-language-core.js";

export const translations = {
    en: {
        pageTitle: "Report Details - Chuhax",
        navTitle: "Report Details",
        backButtonAria: "Back to Dashboard",
        sitesHeader: "Site Address(es)",
        hoursHeader: "Hours Worked",
        week1Label: "Week 1",
        week2Label: "Week 2",
        unitHours: "Hours",
        totalEarnedHeader: "Total Earned",
        btnDownload: "Download Report (.xlsx)",
        btnEditReport: "Edit",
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
        pageTitle: "Détails du rapport - Chuhax",
        navTitle: "Détails du rapport",
        backButtonAria: "Retour au tableau de bord",
        sitesHeader: "Adresse(s) du site",
        hoursHeader: "Heures travaillées",
        week1Label: "Semaine 1",
        week2Label: "Semaine 2",
        unitHours: "Heures",
        totalEarnedHeader: "Total gagné",
        btnDownload: "Télécharger le rapport (.xlsx)",
        btnEditReport: "Modifier",
        themeButtonLabel: "Basculer le mode sombre",
        languageGroup: "Langue",
        months: {
            "1": "janv.",
            "2": "févr.",
            "3": "mars",
            "4": "avr.",
            "5": "mai",
            "6": "juin",
            "7": "juill.",
            "8": "août",
            "9": "sept.",
            "10": "oct.",
            "11": "nov.",
            "12": "déc."
        }
    },
    uk: {
        pageTitle: "Деталі звіту - Chuhax",
        navTitle: "Деталі звіту",
        backButtonAria: "Назад до панелі керування",
        sitesHeader: "Адреса(и) об'єктів",
        hoursHeader: "Відпрацьовані години",
        week1Label: "Тиждень 1",
        week2Label: "Тиждень 2",
        unitHours: "Год.",
        totalEarnedHeader: "Загальний заробіток",
        btnDownload: "Завантажити звіт (.xlsx)",
        btnEditReport: "Редагувати",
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

    initLanguageSwitcher(translations, () => {
        // TODO: Re-render current report dates in the new language via previous-reports.js
    });

    const activeLanguage = getStartLanguage(translations);
    applyPageTranslations(activeLanguage, translations);
});