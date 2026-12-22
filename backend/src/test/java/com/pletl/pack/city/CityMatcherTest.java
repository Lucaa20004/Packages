package com.pletl.pack.city;

import com.pletl.pack.common.TextNormalizer;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;

import static org.assertj.core.api.Assertions.assertThat;

class CityMatcherTest {

    @ParameterizedTest(name = "\"{1}\" finds {0}")
    @CsvSource({
            // other-language names
            "München, Munich",
            "München, munchen",
            "München, Muenchen",
            "Munich, München",
            "Wien, Vienna",
            "Wien, Viena",
            "Vienna, Wien",
            "Viena, vienna",
            "București, Bucharest",
            "București, Bukarest",
            "București, Bucuresti",
            "Bucharest, București",
            "Köln, Cologne",
            "Nürnberg, Nuremberg",
            "Cluj-Napoca, Klausenburg",
            // capitals and accents
            "München, MÜNCHEN",
            "Iași, iasi",
            "Iași, IAȘI",
            "Brașov, brasov",
            "Brașov, Braşov",          // cedilla variant of ș
            "Târgu Mureș, targu mures",
            // partial words
            "München, mun",
            "München, Muni",
            "București, buc",
            "Cluj-Napoca, napoca",
            "Cluj-Napoca, cluj napo",
            "Frankfurt am Main, frankf",
            "Frankfurt am Main, main",
            "Stuttgart, stutt",
            // cities without known aliases still work
            "Făgăraș, fagaras",
            "Râmnicu Vâlcea, ramnicu",
    })
    void matches(String city, String typed) {
        assertThat(CityMatcher.matches(city, typed)).isTrue();
    }

    @ParameterizedTest(name = "\"{1}\" does not find {0}")
    @CsvSource({
            "München, Berlin",
            "Wien, Munich",
            "München, nchen",       // middle of a word
            "Sibiu, Sibiul",
            "București, Budapest",
    })
    void doesNotMatch(String city, String typed) {
        assertThat(CityMatcher.matches(city, typed)).isFalse();
    }

    @Test
    void emptySearchMatchesNothing() {
        assertThat(CityMatcher.matches("München", "")).isFalse();
        assertThat(CityMatcher.matches("München", "   ")).isFalse();
        assertThat(CityMatcher.matches("München", null)).isFalse();
    }

    @Test
    void normalizerRemovesAccentsCapitalsAndSeparators() {
        assertThat(TextNormalizer.normalize("  Cluj-Napoca ")).isEqualTo("cluj napoca");
        assertThat(TextNormalizer.normalize("ȘȚĂÂÎ șțăâî")).isEqualTo("staai staai");
        assertThat(TextNormalizer.normalize("Großwardein")).isEqualTo("grosswardein");
    }
}
