package stefaniuk.database;

import com.zaxxer.hikari.HikariConfig;
import com.zaxxer.hikari.HikariDataSource;

import javax.sql.DataSource;
import java.sql.Connection;
import java.sql.SQLException;

/**
 * Provides a thread-safe pool of database connections via HikariCP
 */
public class DBConnector {

    private final HikariDataSource dataSource;
    private final String url = System.getenv("DB_URL");
    private final String user = System.getenv("DB_USER");
    private final String password = System.getenv("DB_PASSWORD");

    public DBConnector() {
        HikariConfig config = new HikariConfig();
        config.setJdbcUrl(url);
        config.setUsername(user);
        config.setPassword(password);
        config.setMaximumPoolSize(10); // max concurrent active connections

        this.dataSource = new HikariDataSource(config);
    }

    /**
     * Returns the shared DataSource so table managers can borrow connections per query
     * @return thread-safe DataSource instance
     */
    public DataSource getDataSource() {
        return this.dataSource;
    }

    /**
     * Borrows a connection from the pool
     * @return active Connection from the pool
     * @throws SQLException if a connection cannot be acquired
     */
    public Connection getConnection() throws SQLException {
        return this.dataSource.getConnection();
    }

    /**
     * Shuts down the connection pool and releases all database connections
     */
    public void closeConnection() {
        if (this.dataSource != null && !this.dataSource.isClosed()) {
            this.dataSource.close();
        }
    }
}