import { errorMessages } from './error-messages.js';
import { Validator } from "../validation/validator.js";
import { Formatter } from "../validation/formatter.js";

const firstNameField = document.getElementById("firstName")
const lastNameField = document.getElementById("lastName")
const phoneNumberField = document.getElementById("phoneNumber")
const emailField = document.getElementById("email")
const passwordField = document.getElementById("password")
const confirmPasswordField = document.getElementById("confirmPassword")
const hstNumberField = document.getElementById("hstNumber")
const hourlyRateField = document.getElementById("hourlyRate")
const streetAddressField = document.getElementById("streetAddress");
const addressLine2Field = document.getElementById("addressLine2");
const cityField = document.getElementById("city");
const provinceField = document.getElementById("province");
const postalCodeField = document.getElementById("postalCode");

const ruleLength = document.getElementById("ruleLength");
const ruleDigit = document.getElementById("ruleDigit");
const ruleSpecialChar = document.getElementById("ruleSpecialChar");

let attemptedRegister = false
const inputFields = [
    firstNameField,
    lastNameField,
    phoneNumberField,
    emailField,
    passwordField,
    confirmPasswordField,
    streetAddressField,
    addressLine2Field,
    cityField,
    provinceField,
    postalCodeField,
    hstNumberField,
    hourlyRateField,]


// Trigger as soon as the DOM is parsed/page loaded
document.addEventListener('DOMContentLoaded', () => {
    addEventListeners();
    addPasswordListener();
    addPhoneNumberListener();
    addHSTListener();
    addHourlyRateListener();
    addSubmitButtonListener();
});


/**
 * Binds save and register (submit) button on click event to execute registerUser()
 */
function addSubmitButtonListener(){
    document.getElementById("submitButton").addEventListener("click", () => {
        registerUser()
    })
}


/**
 * Binds input listener to the confirmPasswordField after user attempted to register
 * Listener actively checks if the confirmation password matches the password
 * Side effects:
 *  - if confirmation password does not match, confirmPasswordField is marked red
 *  - if confirmation password match, confirmPasswordField appears normal
 */
function addPasswordListener() {
    confirmPasswordField.addEventListener("input", () => {
        if (attemptedRegister) {
            if (Validator.doPasswordsMatch(passwordField.value, confirmPasswordField.value)) {
                removeMarkFieldError(confirmPasswordField);
            } else {
                markFieldError(confirmPasswordField, "passwordsDoNotMatch")
            }
        }
    })
}


/**
 * Prevents invalid input on the hourly rate field by checking the `beforeinput` event
 * Blocks any input that would result in more than two decimal places
 */
function addHourlyRateListener(){
    hourlyRateField.addEventListener("beforeinput", (event) =>{
        const nextValue =
            hourlyRateField.value.slice(0, hourlyRateField.selectionStart) +
            event.data +
            hourlyRateField.value.slice(hourlyRateField.selectionEnd)
        const hasExcessiveDecimalsRegex = /^\d+\.\d{3,}$/
        const hasNonNumericCharsRegex = /^\D$/
        if(hasExcessiveDecimalsRegex.test(nextValue) || hasNonNumericCharsRegex.test(nextValue)){
            event.preventDefault()
        }
    })
}



/**
 * Binds input listener to the hstNumberField after user attempted to register
 * Listener actively checks if provided HST number is valid
 * Side effects:
 *  - if HST number is not valid, hstNumberField is marked red, with warning label below
 *  - if HST number is valid, hstNumberField appears normal
 */
function addHSTListener(){
    hstNumberField.addEventListener("input", () => {
        if (attemptedRegister) {
            if (Validator.isHSTValid(hstNumberField.value)) {
                removeMarkFieldError(hstNumberField);
            } else {
                markFieldError(hstNumberField, "invalidHstNumber")
            }
        }
    })
}


/**
 * Binds input listener to the phoneNumberField after user attempted to register
 * Listener actively checks if provided phone number is valid
 * Side effects:
 *  - if phone number is not valid, phoneNumberField is marked red, with warning label below
 *  - if phone number is valid, phoneNumberField appears normal
 */
