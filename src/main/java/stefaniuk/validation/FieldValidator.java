package stefaniuk.validation;

import java.time.DayOfWeek;
import java.time.LocalDate;
import java.time.temporal.TemporalAdjusters;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/**
 * Low-level, reusable validation and normalization rules for individual input fields.
 * Contains format, regex, range, and date checks (such as, email, phone, HST,
 * password, weekly hours, and report period dates) with no DTO dependencies.
 * intended to be invoked only by InputValidator
 */
class FieldValidator {

    private static final String SPECIAL_CHARACTERS = "!@#$%^&*()_-.";
    private static final Pattern EMAIL_PATTERN = Pattern.compile("^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\\.[a-zA-Z0-9-]{2,}$");
    private static final Pattern PHONE_PATTERN = Pattern.compile("^[2-9](?!11)\\d{2}[2-9](?!11)\\d{6}$");
    private static final Pattern ALL_SAME_DIGIT_PATTERN = Pattern.compile("^(\\d)\\1{9}$");
    private static final Pattern NAME_PATTERN = Pattern.compile("^[\\p{L}\\p{M}'-]+( [\\p{L}\\p{M}'-]+)*$");
    private static final Pattern HST_PATTERN = Pattern.compile("^\\d{9}[A-Z]{2}\\d{4}$");
    private static final Pattern LOCALITY_FLEXIBLE_PATTERN = Pattern.compile("^([^,]+?),?\\s+(AB|BC|MB|NB|NL|NS|NT|NU|ON|PE|QC|SK|YT)\\s+([A-Za-z]\\d[A-Za-z]\\s?\\d[A-Za-z]\\d)$", Pattern.CASE_INSENSITIVE);
    private static final Pattern POSTAL_ILLEGAL_LETTERS = Pattern.compile("[DFIOQU]");
    private static final Pattern POSTAL_ILLEGAL_START = Pattern.compile("^[WZ]");
    private static final Pattern CITY_PATTERN = Pattern.compile("^[\\p{sc=Latin}][\\p{sc=Latin}.' -]*[\\p{sc=Latin}.]$");
    private static final Pattern CITY_REPEATED_DELIM = Pattern.compile("(['. -])\\1");
    private final String alphaNumericCharacters = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789";
    private final int tokenLength = 32;
    private static final String VERIFICATION_CODE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
    private static final int VERIFICATION_CODE_LENGTH = 6;
    private static final double MAX_WEEKLY_HOURS = 168.0;


    /**
     * Validates and normalizes a username (email address)
     * Precondition: rawUserName is not null and at least one character long
     * @param rawUserName raw username/email string from the client
     * @return String object representing the cleaned valid username, or null if invalid
     */
    public String getValidOrNullUsername(String rawUserName) {
        String cleaned = rawUserName.trim().toLowerCase();
        if (cleaned.length() < 5 || cleaned.length() > 256) {
            return null;
        }
        if (cleaned.contains("..")) {
            return null;
        }
        if (!EMAIL_PATTERN.matcher(cleaned).matches()) {
            return null;
        }
        return cleaned;
    }



    /**
     * Validates a password without trimming whitespace or altering character casing
     * Precondition: rawPassword is not null and at least one character long
     * @param rawPassword raw password string from the client
     * @return String object representing the original password unchanged if valid, or null if invalid
     */
    public String getValidOrNullPassword(String rawPassword) {
        if (rawPassword.length() < 8) {
            return null;
        }

        boolean containsDigit = false;
        boolean containsSpecialChar = false;

        for (int i = 0; i < rawPassword.length(); i++) {
            char ch = rawPassword.charAt(i);
            if (ch >= '0' && ch <= '9') {
                containsDigit = true;
            } else if (SPECIAL_CHARACTERS.indexOf(ch) >= 0) {
                containsSpecialChar = true;
            }
        }

        if (containsDigit && containsSpecialChar) {
            return rawPassword;
        }
        return null;
    }



    /**
     * Validates and normalizes a phone number
     * Precondition: rawPhoneNumber is not null and at least one character long
     * @param rawPhoneNumber raw phone number string from the client
     * @return String object representing the cleaned valid phone number, or null if invalid
     */
    public String getValidOrNullPhoneNumber(String rawPhoneNumber) {
        String cleaned = rawPhoneNumber.trim();
        if (cleaned.startsWith("+")) {
            cleaned = cleaned.substring(1);
        }
        cleaned = cleaned.replaceAll("[\\s\\-().]", "");

        if (!cleaned.matches("^\\d+$")) {
            return null;
        }
        if (cleaned.length() == 11 && cleaned.startsWith("1")) {
            cleaned = cleaned.substring(1);
        }
        if (cleaned.length() != 10) {
            return null;
        }

        if (!PHONE_PATTERN.matcher(cleaned).matches() || ALL_SAME_DIGIT_PATTERN.matcher(cleaned).matches()) {
            return null;
        }

        return cleaned.substring(0, 3) + "-" + cleaned.substring(3, 6) + "-" + cleaned.substring(6);
    }



