package stefaniuk.database;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import stefaniuk.data.IncomingReportDataDto;
import stefaniuk.data.OutgoingReportDataDto;
import stefaniuk.data.SiteWorkDto;
import stefaniuk.exceptions.ReportOverlapException;

import javax.sql.DataSource;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.sql.*;
import java.time.DayOfWeek;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;

/**
 * meant to handle queries related to report_entries table in database
 */
public class ReportEntryTableManager {

    private final DataSource dataSource;
    private static final ObjectMapper objectMapper = new ObjectMapper();
    private static final int REPORT_SAVE_LOCK_NAMESPACE = 9999;

    public ReportEntryTableManager(DataSource dataSource) {
        this.dataSource = dataSource;
    }


    /**
     * stores the report data to database if valid
     * @param userID int object representing user who sends the request to save the report
     * @param reportData populated IncomingReportDataDto object representing data set by user
     * @param hourlyRate double object representing the hourly rate of worker
     * @throws IllegalArgumentException if reportData or its periodStartDate is null
     * @throws ReportOverlapException if the period ends in the future, overlaps with an existing report, or violates the unique constraint
     * @throws RuntimeException when SQL or JSON serialization fails
     */
    public void saveReportData(int userID, IncomingReportDataDto reportData, double hourlyRate) {
        if (reportData == null || reportData.getPeriodStartDate() == null) {
            throw new IllegalArgumentException("ReportEntryTableManager -> saveReportData(): " +
                    "Report data and period start date must not be null");
        }

        LocalDate reportPeriodStart = calculatePeriodStartDate(reportData.getPeriodStartDate());

        // stops before opening a DB connection if the period ends in the future
        if (reportPeriodStart.plusDays(13).isAfter(LocalDate.now())) {
            throw new ReportOverlapException("ReportEntryTableManager -> saveReportData(): " +
                    "Invalid report period (period ends in the future)");
        }

        // PostgreSQL transaction-scoped advisory lock
        // blocks concurrent saves for the same user without affecting others
        // creates a lock based on two integers (namespace, userId)
        String lockSql = "SELECT pg_advisory_xact_lock(?, ?)";
        String overlapSql = "SELECT 1 FROM report_entries " +
                "WHERE user_id = ? AND period_start_date IN (?, ?, ?) LIMIT 1";
        String insertSql = "INSERT INTO report_entries " +
                "(user_id, period_start_date, sites, first_week_hours, second_week_hours, amount) " +
                "VALUES (?, ?, ?::jsonb, ?, ?, ?)";

        try (Connection connection = dataSource.getConnection()) {
            // start a manual transaction so the lock, overlap check, and insert succeed or fail together
            connection.setAutoCommit(false);

            try {
                // lock saves for this specific user until commit/rollback
                try (PreparedStatement lockStatement = connection.prepareStatement(lockSql)) {
                    lockStatement.setInt(1, REPORT_SAVE_LOCK_NAMESPACE);
                    lockStatement.setInt(2, userID);
                    lockStatement.execute();
                }

                // check exact match, week before, and week after in one query
                try (PreparedStatement overlapStatement = connection.prepareStatement(overlapSql)) {
                    overlapStatement.setInt(1, userID);
                    overlapStatement.setDate(2, Date.valueOf(reportPeriodStart.minusDays(7)));
                    overlapStatement.setDate(3, Date.valueOf(reportPeriodStart));
                    overlapStatement.setDate(4, Date.valueOf(reportPeriodStart.plusDays(7)));

                    try (ResultSet resultSet = overlapStatement.executeQuery()) {
                        if (resultSet.next()) {
                            connection.rollback();
                            throw new ReportOverlapException("ReportEntryTableManager -> saveReportData(): " +
                                    "Invalid report period (part of period is covered by other report(s))");
                        }
                    }
                }

                // insert using the exact same connection
                try (PreparedStatement insertStatement = connection.prepareStatement(insertSql)) {
                    String sitesJson = (reportData.getSites() == null)
                            ? "[]" : objectMapper.writeValueAsString(reportData.getSites());

                    insertStatement.setInt(1, userID);
                    insertStatement.setDate(2, Date.valueOf(reportPeriodStart));
                    insertStatement.setString(3, sitesJson);
                    insertStatement.setDouble(4, reportData.getFirstWeekHours());
                    insertStatement.setDouble(5, reportData.getSecondWeekHours());
                    insertStatement.setString(6, getAmount(reportData, hourlyRate));

                    insertStatement.executeUpdate();
                }

                // commit transaction and automatically release the advisory lock
                connection.commit();
            } catch (Exception e) {
                if (!(e instanceof ReportOverlapException))
                    connection.rollback();

                if (e instanceof SQLException sqlEx && "23505".equals(sqlEx.getSQLState())) {
                    throw new ReportOverlapException("ReportEntryTableManager -> saveReportData(): " + "Report period already exists");
                }
                throw e;
            } finally {
                connection.setAutoCommit(true);
            }
        } catch (SQLException | JsonProcessingException e) {
            throw new RuntimeException(e);
        }
    }


