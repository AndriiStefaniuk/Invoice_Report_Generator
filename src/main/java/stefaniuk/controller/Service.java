package stefaniuk.controller;

import stefaniuk.data.*;
import stefaniuk.database.ReportEntryTableManager;
import stefaniuk.database.TokenTableManager;
import stefaniuk.database.UserTableManager;
import stefaniuk.database.PendingRegistrationsTableManager;
import stefaniuk.email.EmailSender;
import stefaniuk.email.VerificationCodeGenerator;
import stefaniuk.excel.ExcelFileWriter;
import stefaniuk.excel.ReportDataProvider;
import stefaniuk.exceptions.ReportOverlapException;
import stefaniuk.exceptions.TokenExpiredException;
import stefaniuk.exceptions.UserAlreadyExistsException;
import stefaniuk.exceptions.UserNotFoundException;
import stefaniuk.exceptions.InvalidVerificationCodeException;
import stefaniuk.exceptions.ReportNotFoundException;
import stefaniuk.exceptions.VerificationAttemptsExceededException;


import java.time.LocalDate;
import java.util.List;


/**
 * class executing user requests, defines main logic what happens
 */
public class Service {

    private UserTableManager userTableManager;
    private ReportEntryTableManager reportEntryTableManager;
    private TokenTableManager tokenTableManager;
    private PendingRegistrationsTableManager pendingRegistrationsTableManager;
    private VerificationCodeGenerator verificationCodeGenerator;
    private EmailSender emailSender;
    private ExcelFileWriter fileWriter;
    private ReportDataProvider dataProvider;


    public Service(UserTableManager userTableManager,
                   TokenTableManager tokenTableManager,
                   ReportEntryTableManager reportEntryTableManager,
                   PendingRegistrationsTableManager pendingRegistrationsTableManager,
                   VerificationCodeGenerator verificationCodeGenerator,
                   EmailSender emailSender) {
        this.userTableManager = userTableManager;
        this.tokenTableManager = tokenTableManager;
        this.reportEntryTableManager = reportEntryTableManager;
        this.pendingRegistrationsTableManager = pendingRegistrationsTableManager;
        this.verificationCodeGenerator = verificationCodeGenerator;
        this.emailSender = emailSender;
    }


    /**
     * initiates the sign up process by storing a pending registration and sending a verification code email
     * @param userData populated UserRegistrationDto object representing the user settings (username, password, full name...)
     * @return String object representing the temporary pending token for email verification
     * @throws UserAlreadyExistsException if user account already exists in the database
     * @throws IllegalArgumentException if userData (passed as an argument) contains invalid username or password
     */
    public String signUp(UserRegistrationDto userData){
        if (userData == null) {
            throw new IllegalArgumentException("Service -> signUp(): userData can't be null");
        }
        if (userTableManager.doesUserExist(userData)){
            throw new UserAlreadyExistsException("Service -> signUp(): user already exists");
        }

        String pendingToken = pendingRegistrationsTableManager.generatePendingToken();
        String verificationCode = verificationCodeGenerator.generateConfirmationCode();

        pendingRegistrationsTableManager.insertPendingRegistration(pendingToken, userData, verificationCode);
        emailSender.sendConfirmationEmail(userData.getUserName(), verificationCode);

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
        if (pendingToken == null || pendingToken.isBlank() || code == null || code.isBlank()) {
            throw new IllegalArgumentException("Service -> verifyEmailAndSignUp(): invalid inputs");
        }

        UserRegistrationDto pendingUserData = pendingRegistrationsTableManager.getPendingUserData(pendingToken);
        if (pendingUserData == null) {
            throw new IllegalArgumentException("Service -> verifyEmailAndSignUp(): pending registration not found");
        }

        if (pendingRegistrationsTableManager.isPendingExpired(pendingToken)) {
            pendingRegistrationsTableManager.deletePendingRegistration(pendingToken);
            throw new TokenExpiredException("Service -> verifyEmailAndSignUp(): verification code expired");
        }

        int attemptsLeft = pendingRegistrationsTableManager.getAttemptsLeft(pendingToken);
        if (attemptsLeft <= 0) {
            throw new VerificationAttemptsExceededException("Service -> verifyEmailAndSignUp(): no verification attempts left");
        }

        String storedCode = pendingRegistrationsTableManager.getVerificationCode(pendingToken);
        String normalizedInputCode = code.trim().toUpperCase();

        if (storedCode == null || !storedCode.equals(normalizedInputCode)) {
            int remaining = pendingRegistrationsTableManager.decrementAttemptsLeft(pendingToken);
            if (remaining <= 0) {
                throw new VerificationAttemptsExceededException("Service -> verifyEmailAndSignUp(): invalid code, account verification is now blocked");
            }
            throw new InvalidVerificationCodeException("Service -> verifyEmailAndSignUp(): invalid code", remaining);
        }

        // re-check in case someone else registered the same username/email during the 5-minute window
        if (userTableManager.doesUserExist(pendingUserData)) {
            pendingRegistrationsTableManager.deletePendingRegistration(pendingToken);
            throw new UserAlreadyExistsException("Service -> verifyEmailAndSignUp(): user already exists");
        }

        // create entry in database containing user settings and remove the pending record
        userTableManager.signUp(pendingUserData);
        pendingRegistrationsTableManager.deletePendingRegistration(pendingToken);

        // signIn generates the token for user and returns the response DTO
        return this.signIn(new SignInDto(pendingUserData.getUserName(), pendingUserData.getPassword()));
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
        if(signInData == null){
            throw new IllegalArgumentException("Main -> sighIn(): signInData (passed as argument) is null");
        }

        int userId = userTableManager.getIDbyNameAndPassword(signInData);
        if(userId <= 0){
            throw new IllegalArgumentException("Main -> sighIn(): invalid username or password (no such match found in the database)");
        }

        UserSettingsResponseDto userSettings = userTableManager.fetchUserSettingsDto(userId);
        if(userSettings == null){
            throw new UserNotFoundException("Service -> signIn(): user does not exist");
        }

        // assign the token to user and store it in table
        String token = tokenTableManager.generateToken();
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
        if (userData == null || token == null || token.isBlank()) {
            throw new IllegalArgumentException("Service -> updateUserSettings(): invalid inputs");
        }

        int userId = getIdByToken(token);
        if(userId <= 0){
            throw new TokenExpiredException("Service -> updateUserSettings(): invalid token");
        }
        userTableManager.updateUserSettings(userId, userData);

        return this.getUserSettings(token);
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
        if (reportData == null || token == null || token.isBlank()) {
            throw new IllegalArgumentException("Service -> saveReport(): invalid inputs");
        }

        int userId = getIdByToken(token);
        if(userId <= 0){
            // token might be expired, suggest sign in again
            throw new TokenExpiredException("Service -> saveReport(): invalid token");
        }

        UserSettings settings = userTableManager.fetchUserSettings(userId);
        if(settings == null) {
            throw new RuntimeException("Service -> saveReport(): user settings not found");
        }

        reportEntryTableManager.saveReportData(userId, reportData, settings.getHourlyRate());
    }

