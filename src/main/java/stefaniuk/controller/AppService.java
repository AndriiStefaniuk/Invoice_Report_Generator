package stefaniuk.controller;

import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import stefaniuk.data.*;
import stefaniuk.database.ReportEntryTableManager;
import stefaniuk.database.TokenTableManager;
import stefaniuk.database.UserTableManager;
import stefaniuk.database.PendingRegistrationsTableManager;
import stefaniuk.email.EmailSender;
import stefaniuk.exceptions.*;
import stefaniuk.security.VerificationCodeGenerator;
import stefaniuk.excel.ExcelFileWriter;
import stefaniuk.excel.ReportDataProvider;
import stefaniuk.security.TokenGenerator;
import stefaniuk.validation.InputValidator;


import java.time.LocalDate;
import java.util.List;


/**
 * class executing user requests, defines main logic what happens
 */
@Service
public class AppService {

    private final UserTableManager userTableManager;
    private final ReportEntryTableManager reportEntryTableManager;
    private final TokenTableManager tokenTableManager;
    private final PendingRegistrationsTableManager pendingRegistrationsTableManager;
    private final VerificationCodeGenerator verificationCodeGenerator;
    private final EmailSender emailSender;
    private final TokenGenerator tokenGenerator;
    private final InputValidator inputValidator;
    private final PasswordEncoder passwordEncoder;


    public AppService(UserTableManager userTableManager,
                      TokenTableManager tokenTableManager,
                      ReportEntryTableManager reportEntryTableManager,
                      PendingRegistrationsTableManager pendingRegistrationsTableManager,
                      VerificationCodeGenerator verificationCodeGenerator,
                      EmailSender emailSender,
                      TokenGenerator tokenGenerator,
                      InputValidator inputValidator,
                      PasswordEncoder passwordEncoder) {
        this.userTableManager = userTableManager;
        this.tokenTableManager = tokenTableManager;
        this.reportEntryTableManager = reportEntryTableManager;
        this.pendingRegistrationsTableManager = pendingRegistrationsTableManager;
        this.verificationCodeGenerator = verificationCodeGenerator;
        this.emailSender = emailSender;
        this.tokenGenerator = tokenGenerator;
        this.inputValidator = inputValidator;
        this.passwordEncoder = passwordEncoder;
    }


    /**
     * initiates the sign up process by storing a pending registration and sending a verification code email
     * @param userData populated UserRegistrationDto object representing the user settings (username, password, full name...)
     * @return String object representing the temporary pending token for email verification
     * @throws UserAlreadyExistsException if user account already exists in the database
     * @throws IllegalArgumentException if userData (passed as an argument) contains invalid username or password
     */
    public String signUp(UserRegistrationDto userData){
        UserRegistrationDto cleanedUserData = inputValidator.validateAndNormalizeSignUpData(userData);
        if (cleanedUserData == null) {
            throw new IllegalArgumentException("Service -> signUp(): userData is null or contains invalid fields");
        }
        if (userTableManager.doesUserExist(cleanedUserData)) {
            throw new UserAlreadyExistsException("Service -> signUp(): user already exists");
        }

        String pendingToken = tokenGenerator.generateToken();
        String verificationCode = verificationCodeGenerator.generateConfirmationCode();

        pendingRegistrationsTableManager.insertPendingRegistration(pendingToken, cleanedUserData, verificationCode);
        emailSender.sendConfirmationEmail(cleanedUserData.getUserName(), verificationCode);

        return pendingToken;
    }


