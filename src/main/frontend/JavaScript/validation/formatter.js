/**
 * Helper class used to provide cleaned inputs.
 * Takes raw input from the field and outputs the cleaned format ready to be sent to server
 */
export class Formatter {

    /**
     * Capitalizes the first letter of a single word and converts the remainder to lowercase
     * Returns an empty string if input is falsy or not a string
     * @param {string} word word to capitalize
     * @returns {string} The capitalized word, or an empty string if input is invalid
     */
    static capitalizeWord(word) {
        if (!word || typeof word !== "string") return "";
        return word.slice(0, 1).toUpperCase() + word.slice(1).toLowerCase();
    }


    /**
     * Converts string into Title case.
     * Capitalizes first letter of each word keeping the rest in lower case
     * Capitalizes words after dash and apostrophe, keeping the delimiter
     * Trims string, keeps one space between each word
     * Returns an empty string if input is falsy or not a string
     * @param {string} string raw string to turn into Title case
     * @returns {string} string in title case, or an empty string if argument is invalid
     */
    static toTitleCase(string) {
        if (!string || typeof string !== "string") return "";

        let words = string.trim().toLowerCase().split(/\s+/);

        for (let i = 0; i < words.length; i++) {
            let parts = words[i].split(/([-'])/g);
            for (let j = 0; j < parts.length; j++) {
                if (parts[j] === "s" && parts[Math.max(0, j - 1)] === "'") {
                    // keep possessive 's lowercase
                } else {
                    parts[j] = Formatter.capitalizeWord(parts[j]);
                }
                words[i] = parts.join("");
            }
        }
        return words.join(" ");
    }


    /**
     * Returns name with all parts capitalized
     * Returns an empty string if input is falsy or not a string
     * @param {string} name
     * @returns {string} Name in title case, or an empty string if input is invalid
     */
    static formatName(name) {
        if (!name || typeof name !== "string") return "";
        let parts = name.trim().split("'");

        for (let i = 0; i < parts.length; i++) {
            let hyphenParts = parts[i].split("-");

            for (let j = 0; j < hyphenParts.length; j++) {
                let spaceParts = hyphenParts[j].split(" ");

                for (let k = 0; k < spaceParts.length; k++) {
                    spaceParts[k] = Formatter.toTitleCase(spaceParts[k]);
                }

                hyphenParts[j] = spaceParts.join(" ");
            }

            parts[i] = hyphenParts.join("-");
        }

        return parts.join("'");
    }


    /**
     * Returns user's first name followed by space and last name, both in title case.
     * Treats any falsy or non string argument as an empty string and trims the result
     * @param {string} firstName
     * @param {string} lastName
     * @returns {string} First and last name separated with space, or an empty string if both are invalid
     */
    static getFullName(firstName, lastName) {
        let first = Formatter.formatName(firstName);
        let last = Formatter.formatName(lastName);

        return (first + " " + last).trim();
    }


    /**
     * Returns phone number in format XXX XXX XXXX using dashes
     * Precondition: phone number passes Validator.isPhoneNumberValid check
     * Returns an empty string if input is falsy or not a string
     * @param {string} phoneNumber
     * @returns {string} Formatted phone number, or an empty string if input is invalid
     */
    static getPhoneNumber(phoneNumber) {
        if (!phoneNumber || typeof phoneNumber !== "string") return "";

        let cleaned = phoneNumber.trim();
        if (cleaned.startsWith("+")) {
            cleaned = cleaned.slice(1);
        }
        cleaned = cleaned.replaceAll(/[\s\-().]/g, "");

        if (cleaned.length === 11 && cleaned.startsWith("1")) {
            cleaned = cleaned.slice(1);
        }
        return cleaned.slice(0, 3) + "-" + cleaned.slice(3, 6) + "-" + cleaned.slice(6);
    }



    /**
     * Normalizes and formats address line containing unit, apartment, or suite information
     *   Trims leading and trailing whitespace
     *   Deletes multiple spaces into a single space
     *   Capitalizes standard English/French descriptor words to title case
     *   Forces any part containing numbers and letters to uppercase
     *   Forces recognized non numeric abbreviations to full uppercase (like, "ph" -> "PH" for Penthouse)
     * Returns an empty string if input is falsy or not a string
     * @param {string} unit raw unit or apartment input string
     * @returns {string} normalized unit string, or an empty string if input is invalid
     */
    static capitalizeUnit(unit) {
        if (!unit || typeof unit !== "string") return "";

        let parts = unit.trim().toLowerCase().split(/\s+/);
        for (let i = 0; i < parts.length; i++) {
            if (parts[i] === "ph") {
                parts[i] = parts[i].toUpperCase();
            } else if (/\d/.test(parts[i])) {
                parts[i] = parts[i].toUpperCase();
            } else {
                parts[i] = Formatter.toTitleCase(parts[i]);
            }
        }
        return parts.join(" ").replace(/[,.]/g, "");
    }



    /**
     * Normalizes and formats the primary street address line (building number, street name, street type, and direction).
     * Rules:
     *   Strips leading and trailing whitespace;
     *   Turns multiple consecutive spaces into a single space
     *   Keeps numeric values untouched
     *   Uppercases any letter following the numbers
     *   Turns street name into title case, keeping hyphens and apostrophes ("ivano frankivsk" -> "Ivano Frankivsk")
     *   Standardizes single and double letter directional letters to uppercase
     *   Capitalizes standard street types to title case
     * Returns an empty string if input is null, undefined, empty, or not a string
     * @param {string} streetAddress raw input containing the civic number and street name
     * @returns {string} standardized street address line, or an empty string if input is invalid
     */
    static capitalizeStreet(streetAddress) {
        if (!streetAddress || typeof streetAddress !== "string") return "";

        streetAddress = streetAddress.toLowerCase().replace(/[\s,.]+/g, " ").trim();
        let parts = streetAddress.split(" ");
        for (let i = 0; i < parts.length; i++) {
            if (/^\d+st$|^\d+nd$|^\d+rd$|^\d+th$/.test(parts[i])) {
                parts[i] = parts[i].toLowerCase();
            } else if (parts[i].includes("'")) {
                parts[i] = parts[i].split("'").map(Formatter.toTitleCase).join("'");
            } else if (parts[i].includes("-")) {
                parts[i] = parts[i].split("-").map(Formatter.toTitleCase).join("-");
            } else if (/^n$|^ne$|^e$|^se$|^s$|^sw$|^w$|^nw$/.test(parts[i])) {
                parts[i] = parts[i].toUpperCase();
            } else if (/\d+/.test(parts[i])) {
                parts[i] = parts[i].toUpperCase();
            } else {
                parts[i] = Formatter.toTitleCase(parts[i]);
            }
        }
        return parts.join(" ");
    }



    /**
     * Returns standardized postal code in format "A0A A0A"
     * Precondition: postal code passes Validator.isPostalCodeValid check
     * Returns an empty string if input is falsy or not a string
     * @param {string} postalCode
     * @returns {string} Standardized postal code, or an empty string if input is invalid
     */
    static getPostalCode(postalCode) {
        if (!postalCode || typeof postalCode !== "string") return "";

        postalCode = postalCode.toUpperCase().replace(/\s+/g, "");
        return postalCode.slice(0, 3) + " " + postalCode.slice(3, postalCode.length);
    }



    /**
     * Returns a formatted home address line
     * Example with unit: "4200 University Ave, Unit 12|Mississauga, ON L5L 1C6"
     * Example without unit: "4200 University Ave|Mississauga, ON L5L 1C6"
     * Precondition: all fields related to the address must be valid and filled in (addressLine2Raw is optional)
     * Treats any falsy or non string argument as an empty string
     * @param {string} streetAddressRaw
     * @param {string} addressLine2Raw
     * @param {string} cityRaw
     * @param {string} province
     * @param {string} postalCodeRaw
     * @returns {string}
     */
    static getHomeAddress(streetAddressRaw, addressLine2Raw, cityRaw, province, postalCodeRaw) {
        let streetAddress = Formatter.capitalizeStreet(streetAddressRaw);
        let addressLineTwo = Formatter.capitalizeUnit(addressLine2Raw);
        let city = Formatter.toTitleCase(cityRaw);
        let safeProvince = typeof province === "string" ? province.trim() : "";
        let postalCode = Formatter.getPostalCode(postalCodeRaw);

        let fullStreet = streetAddress;
        if (addressLineTwo !== "") {
            fullStreet = streetAddress + ", " + addressLineTwo;
        }

        return fullStreet + "|" + city + ", " + safeProvince + " " + postalCode;
    }



    /**
     * Returns HST number trimmed, with all spaces and dashes removed
     * Precondition: HST number passes Validator.isHSTValid check
     * Returns an empty string if input is falsy or not a string
     * @param {string} hstNumber
     * @returns {string} Cleaned HST number, or an empty string if input is invalid
     */
    static getHSTNumber(hstNumber) {
        if (!hstNumber || typeof hstNumber !== "string") return "";

        return hstNumber.replaceAll(/\s/g, "").replaceAll("-", "").toUpperCase();
    }
}