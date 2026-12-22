package com.pletl.pack.city;

import com.pletl.pack.common.TextNormalizer;

/**
 * Decides whether a typed search text matches a city name.
 * Ignores capitals and accents, matches the start of any word ("mun" finds "München",
 * "napoca" finds "Cluj-Napoca") and knows other-language names ("Munich" finds "München").
 */
public final class CityMatcher {

    private CityMatcher() {
    }

    public static boolean matches(String cityName, String query) {
        String q = TextNormalizer.normalize(query);
        if (q.isEmpty()) {
            return false;
        }
        for (String variant : CityAliases.variantsOf(cityName)) {
            if (variant.startsWith(q) || variant.contains(" " + q)) {
                return true;
            }
        }
        return false;
    }
}