    /**
     * updates the current record in the database
     * @param userId int object representing the unique user id number
     * @param initialReportStartDate LocalDate object representing the first day of two week period (the report covering this period will be updated)
     * @param updatedReportData IncomingReportDataDto object containing new data to be stored
     *                          NOTE: periodStartDate must be same as initialReportStartDate
     * @param hourlyRate double object representing the hourly rate of worker
     * @throws IllegalArgumentException if the initial report start date is not Monday or updated report covers different period than initial report
     * @throws RuntimeException when SQL fails
     */
    public void updateReport(int userId, LocalDate initialReportStartDate, IncomingReportDataDto updatedReportData, double hourlyRate){

        if (updatedReportData == null || userId <= 0 || initialReportStartDate == null || updatedReportData.getPeriodStartDate() == null) {
            throw new IllegalArgumentException("ReportEntryTableManager -> updateReport(): null inputs or invalid userId");
        }

        // check whether the report starts on Monday
        if(!isMonday(initialReportStartDate)){
            throw new IllegalArgumentException("ReportEntryTableManager -> updateReport(): initialReportStartDate should be Monday");
        }

        LocalDate updatedReportStartDate = calculatePeriodStartDate(updatedReportData.getPeriodStartDate());
        if(!initialReportStartDate.equals(updatedReportStartDate)){
            throw new IllegalArgumentException("ReportEntryTableManager -> updateReport(): reportStartDate should not be changed");
        }

        String sql = "UPDATE report_entries SET " +
                "sites = ?::jsonb, " +
                "first_week_hours = ?, " +
                "second_week_hours = ?, " +
                "amount = ? " +
                "WHERE user_id = ? AND period_start_date = ?";

        try (Connection connection = dataSource.getConnection();
             PreparedStatement preparedStatement = connection.prepareStatement(sql)) {

            String sites = (updatedReportData.getSites() == null) ? "[]" : objectMapper.writeValueAsString(updatedReportData.getSites());
            preparedStatement.setString(1, sites);

            preparedStatement.setDouble(2, updatedReportData.getFirstWeekHours());
            preparedStatement.setDouble(3, updatedReportData.getSecondWeekHours());

            preparedStatement.setString(4, getAmount(updatedReportData, hourlyRate));
            preparedStatement.setInt(5, userId);

            preparedStatement.setDate(6, Date.valueOf(initialReportStartDate));

            int rowsUpdated = preparedStatement.executeUpdate();

            if(rowsUpdated == 1){
                System.out.println("ReportEntryTableManager -> updateReport(): Successfully updated the report data");
            }
        } catch (SQLException | JsonProcessingException e) {
            throw new RuntimeException(e);
        }
    }

    /**
     * retrieves a single report stored in database for specific user and two week period
     * @param userId int object representing the id of user to look the report for
     * @param periodStartDate LocalDate object representing any day within the starting week of the report period
     * @return OutgoingReportDataDto object representing the stored report, or null if no matching report exists
     * @throws IllegalArgumentException if userId is invalid (less than or equal to 0) or periodStartDate is null
     * @throws RuntimeException when SQL fails
     */
    public OutgoingReportDataDto getReportByStartDate(int userId, LocalDate periodStartDate) {

        if (userId <= 0 || periodStartDate == null) {
            throw new IllegalArgumentException("ReportEntryTableManager -> getReportByStartDate(): invalid userId or null periodStartDate");
        }

        if (!isMonday(periodStartDate)) {
            periodStartDate = calculatePeriodStartDate(periodStartDate);
        }

        String sql = "SELECT * FROM report_entries WHERE user_id = ? AND period_start_date = ?";

        try (Connection connection = dataSource.getConnection();
             PreparedStatement preparedStatement = connection.prepareStatement(sql)) {
            preparedStatement.setInt(1, userId);
            preparedStatement.setDate(2, Date.valueOf(periodStartDate));

            try (ResultSet resultSet = preparedStatement.executeQuery()) {
                if (resultSet.next()) {
                    return mapRowToOutgoingReport(resultSet);
                }
            }
            return null;
        } catch (SQLException e) {
            throw new RuntimeException(e);
        }
    }

