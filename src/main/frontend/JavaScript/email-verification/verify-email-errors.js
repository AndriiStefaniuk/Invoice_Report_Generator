/**
 - Error messages shown on the Email Verification page, one object per language
 - The key describes the error, the value is the text shown to the user.
 */
export const verifyEmailErrorMessages = {
    en: {
        errorIncompleteCode: "Please enter all 6 alphanumeric characters.",
        errorMissingToken: "Verification session expired. Please sign up again.",
        errorResendUnavailable: "Unable to resend code right now. Please try again."
    },
    fr: {
        errorIncompleteCode: "Veuillez saisir les 6 caractères alphanumériques.",
        errorMissingToken: "La session de vérification a expiré. Veuillez vous réinscrire.",
        errorResendUnavailable: "Impossible de renvoyer le code pour le moment. Veuillez réessayer."
    },
    uk: {
        errorIncompleteCode: "Будь ласка, введіть усі 6 літерно-цифрових символів.",
        errorMissingToken: "Сесія підтвердження закінчилася. Будь ласка, зареєструйтеся знову.",
        errorResendUnavailable: "Неможливо надіслати код повторно зараз. Спробуйте ще раз."
    }
};