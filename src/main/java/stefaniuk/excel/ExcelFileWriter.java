package stefaniuk.excel;

import stefaniuk.data.SiteWorkDto;

import org.apache.poi.ss.usermodel.Cell;
import org.apache.poi.ss.usermodel.Row;
import org.apache.poi.ss.util.CellRangeAddress;
import org.apache.poi.ss.usermodel.CellStyle;
import org.apache.poi.ss.usermodel.HorizontalAlignment;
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
    private XSSFWorkbook workbook;
    private XSSFSheet sheet;
    private ReportDataProvider dataProvider;
    // approximate number of characters that fit in merged description columns (5..8) before overflowing
    private static final int MAX_WORK_LINE_LENGTH = 46;
    private static final String SITE_INDENT = "    ";
    private static final String WORK_INDENT = "        - ";

    // since each site address has to be on a separate line, rows on target cells move down as i add rows
    // this variable helps to track by how many rows the target cell went down
    private int insertedRowsCount = 0;

    public ExcelFileWriter(ReportDataProvider dataProvider){
        if (dataProvider == null) {
            throw new IllegalArgumentException("ExcelFileWriter -> constructor: dataProvider must not be null");
        }
        this.dataProvider = dataProvider;
    }


    /**
     * Generates the Excel report in memory from the template and returns it as raw bytes
     * Postcondition: closes the workbook automatically when finished to prevent memory leaks
     * @return byte array containing the generated .xlsx report
     * @throws IllegalStateException if the template file or sheet is missing
     * @throws RuntimeException if writing the workbook to bytes or closing it fails
     */
    public byte[] getReportBytes() {
        initializeWorkbook();
        try (XSSFWorkbook wb = this.workbook) {
            initializeSheet();

            // filling in the actual report data
            fillInTopRight();
            fillInPersonalInformation();
            writeReportDescription();
            fillInPriceColumn();
            fillInUnitColumn();
            fillInAmountColumn();

            return writeToBytes(wb);
        } catch (IOException e) {
            throw new RuntimeException("Failed to close workbook", e);
        }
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
     * Serializes the in-memory workbook into a byte array using a ByteArrayOutputStream
     * @param wb XSSFWorkbook object representing the populated Excel report
     * @return byte array containing the serialized .xlsx content
     * @throws RuntimeException if writing the workbook to the output stream fails
     */
    private byte[] writeToBytes(XSSFWorkbook wb) {
        try (ByteArrayOutputStream out = new ByteArrayOutputStream()) {
            wb.write(out);
            return out.toByteArray();
        } catch (IOException e) {
            throw new RuntimeException("Failed to write report to byte array", e);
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
     * fills in site addresses and work done.
     * if there are more than 3 lines, creates new rows and pushes subsequent rows down.
     * wraps long work descriptions onto new dashed lines, and expands column width for long addresses.
     */
    private void writeSiteAddresses() {
        List<SiteWorkDto> sites = dataProvider.getSites();
        if (sites.isEmpty()) {
            return;
        }

        List<String> lines = new ArrayList<>();
        int maxAddressLength = 0;

        // put the label on its own line so every site address aligns identically
        lines.add("Sites worked:");

        for (int i = 0; i < sites.size(); i++) {
            SiteWorkDto site = sites.get(i);
            String rawAddress = (site.getSiteAddress() == null) ? "" : site.getSiteAddress().trim();
            String addressLine = SITE_INDENT + rawAddress;
            lines.add(addressLine);

            if (addressLine.length() > maxAddressLength) {
                maxAddressLength = addressLine.length();
            }

            if (site.getWorkDone() != null && !site.getWorkDone().isEmpty()) {
                lines.addAll(wrapWorkDoneLines(site.getWorkDone()));
            }
        }

        if (lines.isEmpty()) {
            return;
        }

        // template has 3 blank rows available below the date (rows 16, 17, 18)
        // insert extra rows only if there is more than 3 lines
        int availableRows = 3;
        int additionalRows = lines.size() - availableRows;
        if (additionalRows > 0) {
            insertedRowsCount = additionalRows;
            createSiteAddressesRows(insertedRowsCount);
        }

        int startRowIndex = 16;
        byte columnIndex = 5;

        for (int i = 0; i < lines.size(); i++) {
            int rowIndex = startRowIndex + i;
            writeToCell(rowIndex, columnIndex, lines.get(i));

            // clone each cell's own style to preserve original row borders while forcing LEFT alignment
            Row row = sheet.getRow(rowIndex);
            Cell cell = row.getCell(columnIndex);
            if (cell != null && cell.getCellStyle() != null) {
                CellStyle rowStyle = workbook.createCellStyle();
                rowStyle.cloneStyleFrom(cell.getCellStyle());
                rowStyle.setAlignment(HorizontalAlignment.LEFT);
                cell.setCellStyle(rowStyle);
            }
        }

        // expand merged description area if any site address is too long to fit
        expandColumnForAddress(maxAddressLength);
    }

    /**
     * Breaks work done items into multiple dashed lines if they exceed MAX_WORK_LINE_LENGTH.
     *
     * @param workItems list of tasks performed at a site
     * @return list of formatted, wrapped lines starting with WORK_INDENT
     */
    private List<String> wrapWorkDoneLines(List<String> workItems) {
        List<String> wrappedLines = new ArrayList<>();
        StringBuilder currentLine = new StringBuilder(WORK_INDENT);

        for (int i = 0; i < workItems.size(); i++) {
            String task = workItems.get(i).trim();
            if (task.isEmpty()) {
                continue;
            }

            boolean isFirstOnLine = (currentLine.length() == WORK_INDENT.length());
            String candidate = isFirstOnLine ? task : ", " + task;

            // if adding this task overflows and the line already has content, push it to a new dashed line
            if (!isFirstOnLine && currentLine.length() + candidate.length() > MAX_WORK_LINE_LENGTH) {
                wrappedLines.add(currentLine.toString());
                currentLine = new StringBuilder(WORK_INDENT).append(task);
            } else {
                currentLine.append(candidate);
            }
        }

        if (currentLine.length() > WORK_INDENT.length()) {
            wrappedLines.add(currentLine.toString());
        }

        return wrappedLines;
    }


    /**
     * Expands the last column of the merged description range (column 8)
     * if the longest address line exceeds MAX_WORK_LINE_LENGTH.
     *
     * @param maxAddressLength character length of the longest address line
     */
    private void expandColumnForAddress(int maxAddressLength) {
        if (maxAddressLength <= MAX_WORK_LINE_LENGTH) {
            return;
        }
        int extraChars = maxAddressLength - MAX_WORK_LINE_LENGTH;
        int targetCol = 8; // last column of merged region (5..8)
        int currentWidth = sheet.getColumnWidth(targetCol);
        // POI column width unit is 1/256th of a character width; add 2 chars of padding
        int newWidth = currentWidth + ((extraChars + 2) * 256);
        sheet.setColumnWidth(targetCol, Math.min(newWidth, 255 * 256));
    }


    /**
     * Creates extra rows for additional site addresses starting at row index 16.
     * Shifts all rows once as a block to avoid referencing newly created blank rows.
     *
     * @param rowsToInsert int object representing number of rows to add
     */
    private void createSiteAddressesRows(int rowsToInsert) {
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