    /**
     * deletes report record from the database for the user covering specified two week period of time
     * @param userId Int object representing the user unique id number (user whose report to delete)
     * @param periodStartDate LocalDate object representing the first day of two week period
     *                        based on which the report record to delete will be found in database
     * @throws IllegalArgumentException if invalid id or periodStartDate is null
     * @throws RuntimeException when SQL fails
     */
    public void deleteReport(int userId, LocalDate periodStartDate){
        if (userId <= 0 || periodStartDate == null){
            throw new IllegalArgumentException("ReportEntryTableManager -> deleteReport(): wrong arguments; \n" +
                    "userId = " + userId + "periodStartDate is null = " + (periodStartDate == null));
        }

        if(!isMonday(periodStartDate)){
            periodStartDate = calculatePeriodStartDate(periodStartDate);
        }

        String sql = "DELETE FROM report_entries WHERE user_id = ? AND period_start_date = ?";

        try (Connection connection = dataSource.getConnection();
             PreparedStatement preparedStatement = connection.prepareStatement(sql)) {
            preparedStatement.setInt(1, userId);

            preparedStatement.setDate(2, Date.valueOf(periodStartDate));

            int rowsDeleted = preparedStatement.executeUpdate();
            if (rowsDeleted == 1) {
                System.out.println("ReportEntryTableManager -> deleteReport(): successfully deleted report entry from database");
            }


        } catch (SQLException e) {
            throw new RuntimeException(e);
        }
    }

    /**
     * retrieves all reports stored in database for specific user
     * @param userId int object representing the id of user to look the reports for
     * @return List containing OutgoingReportDataDto objects representing report data stored in the database
     * @throws RuntimeException when SQL fails
     * @throws IllegalArgumentException if userId is invalid (less than or equal to 0)
     */
    public List<OutgoingReportDataDto> getAllReportList(int userId){

        if (userId <= 0) {
            throw new IllegalArgumentException("ReportEntryTableManager -> getAllReportList(): invalid userId = " + userId);
        }

        String sql = "SELECT * FROM report_entries WHERE user_id = ? ORDER BY period_start_date DESC";
        try (Connection connection = dataSource.getConnection();
             PreparedStatement preparedStatement = connection.prepareStatement(sql)) {
            preparedStatement.setInt(1, userId);

            List<OutgoingReportDataDto> reportDataList = new ArrayList<>();

            try (ResultSet resultSet = preparedStatement.executeQuery()) {
                while (resultSet.next()) {
                    reportDataList.add(mapRowToOutgoingReport(resultSet));
                }
            }
            return reportDataList;
        } catch (SQLException e) {
            throw new RuntimeException(e);
        }
    }

    /**
     * takes raw date as beginning of report invoice period given by user,
     * converts it to proper beginning of period which is definitely a Monday
     *  NOTE:
     *    - <p>SUNDAY is treated as beginning of week
     *    - <p>MONDAY is the proper start of report period
     * @param rawDate LocalDate object representing selected by user start date of report period
     * @return LocalDate object that is guaranteed to be Monday (proper start of report invoice period)
     */
    private LocalDate calculatePeriodStartDate(LocalDate rawDate){
        if(rawDate == null){
            return null;
        }
        // keeps track of what day of week it is (MONDAY, TUESDAY)
        DayOfWeek dayOfWeek = rawDate.getDayOfWeek();
        int steps = 0;
        // goes back/forth until the day of week is MONDAY
        while(dayOfWeek != DayOfWeek.MONDAY){
            // move backward one day if it is not Sunday and not MONDAY
            // (treats Sunday as beginning of actual week, NOT REPORT START PERIOD)
            if(dayOfWeek != DayOfWeek.SUNDAY){
                dayOfWeek = dayOfWeek.minus(1);
                steps --; // move one step back (from Wednesday to Tuesday)
            } else { // move forward one day if it is SUNDAY
                dayOfWeek = dayOfWeek.plus(1);
                steps ++; // move one step forward (from Sunday to Monday)
            }
        }
        // take required number of steps (add or subtrack days) to get to the Monday of the week
        return rawDate.plusDays(steps);
    }


