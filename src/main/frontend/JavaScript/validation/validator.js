
export class Validator {
    /**
     * Evaluates a password against standard complexity criteria and returns a breakdown of which requirements are met.
     * Requirements checked:
     * - At least 8 characters long
     * - Contains at least one digit (0-9)
     * - Contains at least one special character (!@#$%^&*()_-.)
     * @param {string} password The password string to evaluate.
     * @returns {{ "8_char_long": boolean, "contains_digit": boolean, "contains_special_char": boolean }}
     */
    static validatePasswordCriteria(password) {
        if (!password || typeof password !== "string") {
            return {
                "8_char_long": false,
                "contains_digit": false,
                "contains_special_char": false
            };
        }

        let rightLength = password.length >= 8;
        let containsDigit = false;
        let containsSpecialChar = false;

        let specialCharacters = "!@#$%^&*()_-.";

        for (let i = 0; i < password.length; i++) {
            let char = password.charAt(i);
            if (char >= '0' && char <= '9') {
                containsDigit = true;
            } else if (specialCharacters.includes(char)) {
                containsSpecialChar = true;
            }
        }
        return {
            "8_char_long": rightLength,
            "contains_digit": containsDigit,
            "contains_special_char": containsSpecialChar
        };
    }



    /**
     * Returns true if password and confirmedPassword are identical, false otherwise.
     * @param {string} password
     * @param {string} confirmedPassword
     * @returns {boolean}
     */
    static doPasswordsMatch(password, confirmedPassword) {
        return password === confirmedPassword;
    }



    /**
     * Checks whether name passes the length and character requirements.
     * @param {string} name  string object to check
     * @returns {{ "minLength": boolean, "withinLength": boolean, "validChars": boolean }}
     */
    static validateNameCriteria(name) {
        if (!name || typeof name !== "string") {
            return { "minLength": false, "withinLength": false, "validChars": false };
        }
        const trimmed = name.trim();
        let minLength = trimmed.length >= 3;
        let withinLength = trimmed.length < 50;

        const regexPattern = /^[\p{L}\p{M}'-]+( [\p{L}\p{M}'-]+)*$/u;
        let validChars = regexPattern.test(trimmed);

