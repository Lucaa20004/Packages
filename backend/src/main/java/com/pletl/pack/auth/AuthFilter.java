package com.pletl.pack.auth;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.http.MediaType;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;
import java.time.Instant;
import java.util.Set;

/**
 * Every request needs a valid login cookie, except logging in and asking "am I logged in?".
 * Also adds basic security headers to every response.
 */
public class AuthFilter extends OncePerRequestFilter {

    private static final Set<String> PUBLIC = Set.of("/api/auth/login", "/api/auth/logout", "/api/auth/me");

    private final AuthProperties properties;
    private final AuthService auth;

    public AuthFilter(AuthProperties properties, AuthService auth) {
        this.properties = properties;
        this.auth = auth;
    }

    @Override
    protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response, FilterChain chain)
            throws ServletException, IOException {
        response.setHeader("X-Content-Type-Options", "nosniff");
        response.setHeader("X-Frame-Options", "DENY");
        response.setHeader("Referrer-Policy", "no-referrer");
        response.setHeader("Cache-Control", "no-store");

        if (!properties.enabled() || PUBLIC.contains(request.getRequestURI())) {
            chain.doFilter(request, response);
            return;
        }
        Instant expires = auth.currentSession(request);
        if (expires == null) {
            response.setStatus(HttpServletResponse.SC_UNAUTHORIZED);
            response.setContentType(MediaType.APPLICATION_JSON_VALUE);
            response.getWriter().write("{\"error\":\"auth.required\",\"params\":{},\"fieldErrors\":{}}");
            return;
        }
        auth.renewIfOld(expires, response);
        chain.doFilter(request, response);
    }
}
