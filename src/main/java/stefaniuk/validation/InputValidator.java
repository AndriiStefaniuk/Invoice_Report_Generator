package stefaniuk.validation;

import org.springframework.stereotype.Component;
import stefaniuk.data.IncomingReportDataDto;
import stefaniuk.data.SignInDto;
import stefaniuk.data.SiteWorkDto;
import stefaniuk.data.UserRegistrationDto;

import java.lang.reflect.Field;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.List;
import java.util.Objects;

/**
 * High-level validator for complete incoming request objects and DTOs
 * (such as, sign-up data, user settings, and report payloads).
 * Enforces required-field checks and composes individual rules from FieldValidators
 */
@Component
public class InputValidator {

    private final FieldValidator fieldValidator;

    public InputValidator(){
        this.fieldValidator = new FieldValidator();
    }


    /**
     * Validates and normalizes an incoming sign-up registration payload using FieldValidators
     * Non-password text fields are trimmed and normalized according to their respective rules
     * the password field is validated without modifying its whitespace or casing.
     *
     * @param userData raw UserRegistrationDto received from the client
     * @return a new cleaned UserRegistrationDto if all checks pass,
     *         or null if userData is null or any required field is missing or invalid
     * @throws IllegalStateException if field of userData cannot be accessed
     */
    public UserRegistrationDto validateAndNormalizeSignUpData(UserRegistrationDto userData) {
        if (userData == null) return null;

        for(Field field : userData.getClass().getDeclaredFields()){
            field.setAccessible(true);
            try {
                Object value = field.get(userData);
                if (value == null) return null;
                if ((field.getType() == double.class) && (Double) value <= 0) return null;
            } catch (IllegalAccessException e) {
                throw new IllegalStateException("Failed to access field: " + field.getName(), e);
            }
        }
        String username = fieldValidator.getValidOrNullUsername(userData.getUserName());
        String password = fieldValidator.getValidOrNullPassword(userData.getPassword());
        String phoneNumber = fieldValidator.getValidOrNullPhoneNumber(userData.getPhoneNumber());
        String fullName = fieldValidator.getValidOrNullFullName(userData.getFullName());
        String homeAddress = fieldValidator.getValidOrNullHomeAddress(userData.getHomeAddress());
        String HSTNumber = fieldValidator.getValidOrNullHSTNumber(userData.getHstNumber());
        Double hourlyRate = fieldValidator.getValidOrNullHourlyRate(userData.getHourlyRate());

        if(areFieldsValid(username, password, phoneNumber, fullName, homeAddress, HSTNumber, hourlyRate)){
            return new UserRegistrationDto(username, password, phoneNumber, fullName, homeAddress, HSTNumber, hourlyRate);
        }
        return null;
    }



    /**
     * Validates and normalizes an incoming sign in payload using FieldValidator
     * the username is trimmed and turned to lowercase
     * the password is validated without affecting whitespace or casing
     * @param signInData raw SignInDto received from the client
     * @return a new cleaned SignInDto if both fields are valid or null otherwise
     */
    public SignInDto validateAndNormalizeSignInData(SignInDto signInData) {
        if (signInData == null
                || signInData.getUserName() == null || signInData.getUserName().isBlank()
                || signInData.getPassword() == null || signInData.getPassword().isEmpty()) {
            return null;
        }

        String username = fieldValidator.getValidOrNullUsername(signInData.getUserName());
        String password = fieldValidator.getValidOrNullPassword(signInData.getPassword());

        if (areFieldsValid(username, password)) {
            return new SignInDto(username, password);
        }
        return null;
    }


    /**
     * Validates and normalizes an incoming report payload using FieldValidator.
     * @param reportData raw IncomingReportDataDto received from the client
     * @return a new cleaned IncomingReportDataDto if all checks pass or null otherwise
     */
    public IncomingReportDataDto validateAndNormalizeReportData(IncomingReportDataDto reportData) {
        if (reportData == null || reportData.getSites() == null || reportData.getSites().isEmpty()) {
            return null;
        }

        LocalDate validStartDate = fieldValidator.getValidOrNullPeriodStartDate(reportData.getPeriodStartDate());
        Double validFirstWeekHours = fieldValidator.getValidOrNullWeeklyHours(reportData.getFirstWeekHours());
        Double validSecondWeekHours = fieldValidator.getValidOrNullWeeklyHours(reportData.getSecondWeekHours());

        if (!areFieldsValid(validStartDate, validFirstWeekHours, validSecondWeekHours)) {
            return null;
        }

        List<SiteWorkDto> cleanedSites = new ArrayList<>();
        for (SiteWorkDto site : reportData.getSites()) {
            if (site == null || site.getWorkDone() == null || site.getWorkDone().isEmpty()) {
                return null;
            }

            String validAddress = fieldValidator.getValidOrNullNonBlankText(site.getSiteAddress());
            if (validAddress == null) {
                return null;
            }

            List<String> cleanedWork = new ArrayList<>();
            for (String workItem : site.getWorkDone()) {
                String validWork = fieldValidator.getValidOrNullNonBlankText(workItem);
                if (validWork == null) {
                    return null;
                }
                cleanedWork.add(validWork);
            }

            cleanedSites.add(new SiteWorkDto(validAddress, cleanedWork));
        }

        return new IncomingReportDataDto(cleanedSites, validStartDate, validFirstWeekHours, validSecondWeekHours);
    }



    /**
     * Validates that the report period start date is non-null and its two-week period has ended
     * @param periodStartDate raw LocalDate from the client
     * @return valid LocalDate if the period has ended, or null otherwise
     */
    public LocalDate getValidOrNullPeriodStartDate(LocalDate periodStartDate) {
        if (periodStartDate == null) {
            return null;
        }
        return fieldValidator.getValidOrNullPeriodStartDate(periodStartDate);
    }



    /**
     * Validates the token format using FieldValidator.
     * @param token String representing the raw token to validate
     * @return validated token String if valid, or null if invalid
     */
    public String getValidOrNullToken(String token) {
        if (token == null || token.isBlank()) {
            return null;
        }
        return fieldValidator.getValidOrNullToken(token);
    }


    /**
     * Validates and normalizes the email verification code using FieldValidator.
     * @param code String representing the raw confirmation code entered by the user
     * @return normalized uppercase code String if valid, or null if invalid
     */
    public String getValidOrNullVerificationCode(String code) {
        if (code == null || code.isBlank()) {
            return null;
        }
        return fieldValidator.getValidOrNullVerificationCode(code);
    }


    /**
     * Checks if all provided values are non-null
     * Precondition: arguments are the normalized results returned by FieldValidator's methods
     * @param cleanedValues varargs array of validated/normalized field values
     * @return true if every element is non-null (or no arguments are passed) and false otherwise
     */
    private boolean areFieldsValid(Object... cleanedValues) {
        return cleanedValues != null && Arrays.stream(cleanedValues).allMatch(Objects::nonNull);
    }


}
