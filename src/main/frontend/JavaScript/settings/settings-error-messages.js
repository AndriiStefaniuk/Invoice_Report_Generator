/**
 * Error messages shown under the settings form fields, one object per language.
 * The key describes the error, the value is the text shown to the user.
 */
export const settingsErrorMessages = {
    en: {
        required: "* Required",
        invalidFullName: "Enter first and last name (letters, hyphens, and apostrophes only)",
        invalidPhoneNumber: "Invalid phone number",
        invalidHomeAddress: "Enter street address on line 1 and City, Province Postal Code on line 2",
        invalidHstNumber: "Invalid HST number",
        invalidHourlyRate: "Enter valid hourly rate (e.g. 22.50)"
    },
    fr: {
        required: "* Obligatoire",
        invalidFullName: "Entrez le prénom et le nom (lettres, traits d’union et apostrophes uniquement)",
        invalidPhoneNumber: "Numéro de téléphone invalide",
        invalidHomeAddress: "Entrez l’adresse à la ligne 1 et Ville, Province Code postal à la ligne 2",
        invalidHstNumber: "Numéro de TVH invalide",
        invalidHourlyRate: "Entrez un taux horaire valide (ex. 22.50, avec un point)"
    },
    uk: {
        required: "* Обов’язково",
        invalidFullName: "Введіть ім’я та прізвище (лише літери, дефіси та апострофи)",
        invalidPhoneNumber: "Некоректний номер телефону",
        invalidHomeAddress: "Введіть вулицю в 1-му рядку та Місто, Провінцію Поштовий індекс у 2-му",
        invalidHstNumber: "Некоректний номер HST",
        invalidHourlyRate: "Введіть коректну погодинну ставку (напр. 22.50, через крапку)"
    }
};