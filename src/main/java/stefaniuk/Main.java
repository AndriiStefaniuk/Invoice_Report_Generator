package stefaniuk;

import stefaniuk.controller.RequestHandler;
import stefaniuk.controller.Service;
import stefaniuk.data.IncomingReportDataDto;
import stefaniuk.data.SiteWorkDto;
import stefaniuk.data.UserSettings;
import stefaniuk.database.DBConnector;
import stefaniuk.database.ReportEntryTableManager;
import stefaniuk.database.TokenTableManager;
import stefaniuk.database.UserTableManager;
import stefaniuk.email.VerificationCodeGenerator;
import stefaniuk.excel.ExcelFileWriter;
import stefaniuk.excel.ReportDataProvider;

import java.io.File;
import java.io.FileInputStream;
import java.io.FileNotFoundException;
import java.io.IOException;
import java.math.BigDecimal;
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
    private final ScheduledExecutorService scheduler = Executors.newScheduledThreadPool(1);


    public static void main(String[] args) {
        Main main = new Main();
        main.initializeDatabases();
        main.initializeService();
        main.initializeRequestHandler();

        main.initializeTestingMethods();

        main.setOnShutDown();
        main.startTokenCleanUp();
    }


    private void initializeDatabases(){
        this.dbConnector = new DBConnector();
        this.userTableManager = new UserTableManager(dbConnector.getConnection());
        this.reportEntryTableManager = new ReportEntryTableManager(dbConnector.getConnection());
        this.tokenTableManager = new TokenTableManager(dbConnector.getConnection());
    }

    private void initializeService(){
        this.service = new Service(userTableManager, tokenTableManager, reportEntryTableManager);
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
            } catch (Exception e) {
                System.err.println("Error while doing token cleanup: " + e.getMessage());
            }
        };

        scheduler.scheduleWithFixedDelay(tokenCleanUp, 0, 10, TimeUnit.HOURS);
    }

    public void stopTokenCleanUp() {
        scheduler.shutdown();
    }


    private void initializeTestingMethods() {

        UserSettings userSettings = new UserSettings(
                1,
                "Yaroslav Stefaniuk",
                "437-660-8915",
                "1102 - 1750 Bloor Street|Mississauga, ON L4X 1S9",
                "796472157RT0001",
                28.00
        );

        IncomingReportDataDto reportData = new IncomingReportDataDto();
        reportData.setSites(List.of(
                new SiteWorkDto(
                        "1 Massey Sq. East York",
                        List.of("Framing", "Drywall installation"))));
//                ),
//                new SiteWorkDto(
//                        "123 Main St. North York",
//                        List.of("Trim work")
//                )
//        ));

        reportData.setPeriodStartDate(LocalDate.of(2026, 9, 7));
        reportData.setFirstWeekHours(45.0);
        reportData.setSecondWeekHours(50.95);

        ReportDataProvider rpd = new ReportDataProvider(userSettings, reportData);

        System.out.println("Week 1 Hours Formatted: " + rpd.getFirstWeekHours());
        System.out.println("Week 2 Hours Formatted: " + rpd.getSecondWeekHours());
        System.out.println("Total Hours Formatted: " + rpd.getTotalHours());

        ExcelFileWriter fileWriter = new ExcelFileWriter(rpd);
        File reportFile = fileWriter.getReportFile();

        System.out.println("Excel file successfully generated at: " + reportFile.getAbsolutePath());
    }
}