        return {
            "minLength": minLength,
            "withinLength": withinLength,
            "validChars": validChars
        };
    }



    /**
     * Checks whether the HSTNumber is of a valid format:
     * - 9 digits representing the Business Number
     * - 2 letters representing the program identifier
     * - 4 digits representing the reference number
     * @param {string} HSTNumber HST number to check
     * @returns {boolean} true if HSTNumber is valid, false otherwise
     */
    static isHSTValid(HSTNumber) {
        if (!HSTNumber || typeof HSTNumber !== "string") return false;

        const cleaned = HSTNumber.replaceAll(" ", "").replaceAll("-", "").toUpperCase();
        const regexExpression = /^\d{9}[A-Z]{2}\d{4}$/u;
        return regexExpression.test(cleaned);
    }



    /**
     * Checks whether email is valid based on:
     * - length between 5 and 254 characters
     * - single "@" symbol, no spaces, no consecutive dots
     * - local part doesn't start and/or end with "."
     * - domain part contains at least one ".", starts/ends with alphanumeric, TLD >= 2 letters
     * @param {string} email The email string to evaluate
     * @returns {boolean} true if email is valid, false otherwise
     */
    static isEmailValid(email) {
        if (!email || typeof email !== "string") return false;
        const trimmed = email.trim();
        if (trimmed.length < 5 || trimmed.length > 254) return false;
        if (trimmed.includes("..")) return false;

        const regexEmail = /^(?!\.)[a-zA-Z0-9._%+-]+(?<!\.)@[a-zA-Z0-9](?:[a-zA-Z0-9-]*[a-zA-Z0-9])?(?:\.[a-zA-Z0-9](?:[a-zA-Z0-9-]*[a-zA-Z0-9])?)*\.[a-zA-Z]{2,}$/;
        return regexEmail.test(trimmed);
    }


    /**
     * Checks whether phoneNumber is valid:
     * - 10 digits (or 11 starting with "1") after stripping formatting
     * - area code and central office code start with 2-9 and aren't N11
     * - not 10 identical digits
     * @param {string} phoneNumber The phone number string to evaluate
     * @returns {boolean} true if phone number is valid, false otherwise
     */
    static isPhoneNumberValid(phoneNumber) {
        if (!phoneNumber || typeof phoneNumber !== "string") return false;

        let cleaned = phoneNumber.trim();
        if (cleaned.startsWith("+")) {
            cleaned = cleaned.slice(1);
        }
        cleaned = cleaned.replaceAll(/[\s\-().]/g, "");

        if (!/^\d+$/.test(cleaned)) return false;

        if (cleaned.length === 11 && cleaned.startsWith("1")) {
            cleaned = cleaned.slice(1);
        }

        if (cleaned.length !== 10) return false;

        const regexPhoneNumber = /^[2-9](?!11)\d{2}[2-9](?!11)\d{6}$/;
        const regexAllSameDigit = /^(\d)\1{9}$/;

        return regexPhoneNumber.test(cleaned) && !regexAllSameDigit.test(cleaned);
    }



    /**
     * Checks whether streetAddress is valid:
     * - length 3 to 100 (trimmed)
     * - at least one digit and one letter
     * - no consecutive identical delimiters
     * - alphanumeric start, alphanumeric or "." end
     * @param {string} street
     * @returns {boolean} true if street address is valid, false otherwise
     */
    static isStreetAddressValid(street) {
        if (!street || typeof street !== "string") return false;
        const trimmed = street.trim();

        if (trimmed.length < 3 || trimmed.length > 100) return false;

        if (!/\d/.test(trimmed) || !/[\p{L}\p{M}]/u.test(trimmed)) return false;

        const consecutiveDelimiters = /([-./'#])\1/;
        if (consecutiveDelimiters.test(trimmed)) return false;

        const streetAddressPattern = /^[\p{L}\p{M}\d][\d\p{L}\p{M}\-.,'#/\s]*[\p{L}\p{M}\d.]$/u;
        return streetAddressPattern.test(trimmed);
    }



    /**
     * Checks whether addressLine2 (Apt, Suite, Unit) is valid:
     * - optional (empty after trim is valid)
     * - length of 1 to 50 if provided
     * - alphanumeric or "#" start, alphanumeric or "." end
     * @param {string} addressLine2
     * @returns {boolean} true if address line 2 is valid, false otherwise
     */
    static isAddressLine2Valid(addressLine2) {
        if (typeof addressLine2 !== "string") return false;

        const trimmed = addressLine2.trim();
        if (trimmed.length === 0) return true;
        if (trimmed.length > 50) return false;
        if (trimmed.endsWith("#")) return false;

        const duplicateDelimitersRegex = /([#.,\/-])\1/;
        if (duplicateDelimitersRegex.test(trimmed)) return false;

        if ((trimmed.match(/#/g) || []).length > 1) return false;

        const addressLine2Pattern = /^[A-Za-z0-9#](?:[A-Za-z0-9 \-.,\/]*[A-Za-z0-9.])?$/u;
        return addressLine2Pattern.test(trimmed);
    }



    /**
     * Checks whether cityName is valid:
     * - length 2 to 60 (trimmed)
     * - Latin and accented letters, space, hyphen, apostrophe, period
     * - starts with letter, ends with letter or "."
     * - no consecutive identical delimiters
     * @param {string} city
     * @returns {boolean} true if city name is valid, false otherwise
     */
    static isCityValid(city) {
        if (!city || typeof city !== "string") return false;
        const trimmed = city.trim();

        if (trimmed.length < 2 || trimmed.length > 60) return false;

        const repeatedDelimiterPattern = /(['. -])\1/;
        if (repeatedDelimiterPattern.test(trimmed)) return false;

        const cityNameAddressPattern = /^\p{sc=Latin}[\p{sc=Latin}.' -]*[\p{sc=Latin}.]$/u;
        return cityNameAddressPattern.test(trimmed);
    }

    /**
     * Checks whether postal code is valid (Canadian format A0A 0A0):
     * - 6 chars without spaces, excludes D, F, I, O, Q, U
     * - first letter cannot be W or Z
     * @param {string} postalCode
     * @returns {boolean} true if postal code is valid, false otherwise
     */
    static isPostalCodeValid(postalCode) {
        if (!postalCode || typeof postalCode !== "string") return false;

        const cleaned = postalCode.replaceAll(/\s+/g, "").toUpperCase();
        if (cleaned.length !== 6) return false;

        const illegalLettersRegex = /[DFIOQU]/;
        if (illegalLettersRegex.test(cleaned)) return false;

        const illegalStartRegex = /^[WZ]/;
        if (illegalStartRegex.test(cleaned)) return false;

        const postalCodePatternRegex = /^([A-Z]\d){3}$/;
        return postalCodePatternRegex.test(cleaned);
    }



    /**
     * Checks whether hourly rate is valid:
     * - digits only, optional decimal with 1-2 decimal places
     * @param {string} hourlyRate
     * @returns {boolean} true if hourly rate is valid, false otherwise
     */
    static isHourlyRateValid(hourlyRate) {
        if (!hourlyRate || typeof hourlyRate !== "string") return false;
        const trimmed = hourlyRate.trim();

        const validHourlyRateRegex = /^\d+(\.\d{1,2})?$/;
        return validHourlyRateRegex.test(trimmed) && parseFloat(trimmed) > 0;
    }


    /**
     * Parses a "YYYY-MM-DD" string into a local Date object
     * Validates that the string strictly matches the format and represents a real calendar date
     * @param {string} dateString Raw value from the date input
     * @returns {Date|null} Parsed Date object, or null if invalid
     */
    static parseIsoDate(dateString) {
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

        const parsedDate = new Date(year, month - 1, day);
        // make sure the Date object didnt self correct (e.g., Feb 30 -> Mar 2)
        if (parsedDate.getFullYear() !== year ||
            parsedDate.getMonth() !== month - 1 ||
            parsedDate.getDate() !== day) {
            return null;
        }
        return parsedDate;
    }



    /**
     * Returns true if the two-week period covering the given date has already ended
     * (like its Sunday end date is today or earlier)
     * @param {Date} selectedDate Date object representing the user's selected date
     * @returns {boolean} True if period end date is not in the future
     */
    static isPeriodEnded(selectedDate) {
        if (!selectedDate || !(selectedDate instanceof Date) || Number.isNaN(selectedDate.getTime())) {
            return false;
        }

        const offsetFromMonday = (selectedDate.getDay() + 6) % 7;
        const periodMonday = new Date(selectedDate.getFullYear(), selectedDate.getMonth(), selectedDate.getDate() - offsetFromMonday);
        const periodSunday = new Date(periodMonday.getFullYear(), periodMonday.getMonth(), periodMonday.getDate() + 13);

        const today = new Date();
        today.setHours(0, 0, 0, 0);
        periodSunday.setHours(0, 0, 0, 0);

        return periodSunday <= today;
    }



    /**
     * Checks whether a weekly hours value is valid:
     * - non-empty string
     * - non-negative number
     * - at most two decimal places
     * - no more than 168 hours in a week
     * @param {string} hoursString Raw value from the hours input field
     * @returns {boolean} True if valid, false otherwise
     */
    static isWeeklyHoursValid(hoursString) {
        if (!hoursString || typeof hoursString !== "string") {
            return false;
        }

        const trimmed = hoursString.trim();
        const validHoursRegex = /^\d+(\.\d{1,2})?$/;
        if (!validHoursRegex.test(trimmed)) {
            return false;
        }

        const hoursValue = parseFloat(trimmed);
        return hoursValue >= 0 && hoursValue <= 168;
    }


    /**
     * Checks whether full name passes length and character requirements.
     * Requires at least two words, each 2–50 characters, containing only letters, hyphens, and apostrophes.
     * @param {string} fullName Full name string to evaluate
     * @returns {boolean} true if valid, false otherwise
     */
    static isFullNameValid(fullName) {
        if (!fullName || typeof fullName !== "string") return false;
        const trimmed = fullName.trim();
        if (trimmed.length < 3 || trimmed.length > 100) return false;

        const parts = trimmed.split(/\s+/);
        if (parts.length < 2) return false;

        const regexPattern = /^[\p{L}\p{M}'-]+$/u;
        for (let i = 0; i < parts.length; i++) {
            if (parts[i].length < 2 || parts[i].length > 50 || !regexPattern.test(parts[i])) {
                return false;
            }
        }
        return true;
    }
}