package stefaniuk.excel;

import stefaniuk.data.SiteWorkDto;

import org.apache.poi.ss.usermodel.Cell;
import org.apache.poi.ss.usermodel.Row;
import org.apache.poi.ss.util.CellRangeAddress;
import org.apache.poi.xssf.usermodel.XSSFSheet;
import org.apache.poi.xssf.usermodel.XSSFWorkbook;

import java.io.*;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.util.ArrayList;
import java.util.List;


/**
 * class used to write Excel file (report)
 */
public class ExcelFileWriter {

    private final Path templatePath = Paths.get("src/main/resources/files/template.xlsx");
    private final Path reportPath = Paths.get("src/main/resources/files/report.xlsx");
    private XSSFWorkbook workbook;
    private XSSFSheet sheet;
    private ReportDataProvider dataProvider;

    public ExcelFileWriter(ReportDataProvider dataProvider){
        this.dataProvider = dataProvider;
    }

    // since each site address has to be on a separate line, rows on target cells move down as i add rows
    // this variable helps to track by how many rows the target cell went down
    private byte insertedRowsCount = 0;

    public File getReportFile(){
        initializeWorkbook();
        initializeSheet();

        // filling in the actual report data
        fillInTopRight();
        fillInPersonalInformation();
        writeReportDescription();
        fillInPriceColumn();
        fillInUnitColumn();
        fillInAmountColumn();

        writeToFile();
        return reportPath.toFile();
    }



    /**
     * initializes the class level WorkBook object representing the report.xlsx file, with basic template
     * @throws IllegalStateException if template.xlsx not found in resources/files
     */
    private void initializeWorkbook() {
        if (!Files.exists(templatePath)) {
            throw new IllegalStateException("ExcelFileWriter -> initializeWorkbook(): Excel template file is missing");
        }

        // InputStream reads raw bytes of template off the disk and hands them to Java
        // workbook takes those bytes and rebuilds the Excel sheets, cells, formulas, and styles as Java objects in RAM
        // all changes on workbook will be stored in RAM
        try (InputStream in = Files.newInputStream(templatePath)) {
            this.workbook = new XSSFWorkbook(in);
        } catch (IOException e) {
            throw new RuntimeException("Failed to initialize workbook from template", e);
        }
    }


    /**
     * initializes the class level Sheet object representing the sheet containing template
     * @throws IllegalStateException when the sheet does not exist in workbook
     */
    private void initializeSheet () {
        if (workbook == null) {
            initializeWorkbook();
        }
        this.sheet = workbook.getSheetAt(0);
        if (sheet == null) {
            throw new IllegalStateException("ExcelFileWriter -> initializeSheet(): template sheet is missing in Excel template file");
        }
    }


    /**
     * Writes the in-memory workbook content to the report file on disk.
     * converts the modified workbook structure and sends the data out by OutputStream
     */
    private void writeToFile(){
        // OutputStream opens a write connection to report.xlsx on disk
        // workbook.write(out) tells the workbook to collect the bytes in memory and push them through the OutputStream
        try (OutputStream out = Files.newOutputStream(reportPath)) {
            this.workbook.write(out);

            System.out.println("writing to the file");
        } catch (IOException e) {
            throw new RuntimeException("Failed to write report file", e);
        }
    }


    /**
     * fills in the top right section containing the serial number of report, date covered in report and HST number
     */
    private void fillInTopRight () {
        // write the serial number
        writeToCell(2, 12, dataProvider.generateSerialNumber());

        // write the period dates
        writeToCell(3, 10, dataProvider.getReportPeriod());

        // write the hst number
        writeToCell(4, 10, dataProvider.getHstNumber());
    }


    /**
     * fills in section containing the full name and the home address
     */
    private void fillInPersonalInformation(){
        // write the full name
        writeToCell(6, 9, dataProvider.getFullName());

        // write the home address
        writeToCell(7, 9, dataProvider.getStreetAddress());
        writeToCell(8, 9, dataProvider.getCityProvincePostalCode());
        // write the phone number

        String phone = dataProvider.getPhoneNumber();
        writeToCell(9, 9, phone.isEmpty() ? "" : "Phone Number:  " + phone);
    }

    /**
     * fills in description column in report containing info about
     * site addresses, hours worked, and dates
     */
    private void writeReportDescription() {
        byte columnIndex = 5;

        writeToCell(15, columnIndex, dataProvider.getReportPeriod());

        writeSiteAddresses();

        // total hours label
        fillInHours();
    }


    /**
     * fills in cells that contain number of hours worked for two weeks
     * along with cells that contain descriptions ( like "My hours" )
     */
    private void fillInHours() {
        byte textColumnIndex = 5;

        writeToCell(20 + insertedRowsCount, textColumnIndex, "Total hours (2 weeks)");
    }


    /**
     * fills in the price column containing the hourly rates
     */
    private void fillInPriceColumn() {
        byte columnIndex = 9;
        writeToCell(20 + insertedRowsCount, columnIndex, dataProvider.getHourlyRate());
    }


    /**
     * fills in the unit column
     */

    private void fillInUnitColumn() {
        byte columnIndex = 11;
        writeToCell(20 + insertedRowsCount, columnIndex, dataProvider.getTotalHours());
    }


