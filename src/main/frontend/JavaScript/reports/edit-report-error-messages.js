/**
 * Error messages shown on the Edit Report form, one object per language
 * The key describes the error, the value is the text shown to the user
 */
export const editReportErrorMessages = {
    en: {
        errorNoSites: "Please add at least one site.",
        errorEmptySiteAddress: "Site address cannot be empty.",
        errorSiteNeedsWork: "Each site must have at least one work item.",
        errorInvalidWeekOneHours: "Enter valid hours for Week 1 (0 to 168, max 2 decimals).",
        errorInvalidWeekTwoHours: "Enter valid hours for Week 2 (0 to 168, max 2 decimals)."
    },
    fr: {
        errorNoSites: "Veuillez ajouter au moins un chantier.",
        errorEmptySiteAddress: "L'adresse du chantier ne peut pas être vide.",
        errorSiteNeedsWork: "Chaque chantier doit comporter au moins une tâche effectuée.",
        errorInvalidWeekOneHours: "Entrez un nombre d'heures valide pour la semaine 1 (0 à 168, max 2 décimales).",
        errorInvalidWeekTwoHours: "Entrez un nombre d'heures valide pour la semaine 2 (0 à 168, max 2 décimales)."
    },
    uk: {
        errorNoSites: "Будь ласка, додайте щонайменше один об’єкт.",
        errorEmptySiteAddress: "Адреса об’єкта не може бути порожньою.",
        errorSiteNeedsWork: "Кожен об’єкт повинен мати щонайменше один вид робіт.",
        errorInvalidWeekOneHours: "Введіть коректні години для Тижня 1 (від 0 до 168, макс. 2 знаки після коми).",
        errorInvalidWeekTwoHours: "Введіть коректні години для Тижня 2 (від 0 до 168, макс. 2 знаки після коми)."
    }
};