    /**
     * fetches the stored report and user settings from database and generates the Excel report
     * @param token unique 32 character authentication token assigned to the user
     * @param periodStartDate LocalDate object representing any day within the starting week of the report period
     * @throws TokenExpiredException if token is expired
     * @throws ReportNotFoundException if no report exists for the given period
     * @throws IllegalArgumentException if inputs are invalid
     */
    public void generateReport(String token, LocalDate periodStartDate) {
        if (token == null || token.isBlank() || periodStartDate == null) {
            throw new IllegalArgumentException("Service -> generateReport(): invalid inputs");
        }

        int userId = getIdByToken(token);
        if (userId <= 0) {
            // token might be expired, suggest sign in again
            throw new TokenExpiredException("Service -> generateReport(): invalid token");
        }

        UserSettings settings = userTableManager.fetchUserSettings(userId);
        if (settings == null) {
            throw new RuntimeException("Service -> generateReport(): user settings not found");
        }

        OutgoingReportDataDto reportData = reportEntryTableManager.getReportByStartDate(userId, periodStartDate);
        if (reportData == null) {
            throw new ReportNotFoundException("Service -> generateReport(): no report found for period starting " + periodStartDate);
        }

        this.dataProvider = new ReportDataProvider(settings, reportData);
        this.fileWriter = new ExcelFileWriter(this.dataProvider);
        this.fileWriter.getReportFile();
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
        if (initialReportStartDate == null || updatedReportData == null || token == null || token.isBlank()) {
            throw new IllegalArgumentException("Service -> updateReport(): invalid inputs");
        }

        int userId = getIdByToken(token);
        if(userId <= 0){
            // token might be expired, suggest sign in again
            throw new TokenExpiredException("Service -> updateReport(): invalid token");
        }

        stefaniuk.data.UserSettings settings = userTableManager.fetchUserSettings(userId);
        if(settings == null) {
            throw new RuntimeException("Service -> updateReport(): user settings not found");
        }

        reportEntryTableManager.updateReport(userId, initialReportStartDate, updatedReportData, settings.getHourlyRate());
    }


    /**
     * deletes the existing report record for this specific user from the database
     * @param token the unique 32 character authentication token assigned to the user
     * @param periodStartDate start date of the period that should be deleted
     * @throws TokenExpiredException if token is expired
     * @throws IllegalArgumentException if inputs (arguments) are invalid
     */
    public void deleteReport(String token, LocalDate periodStartDate){
        if (token == null || token.isBlank() || periodStartDate == null) {
            throw new IllegalArgumentException("Service -> deleteReport(): invalid inputs");
        }

        int userId = getIdByToken(token);
        if(userId <= 0){
            // token might be expired, suggest sign in again
            throw new TokenExpiredException("Service -> deleteReport(): invalid token");
        }

        reportEntryTableManager.deleteReport(userId, periodStartDate);
    }


    /**
     * retrieves all reports stored in database for specific user
     * @param token unique 32 character authentication token assigned to the user
     * @return List of OutgoingReportDataDto objects representing all reports stored in the database for specific user
     * @throws TokenExpiredException if token is expired
     * @throws IllegalArgumentException if inputs (arguments) are invalid
     */
    public List<OutgoingReportDataDto> getAllReportList(String token){
        if(token == null || token.isBlank()){
            throw new IllegalArgumentException("Service -> getAllReportList(): invalid inputs");
        }

        int userId = getIdByToken(token);
        if(userId <= 0){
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
        if(token == null || token.isBlank()){
            throw new IllegalArgumentException("Service -> getUserSettings(): invalid inputs");
        }

        int userId = getIdByToken(token);
        if (userId <= 0){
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
     * @param token String object representing the 32 character long AlphaNumeric token
     * @return int object representing userId that corresponds to provided token, or -1 if no match found or token is expired
     */
    private int getIdByToken(String token){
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
