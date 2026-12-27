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


    /**
     * Converts a Date object into ISO string format "YYYY MM DD" separated by dashes using local time
     * @param {Date} date Date object to format
     * @returns {string} Date formatted as ISO string, or an empty string if input is invalid
     */
    static formatDateToIso(date) {
        if (!(date instanceof Date) || Number.isNaN(date.getTime())) {
            return "";
        }

        const year = date.getFullYear();
        // turn the zero indexed month into 2 digit month representation
        const month = String(date.getMonth() + 1).padStart(2, "0");
        const day = String(date.getDate()).padStart(2, "0");
        return year + "-" + month + "-" + day;
    }


    /**
     * Normalizes a string for flexible matching by turning it to lower case and stripping
     * all whitespace and punctuation characters
     * @param {string} value Raw string to normalize
     * @returns {string} Lowercase alphanumeric string without spaces or punctuation
     *                   or "" if input is falsy or not a string
     */
    static normalizeForSearch(value) {
        if (!value || typeof value !== "string") {
            return "";
        }

        return value.toLowerCase().replace(/[\s\p{P}\p{S}]+/gu, "");
    }



    /**
     * Builds the JSON object matching IncomingReportDataDto on the server:
     *   sites: [{ site_address, work_done }]
     *   period_start_date: ISO date string
     *   first_week_hours: number
     *   second_week_hours: number
     * Precondition: all fields must be validated by Validator before calling
     * Treats non array sitesList as empty and non string text inputs as empty strings
     * Returns NaN for first_week_hours or second_week_hours if the corresponding hour input cannot be parsed as a number
     * @param {Array<{ address: string, workDone: string[] }>} sitesList
     * @param {string} periodStartDate
     * @param {string|number} firstWeekHours
     * @param {string|number} secondWeekHours
     * @returns {Object} Report data ready to be serialized as JSON
     */
    static formatReportData(sitesList, periodStartDate, firstWeekHours, secondWeekHours) {
        const formattedSites = [];

        if (Array.isArray(sitesList)) {
            for (let i = 0; i < sitesList.length; i++) {
                const site = sitesList[i];
                const cleanedWork = [];
                if (site && Array.isArray(site.workDone)) {
                    for (let j = 0; j < site.workDone.length; j++) {
                        if (typeof site.workDone[j] === "string") {
                            cleanedWork.push(site.workDone[j].trim());
                        }
                    }
                }

                formattedSites.push({
                    "site_address": site && typeof site.address === "string" ? site.address.trim() : "",
                    "work_done": cleanedWork });
            }
        }

        return {
            "sites": formattedSites,
            "period_start_date": typeof periodStartDate === "string" ? periodStartDate.trim() : "",
            "first_week_hours": parseFloat(String(firstWeekHours).trim()),
            "second_week_hours": parseFloat(String(secondWeekHours).trim())
        };
    }


    /**
     * Formats the first week (Monday–Sunday) date range of a two-week report period
     * Returns "Month Day - Month Day" for English, or "Day Month - Day Month" for other languages
     * @param {string} periodStartDate Start date of the two week report period (must be a Monday) in "YYYY-MM-DD" format
     * @param {string} language Active language code ("en", "fr", or "uk")
     * @param {Object} months Dictionary mapping "1"..."12" to short month names
     * @returns {string} Formatted date range, or "" if inputs are invalid
     */
    static getFirstWeekRange(months, periodStartDate, language) {
        if (!months || !periodStartDate) return "";

        const parts = periodStartDate.split("-");
        const year = parts[0];
        const month = parts[1];
        const day = parts[2];

        if (!year || !month || !day) return "";

        const start = new Date(Number(year), Number(month) - 1, Number(day));
        const end = new Date(start);
        end.setDate(end.getDate() + 6);

        const startMonthKey = String(start.getMonth() + 1);
        const endMonthKey = String(end.getMonth() + 1);
        const startDay = start.getDate();
        const endDay = end.getDate();

        if (language === "en") {
            return `${months[startMonthKey]} ${startDay} - ${months[endMonthKey]} ${endDay}`;
        } else {
            return `${startDay} ${months[startMonthKey]} - ${endDay} ${months[endMonthKey]}`;
        }
    }



    /**
     * Formats the second week (Monday–Sunday) date range of a two-week report period
     * Returns "Month Day - Month Day" for English, or "Day Month - Day Month" for other languages
     * @param {Object} months Dictionary mapping "1"..."12" to short month names
     * @param {string} periodStartDate Start date of the two-week report period (must be a Monday) in "YYYY-MM-DD" format
     * @param {string} language Active language code ("en", "fr", or "uk")
     * @returns {string} Formatted date range, or "" if inputs are invalid
     */
    static getSecondWeekRange(months, periodStartDate, language) {
        if (!months || !periodStartDate) return "";

        const parts = periodStartDate.split("-");
        const year = parts[0];
        const month = parts[1];
        const day = parts[2];

        if (!year || !month || !day) return "";

        const start = new Date(Number(year), Number(month) - 1, Number(day));
        start.setDate(start.getDate() + 7);

        const end = new Date(start);
        end.setDate(end.getDate() + 6);

        const startMonthKey = String(start.getMonth() + 1);
        const endMonthKey = String(end.getMonth() + 1);
        const startDay = start.getDate();
        const endDay = end.getDate();

        if (language === "en") {
            return `${months[startMonthKey]} ${startDay} - ${months[endMonthKey]} ${endDay}`;
        } else {
            return `${startDay} ${months[startMonthKey]} - ${endDay} ${months[endMonthKey]}`;
        }
    }


    /**
     * Formats a numeric string as a USD string with commas  ("1234.56" -> "$1,234.56")
     * @param {string} amount String object representing the numeric amount
     * @returns {string} formatted string, or an empty string if invalid
     */
    static getFormatedTotalEarned(amount){
        if(typeof(amount) !== "string" || !amount) return ""

        const parts = amount.split(".")

        if(parts.length > 2) return ""

        let wholePart = parts[0]
        let formatedWhole = ""

        while (wholePart.length > 3){
            formatedWhole = "," + wholePart.slice(wholePart.length - 3 ,wholePart.length) + formatedWhole
            wholePart = wholePart.slice(0, wholePart.length - 3)
        }
        formatedWhole = wholePart + formatedWhole

        return parts.length > 1 ? "$" + formatedWhole + "." + parts[1] : "$" + formatedWhole
    }


    /**
     * Formats an ISO date string (YYYY-MM-DD) into a display string
     * @param {Object<string, string>} months Mapping of month numbers (1-12) to month names
     * @param {string} periodStartDate The ISO date string to format
     * @param {string} language The active language code (such as "en", "fr", "uk").
     * @returns {string} The formatted date string, or an empty string if invalid
     */
    static formatIsoToDisplayDate(months, periodStartDate, language){
        if (!months || !periodStartDate) return "";

        const parts = periodStartDate.split("-");
        const year = Number(parts[0]);
        const month = Number(parts[1]);
        const day = Number(parts[2]);

        if (!year || !month || !day || Number.isNaN(year) || Number.isNaN(month) || Number.isNaN(day)) return "";

        if (language === "en") {
            return `${months[month]} ${day}, ${year}`;
        } else {
            return `${day} ${months[month]} ${year}`;
        }
    }
}