package com.pletl.pack.common;

import java.util.regex.Pattern;

/**
 * Light phone validation: international formats with +, spaces, dashes, dots, slashes and
 * brackets are fine, as long as there are 6 to 15 digits. The number is kept as typed.
 */
public final class PhoneInput {

    private static final Pattern ALLOWED = Pattern.compile("\\+?[0-9 ()./\\-]+");

    private PhoneInput() {
    }

    /** Tidies spaces; returns null if the number is not acceptable. */
    public static String clean(String text) {
        if (text == null) {
            return null;
        }
        String cleaned = text.strip().replaceAll("\\s+", " ");
        if (!ALLOWED.matcher(cleaned).matches()) {
            return null;
        }
        int digits = TextNormalizer.digitsOnly(cleaned).length();
        return digits >= 6 && digits <= 15 ? cleaned : null;
    }
}
