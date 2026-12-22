package com.pletl.pack.common;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.regex.Pattern;

/**
 * Reads an amount typed by a person, with a comma or a dot as the decimal separator.
 * Accepted: "12", "12,5", "12.50", "1.234,56", "1,234.56", "1 234,56", "€ 12,50".
 * Rejected: anything ambiguous with more than 2 decimals, such as "1,234" (1.234 or 1234?).
 * Never uses floating point.
 */
public final class DecimalInput {

    public static final int SCALE = 2;

    private static final Pattern NOISE = Pattern.compile("[\\s\\u00A0\\u202F€]|(?i)eur|(?i)kg");
    private static final Pattern ALLOWED = Pattern.compile("[0-9.,]+");

    public enum Problem { EMPTY, INVALID, TOO_MANY_DECIMALS, TOO_LARGE }

    /** Thrown when the text is not a usable amount. */
    public static final class InvalidAmountException extends RuntimeException {
        private final Problem problem;

        InvalidAmountException(Problem problem) {
            super(problem.name());
            this.problem = problem;
        }

        public Problem problem() {
            return problem;
        }
    }

    private DecimalInput() {
    }

    /**
     * @param text     what the person typed
     * @param maxValue values must be strictly below this
     * @return the amount with exactly 2 decimals
     */
    public static BigDecimal parse(String text, BigDecimal maxValue) {
        String s = text == null ? "" : NOISE.matcher(text).replaceAll("");
        if (s.isEmpty()) {
            throw new InvalidAmountException(Problem.EMPTY);
        }
        if (!ALLOWED.matcher(s).matches()) {
            throw new InvalidAmountException(Problem.INVALID);
        }

        int lastDot = s.lastIndexOf('.');
        int lastComma = s.lastIndexOf(',');
        String integerPart;
        String fractionPart;

        if (lastDot >= 0 && lastComma >= 0) {
            // Both used: the one that comes last is the decimal separator.
            char decimal = lastDot > lastComma ? '.' : ',';
            int at = Math.max(lastDot, lastComma);
            integerPart = s.substring(0, at);
            fractionPart = s.substring(at + 1);
            if (fractionPart.indexOf('.') >= 0 || fractionPart.indexOf(',') >= 0
                    || integerPart.indexOf(decimal) >= 0) {
                throw new InvalidAmountException(Problem.INVALID);
            }
            integerPart = stripThousands(integerPart, decimal == '.' ? ',' : '.');
        } else if (lastDot >= 0 || lastComma >= 0) {
            char sep = lastDot >= 0 ? '.' : ',';
            if (s.indexOf(sep) != s.lastIndexOf(sep)) {
                // Used more than once ("1.234.567"): it can only be a thousands separator.
                integerPart = stripThousands(s, sep);
                fractionPart = "";
            } else {
                int at = s.indexOf(sep);
                integerPart = s.substring(0, at);
                fractionPart = s.substring(at + 1);
            }
        } else {
            integerPart = s;
            fractionPart = "";
        }

        if (integerPart.isEmpty() && fractionPart.isEmpty()) {
            throw new InvalidAmountException(Problem.INVALID);
        }
        if (fractionPart.length() > SCALE) {
            throw new InvalidAmountException(Problem.TOO_MANY_DECIMALS);
        }

        BigDecimal value = new BigDecimal((integerPart.isEmpty() ? "0" : integerPart)
                + (fractionPart.isEmpty() ? "" : "." + fractionPart));
        if (value.compareTo(maxValue) >= 0) {
            throw new InvalidAmountException(Problem.TOO_LARGE);
        }
        return value.setScale(SCALE, RoundingMode.UNNECESSARY);
    }

    /** "1.234.567" with separator '.' -> "1234567", checking the groups have 3 digits. */
    private static String stripThousands(String text, char separator) {
        String[] groups = text.split(Pattern.quote(String.valueOf(separator)), -1);
        if (groups.length > 1) {
            if (groups[0].isEmpty() || groups[0].length() > 3) {
                throw new InvalidAmountException(Problem.INVALID);
            }
            for (int i = 1; i < groups.length; i++) {
                if (groups[i].length() != 3) {
                    throw new InvalidAmountException(Problem.INVALID);
                }
            }
        }
        return String.join("", groups);
    }
}