    /**
     * verifies the email confirmation code for a pending registration and completes the sign up
     * @param pendingToken String object representing the 32 character temporary token returned by signUp
     * @param code String object representing the 6 character alphanumeric confirmation code entered by the user
     * @return SignInResponseDto object representing the auth token and user settings
     * @throws TokenExpiredException if the pending registration or verification code has expired
     * @throws UserAlreadyExistsException if the username/email was registered while waiting for verification
     * @throws InvalidVerificationCodeException if the submitted code does not match and attempts remain
     * @throws VerificationAttemptsExceededException if no verification attempts are left
     * @throws IllegalArgumentException if inputs are invalid or pending registration is not found
     */
    public SignInResponseDto verifyEmailAndSignUp(String pendingToken, String code){
        String validToken = inputValidator.getValidOrNullToken(pendingToken);
        String validCode = inputValidator.getValidOrNullVerificationCode(code);
        if (validToken == null || validCode == null) {
            throw new IllegalArgumentException("Service -> verifyEmailAndSignUp(): invalid inputs");
        }

        UserRegistrationDto pendingUserData = pendingRegistrationsTableManager.getPendingUserData(validToken);
        if (pendingUserData == null) {
            throw new IllegalArgumentException("Service -> verifyEmailAndSignUp(): pending registration not found");
        }

        if (pendingRegistrationsTableManager.isPendingExpired(validToken)) {
            pendingRegistrationsTableManager.deletePendingRegistration(validToken);
            throw new TokenExpiredException("Service -> verifyEmailAndSignUp(): verification code expired");
        }

        int attemptsLeft = pendingRegistrationsTableManager.getAttemptsLeft(validToken);
        if (attemptsLeft <= 0) {
            throw new VerificationAttemptsExceededException("Service -> verifyEmailAndSignUp(): no verification attempts left");
        }

        String storedHash = pendingRegistrationsTableManager.getVerificationCode(validToken);

        if (storedHash == null || !passwordEncoder.matches(validCode, storedHash)) {
            int remaining = pendingRegistrationsTableManager.decrementAttemptsLeft(validToken);
            if (remaining == -1) {
                if (pendingRegistrationsTableManager.isPendingExpired(validToken)) {
                    pendingRegistrationsTableManager.deletePendingRegistration(validToken);
                    throw new TokenExpiredException("Service -> verifyEmailAndSignUp(): verification code expired");
                }
                throw new VerificationAttemptsExceededException("Service -> verifyEmailAndSignUp(): no verification attempts left");
            }
            if (remaining == 0) {
                throw new VerificationAttemptsExceededException("Service -> verifyEmailAndSignUp(): invalid code, account verification is now blocked");
            }
            throw new InvalidVerificationCodeException("Service -> verifyEmailAndSignUp(): invalid code", remaining);
        }

        // re-check in case someone else registered the same username/email during the 5-minute window
        if (userTableManager.doesUserExist(pendingUserData)) {
            pendingRegistrationsTableManager.deletePendingRegistration(validToken);
            throw new UserAlreadyExistsException("Service -> verifyEmailAndSignUp(): user already exists");
        }

        // create entry in database containing user settings and remove the pending record
        userTableManager.signUp(pendingUserData);
        pendingRegistrationsTableManager.deletePendingRegistration(validToken);

        // signIn generates the token for user and returns the response DTO
        return this.signIn(new SignInDto(pendingUserData.getUserName(), pendingUserData.getPassword()));
    }


    /**
     * generates a new verification code for an existing pending registration and resends the confirmation email
     * @param pendingToken String object representing the 32 character temporary token returned by signUp
     * @throws IllegalArgumentException if pendingToken is invalid or no matching pending registration exists
     * @throws EmailDeliveryException if sending the verification email fails
     * @throws VerificationCodeCooldownException if cooldown on resending verification code is active
     */
    public void resendVerificationCode(String pendingToken) {
        String validToken = inputValidator.getValidOrNullToken(pendingToken);
        if (validToken == null) {
            throw new IllegalArgumentException("Service -> resendVerificationCode(): invalid pending token");
        }

        String newCode = verificationCodeGenerator.generateConfirmationCode();
        String email = pendingRegistrationsTableManager.refreshVerificationCode(validToken, newCode);
        if (email == null) {
            if (pendingRegistrationsTableManager.doesPendingRegistrationExist(validToken)) {
                throw new VerificationCodeCooldownException("Service -> resendVerificationCode(): please wait 60 seconds before requesting a new code");
            }
            throw new IllegalArgumentException("Service -> resendVerificationCode(): pending registration not found");
        }

        emailSender.sendConfirmationEmail(email, newCode);
    }

    /**
     * checks if the user with given info exists in the database
     * if it does, generates the token string and assigns it to the user
     * @param signInData SignInDto object containing the username and password
     * @return SignInResponseDto object representing the token (generated for the user) and user settings
     * @throws IllegalArgumentException if signInData (passed as an argument) contains invalid username or password
     * @throws UserNotFoundException if no user found in database
     */
    public SignInResponseDto signIn(SignInDto signInData){
        SignInDto cleanedSignInData = inputValidator.validateAndNormalizeSignInData(signInData);
        if (cleanedSignInData == null) {
            throw new IllegalArgumentException("Service -> signIn(): invalid username or password format");
        }

        int userId = userTableManager.getIDbyNameAndPassword(cleanedSignInData);
        if (userId <= 0) {
            throw new IllegalArgumentException("Service -> signIn(): invalid username or password (no such match found in the database)");
        }

        UserSettingsResponseDto userSettings = userTableManager.fetchUserSettingsDto(userId);
        if(userSettings == null){
            throw new UserNotFoundException("Service -> signIn(): user does not exist");
        }

        // assign the token to user and store it in table
        String token = tokenGenerator.generateToken();
        tokenTableManager.insertToken(token, userId);

        return new SignInResponseDto(userSettings, token);
    }


