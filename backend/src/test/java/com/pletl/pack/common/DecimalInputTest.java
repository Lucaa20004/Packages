package com.pletl.pack.common;

import com.pletl.pack.common.DecimalInput.InvalidAmountException;
import com.pletl.pack.common.DecimalInput.Problem;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;
import org.junit.jupiter.params.provider.NullAndEmptySource;
import org.junit.jupiter.params.provider.ValueSource;

import java.math.BigDecimal;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class DecimalInputTest {

    private static final BigDecimal MAX = new BigDecimal("100000000");

    @ParameterizedTest(name = "\"{0}\" -> {1}")
    @CsvSource(delimiter = '|', value = {
            "12        | 12.00",
            "12,5      | 12.50",
            "12.5      | 12.50",
            "12,50     | 12.50",
            "12.50     | 12.50",
            "0,99      | 0.99",
            ",5        | 0.50",
            "12.       | 12.00",
            "  45,00   | 45.00",
            "€ 45,10   | 45.10",
            "45 EUR    | 45.00",
            "2,5 kg    | 2.50",
            "1.234,56  | 1234.56",
            "1,234.56  | 1234.56",
            "1 234,56  | 1234.56",
            "1.234.567 | 1234567.00",
            "1,234,567 | 1234567.00",
            "99999999.99 | 99999999.99",
    })
    void readsCommaOrDotAmounts(String typed, String expected) {
        BigDecimal value = DecimalInput.parse(typed, MAX);
        assertThat(value).isEqualByComparingTo(expected);
        assertThat(value.scale()).isEqualTo(2);
        assertThat(value.toPlainString()).isEqualTo(new BigDecimal(expected).setScale(2).toPlainString());
    }

    @ParameterizedTest
    @NullAndEmptySource
    @ValueSource(strings = {"   ", "€"})
    void emptyIsReported(String typed) {
        assertProblem(typed, Problem.EMPTY);
    }

    @ParameterizedTest
    @ValueSource(strings = {"abc", "12a", "-5", "1e5", "12,5,0.1", "1.23.45", ".", ",", "12.345,6.7", "1234.567,89"})
    void garbageIsInvalid(String typed) {
        assertProblem(typed, Problem.INVALID);
    }

    @ParameterizedTest
    @ValueSource(strings = {"12,345", "1.234", "0,001", "12.555"})
    void moreThanTwoDecimalsIsRejectedRatherThanGuessed(String typed) {
        assertProblem(typed, Problem.TOO_MANY_DECIMALS);
    }

    @ParameterizedTest
    @ValueSource(strings = {"100000000", "100.000.000", "999999999,99"})
    void tooLargeIsRejected(String typed) {
        assertProblem(typed, Problem.TOO_LARGE);
    }

    @org.junit.jupiter.api.Test
    void neverLosesPrecisionLikeFloatingPointWould() {
        BigDecimal sum = DecimalInput.parse("0,10", MAX).add(DecimalInput.parse("0.20", MAX));
        assertThat(sum.toPlainString()).isEqualTo("0.30");
    }

    private static void assertProblem(String typed, Problem problem) {
        assertThatThrownBy(() -> DecimalInput.parse(typed, MAX))
                .isInstanceOf(InvalidAmountException.class)
                .extracting(e -> ((InvalidAmountException) e).problem())
                .isEqualTo(problem);
    }
}