    /**
     * Validates and normalizes a user's full name
     * Precondition: rawFullName is not null and at least one character long
     * @param rawFullName raw full name string from the client
     * @return String object representing the cleaned valid full name, or null if invalid
     */
    public String getValidOrNullFullName(String rawFullName) {
        String trimmed = rawFullName.trim();
        if (trimmed.length() < 3 || trimmed.length() >= 100) {
            return null;
        }

        String[] nameParts = trimmed.split("\\s+");
        if (nameParts.length < 2) {
            return null;
        }

        if (!NAME_PATTERN.matcher(trimmed).matches()) {
            return null;
        }

        return formatName(trimmed);
    }



    /**
     * Validates and normalizes a "|" delimited home address separating street-level and locality-level parts
     * Precondition: rawHomeAddress is not null and at least one character long
     * @param rawHomeAddress raw home address string from the client
     * @return String object representing the cleaned valid home address, or null if invalid
     */
    public String getValidOrNullHomeAddress(String rawHomeAddress) {
        String trimmed = rawHomeAddress.trim();
        String[] sections = trimmed.split("\\|", -1);
        if (sections.length != 2) {
            return null;
        }

        String streetPart = sections[0].trim().replaceAll("\\s+", " ");
        String localityPart = sections[1].trim().replaceAll("\\s+", " ");
        if (streetPart.isEmpty() || localityPart.isEmpty()) {
            return null;
        }

        Matcher matcher = LOCALITY_FLEXIBLE_PATTERN.matcher(localityPart);
        if (!matcher.matches()) {
            return null;
        }

        String rawCity = matcher.group(1).trim();
        String province = matcher.group(2).toUpperCase();
        String postalRaw = matcher.group(3).replaceAll("\\s+", "").toUpperCase();

        if (rawCity.length() < 2 || rawCity.length() > 60
                || CITY_REPEATED_DELIM.matcher(rawCity).find()
                || !CITY_PATTERN.matcher(rawCity).matches()) {
            return null;
        }

        if (postalRaw.length() != 6
                || POSTAL_ILLEGAL_LETTERS.matcher(postalRaw).find()
                || POSTAL_ILLEGAL_START.matcher(postalRaw).find()) {
            return null;
        }

        String city = formatName(rawCity);
        String formattedPostal = postalRaw.substring(0, 3) + " " + postalRaw.substring(3);
        return streetPart + "|" + city + ", " + province + " " + formattedPostal;
    }



    /**
     * Validates and normalizes an HST number
     * Precondition: rawHSTNumber is not null and at least one character long
     * @param rawHSTNumber raw HST number string from the client
     * @return String object representing the cleaned valid HST number, or null if invalid
     */
    public String getValidOrNullHSTNumber(String rawHSTNumber) {
        String cleaned = rawHSTNumber.replace(" ", "").replace("-", "").toUpperCase();

        Matcher matcher = HST_PATTERN.matcher(cleaned);
        if (matcher.matches()) return cleaned;
        else return null;
    }



    /**
     * Validates an hourly rate, ensuring it is finite, positive, and has at most two decimal places
     * Precondition: rawHourlyRate is positive double
     * @param rawHourlyRate raw hourly rate value from the client
     * @return Double object representing the valid hourly rate, or null otherwise
     */
    public Double getValidOrNullHourlyRate(double rawHourlyRate) {
        if (!Double.isFinite(rawHourlyRate) || rawHourlyRate <= 0) {
            return null;
        }

        String hourlyRate = String.valueOf(rawHourlyRate);
        if (hourlyRate.contains("E") || hourlyRate.contains("e")) { // scientific notation like 1.0E-5
            return null;
        }

        String[] parts = hourlyRate.split("\\.");
        if (parts.length == 1) {
            return rawHourlyRate;
        }

        String decimals = parts[1];
        while (decimals.endsWith("0")) {
            decimals = decimals.substring(0, decimals.length() - 1);
        }

        return decimals.length() <= 2 ? rawHourlyRate : null;
    }