    /**
     * changes the row in database containing userSettings data
     * @param token the unique 32 character authentication token assigned to the user
     * @param userData UserRegistrationDto object containing updated user settings
     * @return UserSettingsResponseDto containing the user settings (to be displayed for the user)
     * @throws TokenExpiredException if token is expired
     * @throws IllegalArgumentException indicating failure to update settings (invalid updated user data)
     */
    public UserSettingsResponseDto updateUserSettings(String token, UserRegistrationDto userData){
        String validToken = inputValidator.getValidOrNullToken(token);
        UserRegistrationDto cleanedUserData = inputValidator.validateAndNormalizeSignUpData(userData);
        if (validToken == null || cleanedUserData == null) {
            throw new IllegalArgumentException("Service -> updateUserSettings(): invalid inputs");
        }

        int userId = getIdByToken(validToken);
        if (userId <= 0) {
            throw new TokenExpiredException("Service -> updateUserSettings(): invalid token");
        }
        userTableManager.updateUserSettings(userId, cleanedUserData);

        return this.getUserSettings(validToken);
    }



    /**
     * stores the new report entry in database
     * @param token the unique 32 character authentication token assigned to the user
     * @param reportData populated IncomingReportDataDto object representing data set by user
     * @throws TokenExpiredException if token is expired
     * @throws IllegalArgumentException if inputs are invalid
     * @throws ReportOverlapException if chosen period overlaps with existing reports
     */
    public void saveReport(String token, IncomingReportDataDto reportData){
        String validToken = inputValidator.getValidOrNullToken(token);
        IncomingReportDataDto cleanedReportData = inputValidator.validateAndNormalizeReportData(reportData);
        if (validToken == null || cleanedReportData == null) {
            throw new IllegalArgumentException("Service -> saveReport(): invalid inputs");
        }

        int userId = getIdByToken(validToken);
        if (userId <= 0) {
            // token might be expired, suggest sign in again
            throw new TokenExpiredException("Service -> saveReport(): invalid token");
        }

        UserSettings settings = userTableManager.fetchUserSettings(userId);
        if (settings == null) {
            throw new RuntimeException("Service -> saveReport(): user settings not found");
        }

        reportEntryTableManager.saveReportData(userId, cleanedReportData, settings.getHourlyRate());
    }



    /**
     * fetches the stored report and user settings from database and generates the Excel report
     * @param token unique 32 character authentication token assigned to the user
     * @param periodStartDate LocalDate object representing any day within the starting week of the report period
     * @throws TokenExpiredException if token is expired
     * @throws ReportNotFoundException if no report exists for the given period
     * @throws IllegalArgumentException if inputs are invalid
     */
    public byte[] generateReport(String token, LocalDate periodStartDate) {
        String validToken = inputValidator.getValidOrNullToken(token);
        LocalDate validStartDate = inputValidator.getValidOrNullPeriodStartDate(periodStartDate);
        if (validToken == null || validStartDate == null) {
            throw new IllegalArgumentException("Service -> generateReport(): invalid inputs");
        }

        int userId = getIdByToken(validToken);
        if (userId <= 0) {
            // token might be expired, suggest sign in again
            throw new TokenExpiredException("Service -> generateReport(): invalid token");
        }

        UserSettings settings = userTableManager.fetchUserSettings(userId);
        if (settings == null) {
            throw new RuntimeException("Service -> generateReport(): user settings not found");
        }

        OutgoingReportDataDto reportData = reportEntryTableManager.getReportByStartDate(userId, validStartDate);
        if (reportData == null) {
            throw new ReportNotFoundException("Service -> generateReport(): no report found for period starting " + validStartDate);
        }

        ReportDataProvider dataProvider = new ReportDataProvider(settings, reportData);
        ExcelFileWriter fileWriter = new ExcelFileWriter(dataProvider);
        return fileWriter.getReportBytes();
    }