    /**
     * checks if the report period is valid.
     * Checks if the period of two weeks, starting from periodStartDate (Monday),
     * is not covered in any other reports and does not end in the future
     * @param userId int object representing user id to look the reports for
     * @param periodStartDate LocalDate object representing the first day of two week report period (has to be Monday)
     * @return true if not even a single day (two weeks starting from periodStartDate)
     * is covered by other reports or is in the future, false otherwise
     */
    private boolean isRangeValid(int userId, LocalDate periodStartDate){
        // periodStartDate has to be Monday
        if(!isMonday(periodStartDate)){
            throw new RuntimeException("ReportEntryTableManager -> isRangeValid(): periodStartDate should be Monday");
        }

        // if period ends in the future
        // plus 13 days because period starts on Monday and ends on Sunday of next week
        if (periodStartDate.plusDays(13).isAfter(LocalDate.now())) {
            return false;
        }

        // check if report with exact same two week period, starting at periodStartDate (Monday), exists
        if(isRangeCovered(userId, periodStartDate)) {
            return false;
        }

        // check if the report, starting previous week Monday exists where
        // first half of two week report starting from periodStartDate (new report I am trying to insert) is covered by existing report
        else if(isRangeCovered(userId, periodStartDate.minusDays(7))) {
            return false;
        }

        // check if the report, starting next week Monday exists where
        // second half of two week report starting from periodStartDate (new report I am trying to insert) is covered by existing report
        else return !isRangeCovered(userId, periodStartDate.plusDays(7));

    }

    /**
     * checks if record with provided period exists in database for specified user
     * @param userId int object representing the user
     * @param periodStartDate LocalDate object representing the first day (Monday) of two week period stored in database
     * @return true if the entry with same range exists, false otherwise
     * @throws RuntimeException if the periodStartDate provided is not Monday
     */
    private boolean isRangeCovered(int userId, LocalDate periodStartDate){
        if(!isMonday(periodStartDate)) throw new RuntimeException("ReportEntryTableManager -> isRangeCovered(): periodStartDate is not Monday");

        String sql = "SELECT 1 FROM report_entries WHERE user_id = ? AND period_start_date = ?";

        try (Connection connection = dataSource.getConnection();
             PreparedStatement preparedStatement = connection.prepareStatement(sql)) {

            preparedStatement.setInt(1, userId);
            preparedStatement.setDate(2, Date.valueOf(periodStartDate));

            try (ResultSet resultSet = preparedStatement.executeQuery()) {
                if (resultSet.next()) { // at least one result was retrieved,
                    // report with same period start date exists in database
                    return true;
                }
            }
            return false;
        } catch (SQLException e) {
            throw new RuntimeException(e);
        }
    }


    /**
     * Maps the current row of a report_entries ResultSet to an OutgoingReportDataDto
     * @param resultSet ResultSet positioned on a valid row
     * @return populated OutgoingReportDataDto
     * @throws RuntimeException when SQL or JSON deserialization fails
     */
    private OutgoingReportDataDto mapRowToOutgoingReport(ResultSet resultSet) {
        try {
            String sitesJson = resultSet.getString("sites");
            List<SiteWorkDto> sites = (sitesJson == null || sitesJson.isBlank())
                    ? List.of()
                    : objectMapper.readValue(sitesJson, new TypeReference<List<SiteWorkDto>>() {});

            // period_start_date stores the first day of the two-week period (Monday)
            LocalDate periodStartDate = resultSet.getDate("period_start_date").toLocalDate();
            // period end date is the Sunday of the second week (13 days after Monday)
            LocalDate periodEndDate = periodStartDate.plusDays(13);

            double firstWeekHours = resultSet.getDouble("first_week_hours");
            double secondWeekHours = resultSet.getDouble("second_week_hours");
            String totalAmount = resultSet.getString("amount");

            return new OutgoingReportDataDto(
                    sites,
                    periodStartDate,
                    periodEndDate,
                    firstWeekHours,
                    secondWeekHours,
                    totalAmount);
        } catch (SQLException | JsonProcessingException e) {
            throw new RuntimeException(e);
        }
    }



    /**
     * calculates the two week amount earned with HST added
     * @param reportData populated IncomingReportDataDto object containing data about the report
     * @param hourlyRate double object containing the hourly rate
     * @return String object representing the total amount for two weeks with HST added
     */
    private String getAmount(IncomingReportDataDto reportData, double hourlyRate) {
        double totalHours = reportData.getFirstWeekHours() + reportData.getSecondWeekHours();

        BigDecimal hours = BigDecimal.valueOf(totalHours);
        BigDecimal rate = BigDecimal.valueOf(hourlyRate);

        BigDecimal subtotal = hours.multiply(rate);
        BigDecimal hstAmount = subtotal.multiply(new BigDecimal("0.13")).setScale(2, RoundingMode.HALF_UP);
        BigDecimal totalWithHst = subtotal.add(hstAmount).setScale(2, RoundingMode.HALF_UP);

        return totalWithHst.toString();
    }


    private boolean isMonday(LocalDate day){
        return day.getDayOfWeek() == DayOfWeek.MONDAY;
    }


}