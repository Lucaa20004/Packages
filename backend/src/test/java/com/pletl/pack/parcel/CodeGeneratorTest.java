package com.pletl.pack.parcel;

import org.junit.jupiter.api.Test;

import java.util.HashSet;
import java.util.Set;

import static org.assertj.core.api.Assertions.assertThat;

class CodeGeneratorTest {

    private final CodeGenerator generator = new CodeGenerator();

    @Test
    void codesAreTenUppercaseLettersAndDigitsWithoutLookalikes() {
        for (int i = 0; i < 10_000; i++) {
            String code = generator.next();
            assertThat(code).hasSize(10).matches("[A-Z0-9]{10}").doesNotContainAnyWhitespaces();
            assertThat(code).doesNotContain("0", "O", "1", "I", "L");
            assertThat(CodeGenerator.isValid(code)).isTrue();
        }
    }

    @Test
    void alphabetIsExactlyTheAllowedCharacters() {
        Set<Character> expected = new HashSet<>();
        for (char c = 'A'; c <= 'Z'; c++) {
            expected.add(c);
        }
        for (char c = '0'; c <= '9'; c++) {
            expected.add(c);
        }
        expected.removeAll(Set.of('0', 'O', '1', 'I', 'L'));

        Set<Character> actual = new HashSet<>();
        CodeGenerator.ALPHABET.chars().forEach(c -> actual.add((char) c));
        assertThat(actual).isEqualTo(expected);
        assertThat(CodeGenerator.ALPHABET).hasSize(31);
    }

    @Test
    void everyAllowedCharacterIsUsed() {
        Set<Character> seen = new HashSet<>();
        for (int i = 0; i < 2_000; i++) {
            generator.next().chars().forEach(c -> seen.add((char) c));
        }
        assertThat(seen).hasSize(CodeGenerator.ALPHABET.length());
    }

    @Test
    void codesDoNotRepeatInPractice() {
        Set<String> codes = new HashSet<>();
        for (int i = 0; i < 50_000; i++) {
            codes.add(generator.next());
        }
        assertThat(codes).hasSize(50_000);
    }

    @Test
    void isValidRejectsWrongCodes() {
        assertThat(CodeGenerator.isValid(null)).isFalse();
        assertThat(CodeGenerator.isValid("ABCDEFGHJ")).isFalse();      // 9 chars
        assertThat(CodeGenerator.isValid("ABCDEFGHJKM")).isFalse();    // 11 chars
        assertThat(CodeGenerator.isValid("abcdefghjk")).isFalse();     // lowercase
        assertThat(CodeGenerator.isValid("ABCDEFGHJ0")).isFalse();     // zero
        assertThat(CodeGenerator.isValid("ABCDEFGHJO")).isFalse();     // letter O
        assertThat(CodeGenerator.isValid("ABCDEFGHJL")).isFalse();     // letter L
        assertThat(CodeGenerator.isValid("ABCDEFGHJ2")).isTrue();
    }
}