    /**
     * fills in the amount column containing the price earned in two weeks, HST and total amount with HST
     */
    private void fillInAmountColumn() {
        byte dollarColumnIndex = 12;
        byte centColumnIndex = 13;
        String[] dollarsAndCents;

        // pre-tax subtotal for combined two week period
        dollarsAndCents = dataProvider.getTotalEarned();
        writeToCell(20 + insertedRowsCount, dollarColumnIndex, String.valueOf(dollarsAndCents[0]));
        writeToCell(20 + insertedRowsCount, centColumnIndex, String.valueOf(dollarsAndCents[1]));

        // HST amount of 13%
        dollarsAndCents = dataProvider.getHstAmount();
        writeToCell(22 + insertedRowsCount, dollarColumnIndex, String.valueOf(dollarsAndCents[0]));
        writeToCell(22 + insertedRowsCount, centColumnIndex, String.valueOf(dollarsAndCents[1]));

        // grand total including HST
        dollarsAndCents = dataProvider.getTotalWithHst();
        writeToCell(24 + insertedRowsCount, dollarColumnIndex, String.valueOf(dollarsAndCents[0]));
        writeToCell(24 + insertedRowsCount, centColumnIndex, String.valueOf(dollarsAndCents[1]));
    }




    /**
     * fills in site addresses only. if there are more than two addresses,
     * creates new rows and pushes rows # 16 or more down
     */
    private void writeSiteAddresses() {
        List<SiteWorkDto> sites = dataProvider.getSites();

        List<String> lines = new java.util.ArrayList<>();
        for (int i = 0; i < sites.size(); i++) {
            SiteWorkDto site = sites.get(i);
            String prefix = (i == 0) ? "The site(s): " : "    ";
            lines.add(prefix + site.getSiteAddress());

            if (site.getWorkDone() != null && !site.getWorkDone().isEmpty()) {
                lines.add("      - " + String.join(", ", site.getWorkDone()));
            }
        }

        if (lines.isEmpty()) {
            return;
        }

        // template has 3 blank rows available below the date (rows 16, 17, 18)
        //  insert extra rows only if there is more than 3 lines
        int availableRows = 3;
        int additionalRows = lines.size() - availableRows;
        if (additionalRows > 0) {
            insertedRowsCount = (byte) additionalRows;
            createSiteAddressesRows(insertedRowsCount);
        }

        int startRowIndex = 16;
        byte columnIndex = 5;
        for (int i = 0; i < lines.size(); i++) {
            writeToCell(startRowIndex + i, columnIndex, lines.get(i));
        }
    }


    /**
     * Creates extra rows for additional site addresses starting at row index 16.
     * Shifts all rows once as a block to avoid referencing newly created blank rows.
     *
     * @param rowsToInsert byte object representing number of rows to add
     */
    private void createSiteAddressesRows(byte rowsToInsert) {
        if (rowsToInsert <= 0) {
            return;
        }

        int startRowIndex = 16;
        // store the template source row before shifting
        Row sourceRow = sheet.getRow(startRowIndex);
        if (sourceRow == null) {
            return;
        }

        // shift all subsequent rows down once by the total count
        int lastRowIndex = sheet.getLastRowNum();
        if (lastRowIndex >= startRowIndex) {
            sheet.shiftRows(startRowIndex, lastRowIndex, rowsToInsert, true, false);
        }

        // create and format each new row in the newly opened space
        for (int i = 0; i < rowsToInsert; i++) {
            Row newRow = sheet.createRow(startRowIndex + i);
            formatRow(sourceRow, newRow);
        }
    }


    /**
     * Formats the new row identically to the source row, safely guarding against null cells.
     *
     * @param sourceRow Row object containing the formatted row as a source of style
     * @param newRow Row object to be formatted
     */
    private void formatRow(Row sourceRow, Row newRow) {
        int startColIndex = 4;
        int endColIndex = 13;

        short sourceHeight = sourceRow.getHeight();
        newRow.setHeight(sourceHeight);

        for (int i = startColIndex; i <= endColIndex; i++) {
            Cell sourceCell = sourceRow.getCell(i);
            int sourceWidth = sheet.getColumnWidth(i);

            Cell targetCell = newRow.getCell(i);
            if (targetCell == null) {
                targetCell = newRow.createCell(i);
            }

            if (sourceCell != null) {
                targetCell.setCellStyle(sourceCell.getCellStyle());
            }
            sheet.setColumnWidth(i, sourceWidth);
        }

        sheet.addMergedRegion(new CellRangeAddress(newRow.getRowNum(), newRow.getRowNum(), 5, 8));
    }


    /**
     * inserts the provided value in the cell in certain row and column
     * DOES not edit or handle any formating
     * @param row int object representing the index (STARTING FROM 0) of the target row
     * @param column int object representing the index (STARTING FROM 0) of the target column
     * @param content String object representing the value to insert in the cell
     */
    private void writeToCell(int row, int column, String content){
        if(row < 0 || column < 0){
            // content can be empty as well
            return;
        }

        Row hstCellRow = sheet.getRow(row);
        if(hstCellRow == null){
            hstCellRow = sheet.createRow(row);
        }

        Cell hstCell = hstCellRow.getCell(column);
        if(hstCell == null){
            hstCell = hstCellRow.createCell(column);
        }

        hstCell.setCellValue(content);
    }
}