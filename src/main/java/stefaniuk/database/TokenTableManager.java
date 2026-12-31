package stefaniuk.database;

import org.springframework.stereotype.Repository;

import javax.sql.DataSource;
import java.sql.*;
import java.time.LocalDateTime;
import java.time.ZoneOffset;

/**
 * used to deal with token table from database
 */
@Repository
public class TokenTableManager {

    private final DataSource dataSource;


    public TokenTableManager(DataSource dataSource) {
        this.dataSource = dataSource;
    }


    /**
     * creates a new row in tokens table
     Precondition: token is non-null, 32 characters long, and alphanumeric
     *     (validated via FieldValidator#getValidOrNullToken())
     * @param token  String object representing random set of alphaNumeric Characters related to specific user (encrypted userId)
     * @param userId int object representing user identifier in database, not encrypted
     *
     */
    public void insertToken(String token, int userId) {

        if (userId <= 0) {
            throw new IllegalArgumentException("TokenTableManager -> insertToken(): invalid arguments: \n"
                    + "userID: " + userId);
        }

        String sql = "INSERT INTO tokens (token, user_id) VALUES (?, ?)";
        try (Connection connection = dataSource.getConnection();
             PreparedStatement preparedStatement = connection.prepareStatement(sql)) {
            preparedStatement.setString(1, token);
            preparedStatement.setInt(2, userId);

            if (preparedStatement.executeUpdate() == 1) {
                System.out.println("TokenTableManager -> insertToken(): inserted new token successfully");
            }
        } catch (SQLException e) {
            throw new RuntimeException(e);
        }
    }


    /**
     * converts token to userId.
     * searches the userId and expiry time in tokens table based on token passed in as an argument
     * Precondition: token is non-null, 32 characters long, and alphanumeric
     *     (validated via FieldValidator#getValidOrNullToken())
     * @param token String object token given by client related to the user
     * @return int object representing the userId (user identifier in database)
     *      or returns -1 if no match found in database
     * @throws IllegalStateException if token is expired
     * @throws RuntimeException when SQL fails
     */
    public int getUserId(String token) {
        String sql = "SELECT user_id, expires_at FROM tokens WHERE token = ?";

        try (Connection connection = dataSource.getConnection();
             PreparedStatement preparedStatement = connection.prepareStatement(sql)) {
            preparedStatement.setString(1, token);

            try (ResultSet resultSet = preparedStatement.executeQuery()) {
                if (resultSet.next()) {
                    Timestamp expiryTimestamp = resultSet.getTimestamp("expires_at");
                    if (expiryTimestamp == null || expiryTimestamp.toLocalDateTime().isBefore(LocalDateTime.now(ZoneOffset.UTC))) {
                        throw new IllegalStateException("TokenTableManager -> getUserId(): token expired. ask user to sign in again");
                    }
                    return resultSet.getInt("user_id");
                }
            }
        } catch (SQLException e) {
            throw new RuntimeException(e);
        }
        return -1;
    }


    /**
     * scans the tokens table in database and deletes expired tokens from the table
     */
    public void cleanUpExpiredTokens() {
        String sql = "DELETE FROM tokens WHERE expires_at <= NOW()";

        try (Connection connection = dataSource.getConnection();
             PreparedStatement preparedStatement = connection.prepareStatement(sql)) {

            int rowsDeleted = preparedStatement.executeUpdate();
            System.out.println("TokenTableManager -> CleanUpExpiredTokens(): deleted " + rowsDeleted + " expired rows");

        } catch (SQLException e) {
            throw new RuntimeException(e);
        }
    }
}