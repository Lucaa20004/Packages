package com.pletl.pack.common;

import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;

import static org.assertj.core.api.Assertions.assertThat;

class PhoneInputTest {

    @ParameterizedTest
    @ValueSource(strings = {
            "+40 721 123 456", "+49-170-1234567", "0721123456", "+43 (1) 234 5678",
            "0049 89 123456", "+40721123456", "0721.123.456", "089/123456"})
    void acceptsCommonFormats(String phone) {
        assertThat(PhoneInput.clean(phone)).isNotNull();
    }

    @ParameterizedTest
    @ValueSource(strings = {"", "abc", "12345", "+40 721 abc", "1234567890123456", "40+721123456", "+"})
    void rejectsNonsense(String phone) {
        assertThat(PhoneInput.clean(phone)).isNull();
    }

    @org.junit.jupiter.api.Test
    void tidiesSpaces() {
        assertThat(PhoneInput.clean("  +40   721 123  456 ")).isEqualTo("+40 721 123 456");
    }
}
