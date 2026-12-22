package com.pletl.pack.common;

import java.text.Normalizer;
import java.util.Locale;
import java.util.regex.Pattern;

/** Turns text into a simple searchable form: lowercase, no accents, single spaces. */
public final class TextNormalizer {

    private static final Pattern MARKS = Pattern.compile("\\p{M}+");
    private static final Pattern SEPARATORS = Pattern.compile("[\\s\\-_.,/'’`]+");

    private TextNormalizer() {
    }

    /** "  Cluj-Napoca " -> "cluj napoca", "München" -> "munchen", "Iași" -> "iasi". */
    public static String normalize(String text) {
        if (text == null) {
            return "";
        }
        String lower = text.toLowerCase(Locale.ROOT)
                .replace("ß", "ss")
                .replace("æ", "ae")
                .replace("œ", "oe")
                .replace("ø", "o")
                .replace("ł", "l")
                .replace("đ", "d")
                .replace("ı", "i");
        String withoutAccents = MARKS.matcher(Normalizer.normalize(lower, Normalizer.Form.NFD)).replaceAll("");
        return SEPARATORS.matcher(withoutAccents).replaceAll(" ").strip();
    }

    /** Keeps only the digits: "+40 (721) 123-456" -> "40721123456". */
    public static String digitsOnly(String text) {
        return text == null ? "" : text.replaceAll("\\D", "");
    }
}