    /**
     * Checks whether token meets the following requirements:
     * - 32 characters long
     * - contain only English upper and lower case letters and numbers
     *
     * @param token String object representing the token given by client
     * @return String object representing the valid token or null if token is invalid
     */
    public String getValidOrNullToken(String token) {
        if (token == null || token.length() != tokenLength) {
            return null;
        }

        for (char c : token.toCharArray()) {
            if (!alphaNumericCharacters.contains(String.valueOf(c))) {
                return null;
            }
        }
        return token;
    }


    /**
     * Validates and normalizes a 6-character confirmation code.
     * Precondition: rawCode is not null and not blank
     * @param rawCode raw verification code entered by the user
     * @return trimmed uppercase 6-character code, or null if invalid
     */
    public String getValidOrNullVerificationCode(String rawCode) {
        String cleaned = rawCode.trim().toUpperCase();
        if (cleaned.length() != VERIFICATION_CODE_LENGTH) {
            return null;
        }

        for (int i = 0; i < cleaned.length(); i++) {
            if (VERIFICATION_CODE_ALPHABET.indexOf(cleaned.charAt(i)) < 0) {
                return null;
            }
        }
        return cleaned;
    }


    /**
     * Validates that a report period start date is not null and that its two-week period
     * (Monday of the selected week through the following Sunday) has already ended
     * @param rawDate raw LocalDate from the client
     * @return the Monday of the valid period, or null otherwise if the period has ended, or null otherwise
     */
    public LocalDate getValidOrNullPeriodStartDate(LocalDate rawDate) {
        if (rawDate == null) {
            return null;
        }

        LocalDate periodMonday = rawDate.with(TemporalAdjusters.previousOrSame(DayOfWeek.MONDAY));
        LocalDate periodSunday = periodMonday.plusDays(13);
        LocalDate today = LocalDate.now();

        if (periodSunday.isAfter(today)) {
            return null;
        }
        return periodMonday;
    }



    /**
     * Validates that weekly hours value is finite, between 0 and 168 inclusive and at most two decimal places
     * @param rawHours raw weekly hours value from the client
     * @return Double representing the valid hours, or null otherwise
     */
    public Double getValidOrNullWeeklyHours(double rawHours) {
        if (!Double.isFinite(rawHours) || rawHours < 0 || rawHours > MAX_WEEKLY_HOURS) {
            return null;
        }

        String hoursStr = String.valueOf(rawHours);
        if (hoursStr.contains("E") || hoursStr.contains("e")) {
            return null;
        }

        String[] parts = hoursStr.split("\\.");
        if (parts.length == 1) {
            return rawHours;
        }

        String decimals = parts[1];
        while (decimals.endsWith("0")) {
            decimals = decimals.substring(0, decimals.length() - 1);
        }

        return decimals.length() <= 2 ? rawHours : null;
    }



    /**
     * Validates and trims a non-blank text field (used for site addresses and work items).
     * @param rawText raw string from the client
     * @return trimmed non-empty string, or null if null or blank
     */
    public String getValidOrNullNonBlankText(String rawText) {
        if (rawText == null) {
            return null;
        }
        String trimmed = rawText.trim();
        return trimmed.isEmpty() ? null : trimmed;
    }


    /**
     * Formats name into title case across spaces, hyphens, and apostrophes
     * Precondition: name is not null and trimmed of leading/trailing whitespace
     * @param name raw full name string to format
     * @return String object representing the name in title case
     */
    private String formatName(String name) {
        String[] words = name.toLowerCase().split("\\s+");
        for (int i = 0; i < words.length; i++) {
            words[i] = capitalizeWithDelimiters(words[i]);
        }
        return String.join(" ", words);
    }



    /**
     * Capitalizes parts of a single word separated by hyphens or apostrophes while keeping "'s" lowercase
     * Precondition: word is not null
     * @param word single lowercase word that may contain hyphens or apostrophes
     * @return String object representing the word with appropriate segments capitalized
     */
    private String capitalizeWithDelimiters(String word) {
        String[] parts = word.toLowerCase().split("(?<=['-])|(?=['-])");
        for (int i = 0; i < parts.length; i++) {
            if (parts[i].equals("'") || parts[i].equals("-")) {
                continue;
            }
            if (parts[i].equals("s") && i > 0 && parts[i - 1].equals("'")) {
                continue;
            }
            if (!parts[i].isEmpty()) {
                parts[i] = parts[i].substring(0, 1).toUpperCase() + parts[i].substring(1);
            }
        }
        return String.join("", parts);
    }



}