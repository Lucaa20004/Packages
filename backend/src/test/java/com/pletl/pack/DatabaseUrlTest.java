package com.pletl.pack;

import org.junit.jupiter.api.Test;

import static org.assertj.core.api.Assertions.assertThat;

class DatabaseUrlTest {

    @Test
    void neonPooledStringBecomesDirectJdbcSettings() {
        DatabaseUrl.Jdbc jdbc = DatabaseUrl.parse(
                "postgresql://neondb_owner:npg_AbC123@ep-cool-name-a1b2c3-pooler.eu-central-1.aws.neon.tech/neondb?sslmode=require&channel_binding=require");
        assertThat(jdbc.url()).isEqualTo("jdbc:postgresql://ep-cool-name-a1b2c3.eu-central-1.aws.neon.tech/neondb?sslmode=require");
        assertThat(jdbc.username()).isEqualTo("neondb_owner");
        assertThat(jdbc.password()).isEqualTo("npg_AbC123");
        assertThat(jdbc.toString()).doesNotContain("npg_AbC123");
    }

    @Test
    void portEncodedPasswordAndDefaultSsl() {
        DatabaseUrl.Jdbc jdbc = DatabaseUrl.parse("postgres://app:p%40ss+word@db.example.com:5433/pletl");
        assertThat(jdbc.url()).isEqualTo("jdbc:postgresql://db.example.com:5433/pletl?sslmode=require");
        assertThat(jdbc.password()).isEqualTo("p@ss+word");
    }

    @Test
    void notAPostgresUrl() {
        assertThat(DatabaseUrl.parse(null)).isNull();
        assertThat(DatabaseUrl.parse("")).isNull();
        assertThat(DatabaseUrl.parse("mysql://a:b@host/db")).isNull();
        assertThat(DatabaseUrl.parse("not a url at all")).isNull();
        assertThat(DatabaseUrl.parse("psql 'postgresql://a:b@host/db'")).isNull();
    }
}