function addPhoneNumberListener(){
    phoneNumberField.addEventListener("input", () => {
        if (attemptedRegister) {
            if (Validator.isPhoneNumberValid(phoneNumberField.value)) {
                removeMarkFieldError(phoneNumberField);
            } else {
                markFieldError(phoneNumberField, "invalidPhoneNumber");
            }
        }
    })
}


/**
 * Binds input and keyboard navigation listeners to all form fields.
 * Behaviors added:
 * - "input": Clears the empty/required error indicator as soon as the user types
 * - "keydown": Intercepts Enter/Return on physical keyboards (laptop/desktop) to
 *    advance focus to the next field, excluding multi-line address input
 * - "beforeinput": Intercepts the "Next" action key on mobile virtual keyboards
 *    (insertLineBreak) to advance focus to the next field without dismissing the keyboard
 */
function addEventListeners() {
    for (let i = 0; i < inputFields.length; i++) {
        // remove marker that field is empty
        inputFields[i].addEventListener("input", () => {
            removeMarkFieldError(inputFields[i]);
        })
        // tracks laptop "Enter" key pressed
        inputFields[i].addEventListener("keydown", (e) => {
            if ((e.key === "Enter" || e.key === "Return") && inputFields[i] !== hourlyRateField) {
                e.preventDefault();

                if (i + 1 < inputFields.length) {
                    inputFields[i + 1].focus();
                }
            }
        })
        // tracks Android "Enter" key pressed
        inputFields[i].addEventListener('beforeinput', (e) => {
            if (e.inputType === 'insertLineBreak' && inputFields[i] !== hourlyRateField) {
                e.preventDefault();


                if (i + 1 < inputFields.length) {
                    inputFields[i + 1].focus();
                }
            }
        });
    }

    passwordField.addEventListener("input", () => {
        const passwordCriteria = Validator.validatePasswordCriteria(passwordField.value);
        updatePasswordCriteriaCheckList(passwordCriteria)
    })
}


/**
 * Updates the password requirement check list based on the criteria met
 * @param passwordCriteria
 */
function updatePasswordCriteriaCheckList(passwordCriteria) {
    if (passwordCriteria['8_char_long']) {
        ruleLength.classList.remove("missed")
        ruleLength.classList.add("valid")
    } else ruleLength.classList.remove("valid")

    if (passwordCriteria['contains_digit']) {
        ruleDigit.classList.remove("missed")
        ruleDigit.classList.add("valid")
    }
    else ruleDigit.classList.remove("valid")

    if(passwordCriteria['contains_special_char']) {
        ruleSpecialChar.classList.remove("missed")
        ruleSpecialChar.classList.add("valid")
    }
    else ruleSpecialChar.classList.remove("valid")

}


/**
 * Indicates the field as invalid:
 * - turns the field borders red
 * - puts the localized error message below the field
 *
 * @param {HTMLElement} inputElement The input or textarea element to highlight
 * @param {string} errorKey The error key from the dictionary (e.g., "nameTooShort")
 * @param fieldLabel - The localized label of the field to replace {fieldLabel}.
 *                     Must contain one of these specific values:
 *   - 'firstNameLabel'
 *   - 'lastNameLabel'
 */
function markFieldError(inputElement, errorKey, fieldLabel ="") {
    if (!inputElement) return;

    const languageButton = document.querySelector(".lang-btn[aria-pressed=\"true\"]")
    let language = languageButton ? languageButton.getAttribute("data-lang") : "en"

    inputElement.style.borderColor = '#d93025';
    inputElement.style.borderWidth = '2px';

    const parentContainer = inputElement.parentElement;
    if (!parentContainer) return;

    let errorLabel = parentContainer.querySelector(".field-error-message");

    if (!errorLabel) {
        // Create the element if it doesn't exist
        errorLabel = document.createElement('span');
        errorLabel.className = 'field-error-message';

        errorLabel.style.color = '#d93025';
        errorLabel.style.fontSize = '12px';
        errorLabel.style.display = 'block';
        errorLabel.style.marginTop = '4px';

        parentContainer.appendChild(errorLabel);
    }

    errorLabel.setAttribute('data-error-key', errorKey)
    errorLabel.setAttribute('data-field-label', fieldLabel)
    let message = errorMessages[language][errorKey]
    if (!message) message = " "
    if (fieldLabel){
        message = message.replace("{fieldLabel}", errorMessages[language][fieldLabel]);
    }
    errorLabel.textContent = message;
}