    /**
     * ONLY UPDATES the record for specific report in database
     * @param token the unique 32 character authentication token assigned to the user
     * @param initialReportStartDate LocalDate object representing the first day of two week period
     *                               (the report covering this period will be updated)
     * @param updatedReportData IncomingReportDataDto object containing new data to be stored
     *                          NOTE: periodStartDate must be same as initialReportStartDate
     * @throws TokenExpiredException if token is expired
     * @throws IllegalArgumentException if inputs (arguments) are invalid or period is changed
     */
    public void updateReport(String token, LocalDate initialReportStartDate, IncomingReportDataDto updatedReportData){
        String validToken = inputValidator.getValidOrNullToken(token);
        LocalDate validInitialStartDate = inputValidator.getValidOrNullPeriodStartDate(initialReportStartDate);
        IncomingReportDataDto cleanedReportData = inputValidator.validateAndNormalizeReportData(updatedReportData);
        if (validToken == null || validInitialStartDate == null || cleanedReportData == null) {
            throw new IllegalArgumentException("Service -> updateReport(): invalid inputs");
        }

        if (!validInitialStartDate.equals(cleanedReportData.getPeriodStartDate())) {
            throw new IllegalArgumentException("Service -> updateReport(): report period start date cannot be changed");
        }

        int userId = getIdByToken(validToken);
        if (userId <= 0) {
            // token might be expired, suggest sign in again
            throw new TokenExpiredException("Service -> updateReport(): invalid token");
        }

        UserSettings settings = userTableManager.fetchUserSettings(userId);
        if (settings == null) {
            throw new RuntimeException("Service -> updateReport(): user settings not found");
        }

        reportEntryTableManager.updateReport(userId, validInitialStartDate, cleanedReportData, settings.getHourlyRate());
    }


    /**
     * deletes the existing report record for this specific user from the database
     * @param token the unique 32 character authentication token assigned to the user
     * @param periodStartDate start date of the period that should be deleted
     * @throws TokenExpiredException if token is expired
     * @throws IllegalArgumentException if inputs (arguments) are invalid
     */
    public void deleteReport(String token, LocalDate periodStartDate){
        String validToken = inputValidator.getValidOrNullToken(token);
        LocalDate validStartDate = inputValidator.getValidOrNullPeriodStartDate(periodStartDate);
        if (validToken == null || validStartDate == null) {
            throw new IllegalArgumentException("Service -> deleteReport(): invalid inputs");
        }

        int userId = getIdByToken(validToken);
        if (userId <= 0) {
            // token might be expired, suggest sign in again
            throw new TokenExpiredException("Service -> deleteReport(): invalid token");
        }

        reportEntryTableManager.deleteReport(userId, validStartDate);
    }


    /**
     * retrieves all reports stored in database for specific user
     * @param token unique 32 character authentication token assigned to the user
     * @return List of OutgoingReportDataDto objects representing all reports stored in the database for specific user
     * @throws TokenExpiredException if token is expired
     * @throws IllegalArgumentException if inputs (arguments) are invalid
     */
    public List<OutgoingReportDataDto> getAllReportList(String token){
        String validToken = inputValidator.getValidOrNullToken(token);
        if (validToken == null) {
            throw new IllegalArgumentException("Service -> getAllReportList(): invalid inputs");
        }

        int userId = getIdByToken(validToken);
        if (userId <= 0) {
            // token might be expired, suggest sign in again
            throw new TokenExpiredException("Service -> getAllReportList(): invalid token");
        }

        return reportEntryTableManager.getAllReportList(userId);
    }


    /**
     * fetches the user settings, such as user's full name, HST number, hourly rate... from database
     * @param token unique 32 character authentication token assigned to the user
     * @return populated UserSettingsResponseDto object or null if no user with provided ID is found
      * @throws TokenExpiredException if token is expired
      * @throws IllegalArgumentException if inputs (arguments) are invalid
     */
    public UserSettingsResponseDto getUserSettings(String token){
        String validToken = inputValidator.getValidOrNullToken(token);
        if (validToken == null) {
            throw new IllegalArgumentException("Service -> getUserSettings(): invalid inputs");
        }

        int userId = getIdByToken(validToken);
        if (userId <= 0) {
            // token might be expired, suggest sign in again
            throw new TokenExpiredException("Service -> getUserSettings(): invalid token");
        }

        return this.userTableManager.fetchUserSettingsDto(userId);
    }



    /**
     * FOR TESTING PURPOSES ONLY
     * fetches the user settings, such as user's full name, HST number, hourly rate... from database
     * @param userId int object representing the unique number (user identifier in database)
     * @return populated UserSettings object or null if no user with provided ID is found
     */
    public UserSettings getUserSettings(int userId){
        if (userId <= 0){
            return null;
        }
        return this.userTableManager.fetchUserSettings(userId);
    }


    /**
     * returns userId that corresponds to the provided token
     * Precondition: token is valid (validated via InputValidator)
     * @param token String object representing the 32 character long AlphaNumeric token
     * @return int object representing userId that corresponds to provided token, or -1 if no match found or token is expired
     */
    private int getIdByToken(String token){
        // despite precondition, i keep this if block for testing purposes
        if(token == null || token.isEmpty()){
            return -1;
        }

        try{
            return this.tokenTableManager.getUserId(token);
        } catch(IllegalStateException e){
            return -1;
        }
    }

}
