package stefaniuk.database;

import org.springframework.security.crypto.encrypt.TextEncryptor;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Repository;
import stefaniuk.data.SignInDto;
import stefaniuk.data.UserRegistrationDto;
import stefaniuk.data.UserSettings;
import stefaniuk.data.UserSettingsResponseDto;
import stefaniuk.exceptions.UserAlreadyExistsException;

import javax.sql.DataSource;
import java.sql.Connection;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.sql.SQLException;

/**
 * dedicated to handle queries related to user table in database
 */
@Repository
public class UserTableManager {

    private final DataSource dataSource;
    private final PasswordEncoder passwordEncoder;
    private final TextEncryptor textEncryptor;


    public UserTableManager(DataSource dataSource,
                            PasswordEncoder passwordEncoder,
                            TextEncryptor textEncryptor) {
        this.dataSource = dataSource;
        this.passwordEncoder = passwordEncoder;
        this.textEncryptor = textEncryptor;
    }

    /**
     * inserts new row into database's user table, creating new user
     * @param userData populated UserRegistrationDto object representing user settings
     * @throws UserAlreadyExistsException if user_name violates the unique constraint
     * @throws RuntimeException when SQL fails
     */
    public void signUp(UserRegistrationDto userData){
        if(userData == null){
            return;
        }

        String sql ="INSERT INTO users (user_name, password, full_name, home_address, hst_number, hourly_rate, phone_number) " +
                "VALUES(?, ?, ?, ?, ?, ?, ?)";

        try (Connection connection = dataSource.getConnection();
             PreparedStatement preparedStatement = connection.prepareStatement(sql)) {

            String encodedPassword = passwordEncoder.encode(userData.getPassword());

            preparedStatement.setString(1, trimOrNull(userData.getUserName()));
            preparedStatement.setString(2, encodedPassword);
            preparedStatement.setString(3, encryptIfPresent(trimOrNull(userData.getFullName())));
            preparedStatement.setString(4, encryptIfPresent(trimOrNull(userData.getHomeAddress())));
            preparedStatement.setString(5, encryptIfPresent(trimOrNull(userData.getHstNumber())));
            preparedStatement.setDouble(6, userData.getHourlyRate());
            preparedStatement.setString(7, encryptIfPresent(trimOrNull(userData.getPhoneNumber())));

            preparedStatement.executeUpdate();

        } catch (SQLException e) {
            //  23505 is PostgreSQL's code for violation of uniqueness (of user_name)
            if ("23505".equals(e.getSQLState())) {
                throw new UserAlreadyExistsException("UserTableManager -> signUp(): user_name already exists");
            }
            throw new RuntimeException(e);
        }
    }


    /**
     * fetches the unique id corresponding to the user.
     * searches for user id based on username and password (provided when you sign in)
     * @param singInData populated SignInDto object containing the username and password
     * @return int representing the id, -1 if no username or password found in the database
     * @throws RuntimeException when SQL fails
     */
    public int getIDbyNameAndPassword(SignInDto singInData){
        if(singInData == null){
            return -1;
        }

        String sql = "SELECT id, password FROM users WHERE user_name = ?";

        try (Connection connection = dataSource.getConnection();
             PreparedStatement preparedStatement = connection.prepareStatement(sql)) {

            preparedStatement.setString(1, trimOrNull(singInData.getUserName()));

            // Executes the query to fetch the stored id and password of user with provided username
            try (ResultSet resultSet = preparedStatement.executeQuery()) {
                if(resultSet.next()){ // if pointer can move to actual data (if data exists)
                    if (passwordEncoder.matches(singInData.getPassword(), resultSet.getString("password"))) {
                        return resultSet.getInt("id");
                    }
                }
                return -1;
            }
        } catch (SQLException e) {
            throw new RuntimeException(e);
        }
    }


    /**
     * fetches the user settings for user with corresponding id (id passed as argument)
     * @param id int representing the id of user to search the settings for
     * @return populated UserSettings objects containing user settings or null, if no user exists
     * @throws RuntimeException when SQL fails
     */
    public UserSettings fetchUserSettings(int id){
        if (id <= 0) return null;


        String sql = "SELECT full_name, home_address, hst_number, hourly_rate, phone_number FROM users WHERE id = ?";

        try (Connection connection = dataSource.getConnection();
             PreparedStatement preparedStatement = connection.prepareStatement(sql)) {

            preparedStatement.setInt(1, id);

            try(ResultSet resultSet = preparedStatement.executeQuery()){
                if(resultSet.next()){ // if pointer can move to actual data (if data exists)

                    return new UserSettings(id,
                            decryptIfPresent(resultSet.getString("full_name")),
                            decryptIfPresent(resultSet.getString("phone_number")),
                            decryptIfPresent(resultSet.getString("home_address")),
                            decryptIfPresent(resultSet.getString("hst_number")),
                            resultSet.getDouble("hourly_rate"));
                } else {
                    return null;
                }
            }
        } catch (SQLException e) {
            throw new RuntimeException(e);
        }
    }


