package stefaniuk;

import stefaniuk.controller.RequestHandler;
import stefaniuk.controller.Service;
import stefaniuk.data.*;
import stefaniuk.database.*;
import stefaniuk.email.EmailSender;
import stefaniuk.security.VerificationCodeGenerator;
import stefaniuk.excel.ExcelFileWriter;
import stefaniuk.excel.ReportDataProvider;
import stefaniuk.security.TokenGenerator;
import stefaniuk.validation.InputValidator;

import java.io.File;
import java.time.LocalDate;
import java.util.List;
import java.util.concurrent.Executors;
import java.util.concurrent.ScheduledExecutorService;
import java.util.concurrent.TimeUnit;

/**
 * entry point class to start the server
 */
public class Main {

    private DBConnector dbConnector;
    private RequestHandler requestHandler;
    private Service service;
    private UserTableManager userTableManager;
    private ReportEntryTableManager reportEntryTableManager;
    private TokenTableManager tokenTableManager;
    private PendingRegistrationsTableManager pendingRegistrationsTableManager;
    private VerificationCodeGenerator verificationCodeGenerator;
    private EmailSender emailSender;
    private TokenGenerator tokenGenerator;
    private InputValidator inputValidator;
    private final ScheduledExecutorService scheduler = Executors.newScheduledThreadPool(1);


    public static void main(String[] args) {
        Main main = new Main();
        main.initializeDatabases();
        main.initializeService();
        main.initializeRequestHandler();
        main.initializeSecurity();
        main.initializeValidator();


//        main.initializeTestingMethods();

//        String signInJson = """
//        {
//            "username": "aroslav1970stefanuk4.11@gmail.com",
//            "password": "58995899y.O"
//        }
//        """;
//
//        SignInResponseDto signInResponse = main.requestHandler.signIn(signInJson);
//        String token = signInResponse.getToken();
//        System.out.println("Signed in. Token: " + token);
//
//        // year, month, day 7
//
//        // {
//        //                        "site_address": "123 Main St. North York",
//        //                        "work_done": ["Trim work"]
//        //                    }
//        //{
//        //                        "site_address": "1 Massey Sq. East York",
//        //                        "work_done": ["Waterproof & paint"]
//        //                    },
//        String periodStartDate = "2026-10-19";
//
//        String saveReportJson = """
//        {
//            "token": "%s",
//            "report_data": {
//                "sites": [
//                    {
//                        "site_address": "47 James St. Hamilton",
//                        "work_done": ["Install Flashing & Stones"]
//                    }
//                ],
//                "period_start_date": "%s",
//                "first_week_hours": 38.23,
//                "second_week_hours": 0.00
//            }
//        }
//        """.formatted(token, periodStartDate);
//
////        boolean saved = main.requestHandler.saveReport(saveReportJson);
////        System.out.println("Report saved: " + saved);
//
//        String generateReportJson = """
//        {
//            "token": "%s",
//            "report_start_date": "%s"
//        }
//        """.formatted(token, periodStartDate);
//
//        boolean generated = main.requestHandler.generateReport(generateReportJson);
//        System.out.println("Report generated: " + generated);



//        EmailSender sender = new EmailSender();
//        sender.sendConfirmationEmail("stefaniuk.andriy07@gmail.com", "123456");
        main.setOnShutDown();
        main.startTokenCleanUp();
    }

    private void initializeValidator() {
        this.inputValidator = new InputValidator();
    }

    private void initializeSecurity() {
        this.tokenGenerator = new TokenGenerator();
        this.verificationCodeGenerator = new VerificationCodeGenerator();
    }


    private void initializeDatabases(){
        this.dbConnector = new DBConnector();
        this.userTableManager = new UserTableManager(dbConnector.getConnection());
        this.reportEntryTableManager = new ReportEntryTableManager(dbConnector.getConnection());
        this.tokenTableManager = new TokenTableManager(dbConnector.getConnection());
        this.pendingRegistrationsTableManager = new PendingRegistrationsTableManager(dbConnector.getConnection());
    }

    private void initializeService(){
        this.emailSender = new EmailSender();
        this.service = new Service(
                userTableManager,
                tokenTableManager,
                reportEntryTableManager,
                pendingRegistrationsTableManager,
                verificationCodeGenerator,
                emailSender,
                tokenGenerator,
                inputValidator
        );
    }

    private void initializeRequestHandler(){
        this.requestHandler = new RequestHandler(this.service);
    }


    /**
     * sets the task to close db connection when runtime closes
     */
    private void setOnShutDown(){
        Runtime.getRuntime().addShutdownHook(new Thread(() -> {
            dbConnector.closeConnection();
            stopTokenCleanUp();
        }));
    }


    private void startTokenCleanUp() {
        Runnable tokenCleanUp = () -> {
            try {
                tokenTableManager.cleanUpExpiredTokens();
                pendingRegistrationsTableManager.cleanUpExpiredPendingRegistrations();
            } catch (Exception e) {
                System.err.println("Error while doing token cleanup: " + e.getMessage());
            }
        };

        scheduler.scheduleWithFixedDelay(tokenCleanUp, 0, 10, TimeUnit.HOURS);
    }

    public void stopTokenCleanUp() {
        scheduler.shutdown();
    }


//     UserSettings userSettings = new UserSettings(
//                1,
//                "Yaroslav Stefaniuk",
//                "437-660-8915",
//                "1102 - 1750 Bloor Street|Mississauga, ON L4X 1S9",
//                "796472157RT0001",
//                28.00
//        );
private void initializeTestingMethods() {

    UserSettings userSettings = new UserSettings(
            1,
            "Donald McDonald",
            "437-666-7777",
            "1234 - 5678 Main Street|Mississauga, ON X1X 1X9",
            "123456789RT0001",
            28.00
    );

    LocalDate periodStartDate = LocalDate.of(2026, 9, 7); // Monday
    LocalDate periodEndDate = periodStartDate.plusDays(13); // Sunday, 2 weeks later

    // (45.0 + 50.95) * 28.00 = 2686.60 subtotal; 2686.60 * 1.13 = 3035.858 -> 3035.86
    OutgoingReportDataDto reportData = new OutgoingReportDataDto(
            List.of(
                    new SiteWorkDto(
                            "1 Massey Sq. East York",
                            List.of("Framing", "Drywall installation")
                    )
            ),
            periodStartDate,
            periodEndDate,
            45.0,
            50.95,
            "3035.86"
    );

    ReportDataProvider rpd = new ReportDataProvider(userSettings, reportData);

    System.out.println("Week 1 Hours Formatted: " + rpd.getFirstWeekHours());
    System.out.println("Week 2 Hours Formatted: " + rpd.getSecondWeekHours());
    System.out.println("Total Hours Formatted: " + rpd.getTotalHours());

    ExcelFileWriter fileWriter = new ExcelFileWriter(rpd);
    File reportFile = fileWriter.getReportFile();

    System.out.println("Excel file successfully generated at: " + reportFile.getAbsolutePath());
}
}

