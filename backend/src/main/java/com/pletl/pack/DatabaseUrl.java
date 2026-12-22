package com.pletl.pack;

import java.net.URI;
import java.net.URLDecoder;
import java.nio.charset.StandardCharsets;
import java.util.Map;

/**
 * Turns a connection string as hosting providers give it (postgresql://user:password@host/db?sslmode=require,
 * e.g. Neon's DATABASE_URL) into the JDBC settings Spring needs. Lets you set one variable instead of three.
 */
final class DatabaseUrl {

    /** Checked in this order; the first one that is set wins. Direct (unpooled) ones first: Flyway needs a real session. */
    static final String[] VARIABLES = {"DATABASE_URL_UNPOOLED", "POSTGRES_URL_NON_POOLING", "DATABASE_URL", "POSTGRES_URL"};

    record Jdbc(String url, String username, String password) {
        @Override
        public String toString() {
            return "Jdbc[url=" + url + ", username=" + username + "]";
        }
    }

    private DatabaseUrl() {
    }

    /** @return JDBC settings, or null if the text is not a postgres:// or postgresql:// URL */
    static Jdbc parse(String text) {
        if (text == null || text.isBlank()) {
            return null;
        }
        URI uri;
        try {
            uri = URI.create(text.strip());
        } catch (IllegalArgumentException e) {
            return null;
        }
        String scheme = uri.getScheme();
        if (!"postgres".equals(scheme) && !"postgresql".equals(scheme) || uri.getHost() == null) {
            return null;
        }
        // Neon's pooled host ends its first part with "-pooler"; the direct host is the same name without it.
        String host = uri.getHost().replaceFirst("^([^.]+)-pooler\\.", "$1.");
        String port = uri.getPort() > 0 ? ":" + uri.getPort() : "";
        String database = uri.getRawPath() == null || uri.getRawPath().length() <= 1 ? "/postgres" : uri.getRawPath();

        String username = null;
        String password = null;
        String userInfo = uri.getRawUserInfo();
        if (userInfo != null) {
            int colon = userInfo.indexOf(':');
            username = decode(colon < 0 ? userInfo : userInfo.substring(0, colon));
            password = colon < 0 ? null : decode(userInfo.substring(colon + 1));
        }
        String sslmode = "require";
        if (uri.getRawQuery() != null) {
            for (String part : uri.getRawQuery().split("&")) {
                if (part.startsWith("sslmode=")) {
                    sslmode = decode(part.substring("sslmode=".length()));
                }
            }
        }
        return new Jdbc("jdbc:postgresql://" + host + port + database + "?sslmode=" + sslmode, username, password);
    }

    /** Sets spring.datasource.* from the first connection-string variable found, unless they are set some other way. */
    static void apply(Map<String, String> env) {
        if (env.get("SPRING_DATASOURCE_URL") != null || System.getProperty("spring.datasource.url") != null) {
            return;
        }
        for (String name : VARIABLES) {
            Jdbc jdbc = parse(env.get(name));
            if (jdbc != null) {
                System.setProperty("spring.datasource.url", jdbc.url());
                if (jdbc.username() != null) {
                    System.setProperty("spring.datasource.username", jdbc.username());
                }
                if (jdbc.password() != null) {
                    System.setProperty("spring.datasource.password", jdbc.password());
                }
                return;
            }
        }
    }

    private static String decode(String text) {
        return URLDecoder.decode(text.replace("+", "%2B"), StandardCharsets.UTF_8);
    }
}