    /**
     * fetches the user settings for user with corresponding id (id passed as argument)
     * used when fetching user settings to send them to the client
     * @param id int representing the id of user to search the settings for
     * @return UserSettingsResponseDto objects containing user settings or null, if no user exists
     * @throws RuntimeException when SQL fails
     */
    public UserSettingsResponseDto fetchUserSettingsDto(int id){
        if (id <= 0) return null;


        String sql = "SELECT user_name, full_name, home_address, hst_number, hourly_rate, phone_number FROM users WHERE id = ?";

        try (Connection connection = dataSource.getConnection();
             PreparedStatement preparedStatement = connection.prepareStatement(sql)) {

            preparedStatement.setInt(1, id);

            try(ResultSet resultSet = preparedStatement.executeQuery()){
                if(resultSet.next()){
                    String userName = resultSet.getString("user_name");
                    UserSettings settings = new UserSettings(id,
                            decryptIfPresent(resultSet.getString("full_name")),
                            decryptIfPresent(resultSet.getString("phone_number")),
                            decryptIfPresent(resultSet.getString("home_address")),
                            decryptIfPresent(resultSet.getString("hst_number")),
                            resultSet.getDouble("hourly_rate"));

                    return new UserSettingsResponseDto(userName, settings);
                } else {
                    return null;
                }
            }
        } catch (SQLException e) {
            throw new RuntimeException(e);
        }
    }


    /**
     * updates existing row for the user in the users table in database
     * @param userID unique ID for the user for who you change data
     * @param userData populated UserRegistrationDto object representing new data
     * @throws IllegalArgumentException if userData is null or invalid id
     * @throws RuntimeException when SQL fails
     */
    public void updateUserSettings(int userID, UserRegistrationDto userData){
        if (userData == null || userID <= 0) {
            throw new IllegalArgumentException("UserTableManager -> updateUserSettings(): null inputs or invalid userId");
        }

        String sql = "UPDATE users SET full_name = ?," +
                " home_address = ?, hst_number = ?, hourly_rate = ? , phone_number = ? WHERE id = ?";

        try (Connection connection = dataSource.getConnection();
             PreparedStatement preparedStatement = connection.prepareStatement(sql)) {

            // fills in ? placeholders in sql String with  values
            preparedStatement.setString(1, encryptIfPresent(trimOrNull(userData.getFullName())));
            preparedStatement.setString(2, encryptIfPresent(trimOrNull(userData.getHomeAddress())));
            preparedStatement.setString(3, encryptIfPresent(trimOrNull(userData.getHstNumber())));
            preparedStatement.setDouble(4, userData.getHourlyRate());
            preparedStatement.setString(5, encryptIfPresent(trimOrNull(userData.getPhoneNumber())));
            preparedStatement.setInt(6, userID);

            preparedStatement.executeUpdate();

        } catch (SQLException sqlException) {
            throw new RuntimeException(sqlException);
        }
    }


    /**
     * checks whether the user already exists in the database
     * @return true if user exists in database
     * @throws RuntimeException when SQL fails
     */
    public boolean doesUserExist(UserRegistrationDto userData){
        if(userData == null){
            return false;
        }


        String sql = "SELECT EXISTS (SELECT 1 FROM users WHERE user_name = ?)";

        try (Connection connection = dataSource.getConnection();
             PreparedStatement preparedStatement = connection.prepareStatement(sql)) {

            preparedStatement.setString(1, trimOrNull(userData.getUserName()));

            try (ResultSet resultSet = preparedStatement.executeQuery()) {

                // Moves cursor to the single returned row containing the boolean result
                if (resultSet.next())
                    return resultSet.getBoolean(1); // true if record exists, false if it does not

            }
        } catch (SQLException sqlException) {
            throw new RuntimeException(sqlException);
        }
        return false;
    }


    /**
     * Returns trimmed string
     * @param value String to trim
     * @return Trimmed string or null if value is null
     */
    private String trimOrNull(String value) {
        return (value == null) ? null : value.trim();
    }


    /**
     * Returns encrypted string using the TextEncryptor
     * @param rawText String to encrypt
     * @return Encrypted string or null if rawText is null or blank
     */
    private String encryptIfPresent(String rawText){
        return rawText == null || rawText.isBlank() ? null : textEncryptor.encrypt(rawText);
    }


    /**
     * Returns decrypted string using the TextEncryptor
     * @param encryptedText String to decrypt
     * @return Decrypted string or null if encryptedText is null or blank
     */
    private String decryptIfPresent(String encryptedText){
        return encryptedText == null || encryptedText.isBlank() ? null : textEncryptor.decrypt(encryptedText);
    }

}