/**
 * removes the indicator, if present:
 * - turns the field borders normal
 * - removes informational (red) label below the field
 */
function removeMarkFieldError(htmlElement) {
    if(!htmlElement) return;

    const parentContainer = htmlElement.parentElement;
    let message = parentContainer.querySelector('.field-error-message')

    if(!message){
        return; // there is no mark to remove
    }

    htmlElement.removeAttribute('data-error-key')
    htmlElement.removeAttribute('data-field-label')
    htmlElement.style.borderColor = "#0B2A4A"
    htmlElement.style.borderWidth = "1px"
    parentContainer.removeChild(message)
}


/**
 * Returns true if all input fields on the page are non-empty, false otherwise
 * @returns {boolean} true if all fields are not empty, false otherwise
 */
function isFormFilled(){
    for(let i = 0; i < inputFields.length; i ++){
        if(inputFields[i] === addressLine2Field){
            continue
        }
        if(inputFields[i].value ===""){
            return false;
        }
    }
    return true
}



/**
 * Iterates over a list of input fields on the page.
 * Marks fields that are not filled in as follows:
 *  - puts "*Required" label below the field
 *  - turns the border of field red
 */
function indicateEmptyFields(){
    for(let i = 0; i < inputFields.length; i ++){
        if(inputFields[i].value ===""){
            markFieldError(inputFields[i], "required");
        }
    }
}


/**
 * Marks failed password requirement criteria
 */
function highlightFailedPasswordCriteria(passwordCriteriaStatus) {
    if (!passwordCriteriaStatus['8_char_long'])
        ruleLength.classList.add("missed")

    if (!passwordCriteriaStatus['contains_digit'])
        ruleDigit.classList.add("missed")

    if (!passwordCriteriaStatus['contains_special_char'])
        ruleSpecialChar.classList.add("missed")
}



/**
 * Marks the confirmation password does not match the password
 */
function markPasswordMismatch() {
    markFieldError(confirmPasswordField, "passwordsDoNotMatch")
}



/**
 * Applied only for first and last names fields
 * Highlights a field with the appropriate error message based on failed criteria:
 * - minLength: min 3 char
 * - withinLength: max 50 chars
 * - validChars: allowed letters, hyphens, and apostrophes
 * @param inputElement The input or textarea element to highligh
 * @param nameCriteriaStatus The specific failure key. Must contain only one of these specific values:
 *   - "minLength" (min 3 chars),
 *   - "withinLength" (max 50 chars), or
 *   - "validChars" (allowed letters, hyphens, and apostrophes)
 * @param fieldLabel The localized label of the field to replace {fieldLabel}.
 *                     Must contain one of these specific values:
 *   - 'firstNameLabel'
 *   - 'lastNameLabel'
 */
function highlightFailedNameCriteria(inputElement, nameCriteriaStatus, fieldLabel) {
    if (!inputElement || !nameCriteriaStatus || !fieldLabel) return;

    if (!nameCriteriaStatus["minLength"]) {
        markFieldError(inputElement, "nameTooShort",fieldLabel);
        return;
    }

    if (!nameCriteriaStatus["withinLength"]) {
        markFieldError(inputElement, "nameTooLong", fieldLabel);
        return;
    }

    if (!nameCriteriaStatus["validChars"]) {
        markFieldError(inputElement, "nameInvalidChars", fieldLabel);
    }
}



/**
 * Collects, formats, and returns the user registration data from the form fields
 * Precondition: all form fields must be filled in and pass Validator checks
 * @returns {{
 *   username: string,
 *   password: string,
 *   phone_number: string,
 *   full_name: string,
 *   home_address: string,
 *   hst_number: string,
 *   hourly_rate: number
 * }} Formatted user registration payload ready to be sent to the server
 */
function getUserRegistrationData() {
    return {
        "username": emailField.value.trim().toLowerCase(),
        "password": passwordField.value,
        "phone_number": Formatter.getPhoneNumber(phoneNumberField.value),
        "full_name": Formatter.getFullName(firstNameField.value, lastNameField.value),
        "home_address": Formatter.getHomeAddress(streetAddressField.value,
            addressLine2Field.value,
            cityField.value,
            provinceField.value,
            postalCodeField.value),
        "hst_number": Formatter.getHSTNumber(hstNumberField.value),
        "hourly_rate": parseFloat(hourlyRateField.value)
    }
}



function registerUser(){
    attemptedRegister = true
    const firstNameCriteriaStatus = Validator.validateNameCriteria(firstNameField.value)
    const validFirstName = firstNameCriteriaStatus["minLength"]
        && firstNameCriteriaStatus["withinLength"]
        && firstNameCriteriaStatus["validChars"]

    const lastNameCriteriaStatus = Validator.validateNameCriteria(lastNameField.value)
    const validLastName = lastNameCriteriaStatus["minLength"]
        && lastNameCriteriaStatus["withinLength"]
        && lastNameCriteriaStatus["validChars"]

    const passwordCriteriaStatus = Validator.validatePasswordCriteria(passwordField.value)
    const validPassword = passwordCriteriaStatus["8_char_long"]
        && passwordCriteriaStatus["contains_digit"]
        && passwordCriteriaStatus["contains_special_char"]

    let readyToRegister = true

    if(!Validator.isHourlyRateValid(hourlyRateField.value)){
        readyToRegister = false
        hourlyRateField.focus()
        markFieldError(hourlyRateField, "invalidHourlyRate")
    }

    if(!Validator.isHSTValid(hstNumberField.value)){
        readyToRegister = false;
        hstNumberField.focus();
        markFieldError(hstNumberField, "invalidHstNumber");
    }

    if (!Validator.isStreetAddressValid(streetAddressField.value)) {
        readyToRegister = false;
        streetAddressField.focus();
        markFieldError(streetAddressField, "invalidStreetAddress");
    }

    if (!Validator.isAddressLine2Valid(addressLine2Field.value)) {
        readyToRegister = false;
        addressLine2Field.focus();
        markFieldError(addressLine2Field, "invalidAddressLine2");
    }

    if (!Validator.isCityValid(cityField.value)) {
        readyToRegister = false;
        cityField.focus();
        markFieldError(cityField, "invalidCity");
    }


    if (!Validator.isPostalCodeValid(postalCodeField.value)) {
        readyToRegister = false;
        postalCodeField.focus();
        markFieldError(postalCodeField, "invalidPostalCode");
    }

    if (!Validator.doPasswordsMatch(passwordField.value, confirmPasswordField.value)) {
        readyToRegister = false;
        markPasswordMismatch();
    }

    if(!validPassword){
        readyToRegister = false;
        passwordField.focus();
        highlightFailedPasswordCriteria(passwordCriteriaStatus);
    }

    if(!Validator.isEmailValid(emailField.value)){
        readyToRegister = false
        emailField.focus();
        markFieldError(emailField, "invalidEmail")
    }


    if(!Validator.isPhoneNumberValid(phoneNumberField.value)){
        readyToRegister = false
        phoneNumberField.focus();
        markFieldError(phoneNumberField, "invalidPhoneNumber")
    }

    if(!validLastName){
        readyToRegister = false
        lastNameField.focus()
        highlightFailedNameCriteria(lastNameField, lastNameCriteriaStatus, "lastNameLabel");
    }

    if(!validFirstName){
        readyToRegister = false
        firstNameField.focus()
        highlightFailedNameCriteria(firstNameField, firstNameCriteriaStatus, "firstNameLabel");
    }

    if(!isFormFilled()){
        readyToRegister = false
        indicateEmptyFields();
    }


    if(readyToRegister){
        const userRegistration = getUserRegistrationData();
        console.log(userRegistration)
        window.location.href = "email_confirmation.html"
    }
}
