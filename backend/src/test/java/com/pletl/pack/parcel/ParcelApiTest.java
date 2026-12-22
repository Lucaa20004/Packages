package com.pletl.pack.parcel;

import com.jayway.jsonpath.JsonPath;
import com.pletl.pack.ApiTestSupport;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.MediaType;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.context.bean.override.mockito.MockitoSpyBean;

import java.math.BigDecimal;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.hamcrest.Matchers.contains;
import static org.hamcrest.Matchers.hasSize;
import static org.mockito.Mockito.doReturn;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class ParcelApiTest extends ApiTestSupport {

    @MockitoSpyBean
    CodeGenerator codeGenerator;

    CreatedRoute route;     // București, Sibiu, Wien, München
    CreatedRoute other;     // Iași, Köln

    @BeforeEach
    void setUp() throws Exception {
        clearDatabase();
        route = createRoute("București – München", "București", "Sibiu", "Wien", "München");
        other = createRoute("Iași – Köln", "Iași", "Köln");
    }

    private String valid(String price) {
        return packageJson("Max Mustermann", "+49 170 1234567", route.id(), route.city(0), route.city(3), price, "12,5");
    }

    @Test
    void createReturnsGeneratedCodeAndStoresEverything() throws Exception {
        String json = createPackage(valid("85,50"))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.customerName").value("Max Mustermann"))
                .andExpect(jsonPath("$.phone").value("+49 170 1234567"))
                .andExpect(jsonPath("$.fromCity").value("București"))
                .andExpect(jsonPath("$.toCity").value("München"))
                .andExpect(jsonPath("$.routeName").value("București – München"))
                .andExpect(jsonPath("$.price").value("85.50"))
                .andExpect(jsonPath("$.weightKg").value("12.50"))
                .andExpect(jsonPath("$.createdAt").isNotEmpty())
                .andReturn().getResponse().getContentAsString();
        String code = JsonPath.read(json, "$.code");
        assertThat(CodeGenerator.isValid(code)).isTrue();
    }

    @Test
    void priceIsStoredAsExactDecimalWithCommaOrDot() throws Exception {
        createPackage(valid("12,3")).andExpect(jsonPath("$.price").value("12.30"));
        createPackage(valid("0.1")).andExpect(jsonPath("$.price").value("0.10"));
        createPackage(valid("1.234,56")).andExpect(jsonPath("$.price").value("1234.56"));

        BigDecimal sum = jdbc.queryForObject("SELECT SUM(price_eur) FROM packages", BigDecimal.class);
        assertThat(sum).isEqualByComparingTo("1246.96");
        String type = jdbc.queryForObject(
                "SELECT data_type FROM information_schema.columns WHERE table_name = 'packages' AND column_name = 'price_eur'",
                String.class);
        assertThat(type.toUpperCase()).isIn("NUMERIC", "DECIMAL");
    }

    @Test
    void priceIsNeverCalculatedFromWeight() throws Exception {
        String a = packageJson("A Test", "+40 721 000 001", route.id(), route.city(0), route.city(3), "50", "1");
        String b = packageJson("B Test", "+40 721 000 002", route.id(), route.city(0), route.city(3), "50", "100");
        createPackage(a).andExpect(jsonPath("$.price").value("50.00"));
        createPackage(b).andExpect(jsonPath("$.price").value("50.00"));
    }

    @Test
    void badPricesAreExplained() throws Exception {
        createPackage(valid("")).andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.fieldErrors.price").value("price.required"));
        createPackage(valid("abc")).andExpect(jsonPath("$.fieldErrors.price").value("price.invalid"));
        createPackage(valid("12,345")).andExpect(jsonPath("$.fieldErrors.price").value("price.tooManyDecimals"));
        createPackage(valid("0")).andExpect(jsonPath("$.fieldErrors.price").value("price.positive"));
        createPackage(valid("-5")).andExpect(jsonPath("$.fieldErrors.price").value("price.invalid"));
        createPackage(valid("1000000000")).andExpect(jsonPath("$.fieldErrors.price").value("price.tooLarge"));
    }

    @Test
    void weightIsOptional() throws Exception {
        createPackage(packageJson("No Weight", "+40 721 000 001", route.id(), route.city(0), route.city(3), "10", null))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.weightKg").doesNotExist());
        createPackage(packageJson("Empty Weight", "+40 721 000 001", route.id(), route.city(0), route.city(3), "10", ""))
                .andExpect(status().isCreated());
        createPackage(packageJson("Bad Weight", "+40 721 000 001", route.id(), route.city(0), route.city(3), "10", "heavy"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.fieldErrors.weightKg").value("weight.invalid"));
    }

    @Test
    void fromAndToMustDifferAndBeOnTheChosenRoute() throws Exception {
        createPackage(packageJson("Same", "+40 721 000 001", route.id(), route.city(1), route.city(1), "10", null))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.fieldErrors.toCityId").value("city.sameFromTo"));

        // Köln belongs to the other route.
        createPackage(packageJson("Wrong", "+40 721 000 001", route.id(), route.city(0), other.city(1), "10", null))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.fieldErrors.toCityId").value("city.notOnRoute"));

        createPackage(packageJson("Missing", "+40 721 000 001", route.id(), null, null, "10", null))
                .andExpect(jsonPath("$.fieldErrors.fromCityId").value("fromCity.required"))
                .andExpect(jsonPath("$.fieldErrors.toCityId").value("toCity.required"));

        createPackage(packageJson("No route", "+40 721 000 001", null, route.city(0), route.city(1), "10", null))
                .andExpect(jsonPath("$.fieldErrors.routeId").value("route.required"));

        createPackage(packageJson("Gone route", "+40 721 000 001", 999999L, route.city(0), route.city(1), "10", null))
                .andExpect(jsonPath("$.fieldErrors.routeId").value("route.notFound"));
    }

    @Test
    void vansTravelInBothDirections() throws Exception {
        createPackage(packageJson("Backwards", "+49 170 1234567", route.id(), route.city(3), route.city(0), "40", null))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.fromCity").value("München"))
                .andExpect(jsonPath("$.toCity").value("București"));
    }

    @Test
    void allProblemsAreReportedAtOnce() throws Exception {
        createPackage(packageJson("", "abc", route.id(), route.city(0), route.city(0), "x", null))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.error").value("validation"))
                .andExpect(jsonPath("$.fieldErrors.customerName").value("customerName.required"))
                .andExpect(jsonPath("$.fieldErrors.phone").value("phone.invalid"))
                .andExpect(jsonPath("$.fieldErrors.price").value("price.invalid"))
                .andExpect(jsonPath("$.fieldErrors.toCityId").value("city.sameFromTo"));
    }

    @Test
    void codeUniquenessIsEnforcedByTheDatabase() throws Exception {
        String json = createPackage(valid("10")).andReturn().getResponse().getContentAsString();
        String code = JsonPath.read(json, "$.code");
        assertThatThrownBy(() -> jdbc.update("""
                INSERT INTO packages (code, customer_name, phone, route_id, from_city_id, to_city_id, price_eur, created_at)
                SELECT code, customer_name, phone, route_id, from_city_id, to_city_id, price_eur, created_at
                FROM packages WHERE code = ?""", code))
                .isInstanceOf(DataIntegrityViolationException.class);
    }

    @Test
    void codeCollisionIsRetriedWithANewCode() throws Exception {
        String json = createPackage(valid("10")).andReturn().getResponse().getContentAsString();
        String existing = JsonPath.read(json, "$.code");

        // The generator first returns the existing code, then a fresh one.
        doReturn(existing).doReturn("ABCDEFGHJK").when(codeGenerator).next();
        createPackage(valid("20"))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.code").value("ABCDEFGHJK"));
        verify(codeGenerator, times(3)).next();
        assertThat(jdbc.queryForObject("SELECT COUNT(*) FROM packages", Integer.class)).isEqualTo(2);
    }

    @Test
    void codeNeverChangesOnEdit() throws Exception {
        String json = createPackage(valid("10")).andReturn().getResponse().getContentAsString();
        Integer id = JsonPath.read(json, "$.id");
        String code = JsonPath.read(json, "$.code");
        String createdAt = JsonPath.read(json, "$.createdAt");

        mvc.perform(put("/api/packages/" + id).contentType(MediaType.APPLICATION_JSON)
                        .content(packageJson("New Name", "+40 721 999 999", other.id(), other.city(1), other.city(0), "99.9", null)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.code").value(code))
                .andExpect(jsonPath("$.createdAt").value(createdAt))
                .andExpect(jsonPath("$.customerName").value("New Name"))
                .andExpect(jsonPath("$.routeName").value("Iași – Köln"))
                .andExpect(jsonPath("$.fromCity").value("Köln"))
                .andExpect(jsonPath("$.price").value("99.90"))
                .andExpect(jsonPath("$.weightKg").doesNotExist());
    }

    @Test
    void failedEditChangesNothing() throws Exception {
        String json = createPackage(valid("10")).andReturn().getResponse().getContentAsString();
        Integer id = JsonPath.read(json, "$.id");
        mvc.perform(put("/api/packages/" + id).contentType(MediaType.APPLICATION_JSON)
                        .content(packageJson("Changed", "+40 721 999 999", route.id(), route.city(0), route.city(0), "10", null)))
                .andExpect(status().isBadRequest());
        mvc.perform(get("/api/packages/" + id)).andExpect(jsonPath("$.customerName").value("Max Mustermann"));
    }

    @Test
    void deleteRemovesThePackage() throws Exception {
        String json = createPackage(valid("10")).andReturn().getResponse().getContentAsString();
        Integer id = JsonPath.read(json, "$.id");
        mvc.perform(delete("/api/packages/" + id)).andExpect(status().isNoContent());
        mvc.perform(get("/api/packages/" + id)).andExpect(status().isNotFound())
                .andExpect(jsonPath("$.error").value("package.notFound"));
    }

    @Test
    void hubSearchFindsByCodeNamePhoneOrCityNewestFirst() throws Exception {
        String first = createPackage(packageJson("Ana Popescu", "+40 721 123 456", route.id(), route.city(0), route.city(3), "10", null))
                .andReturn().getResponse().getContentAsString();
        createPackage(packageJson("Jürgen Klein", "+49 89 555 0101", other.id(), other.city(0), other.city(1), "20", null));
        String code = JsonPath.read(first, "$.code");

        mvc.perform(get("/api/packages"))
                .andExpect(jsonPath("$.total").value(2))
                .andExpect(jsonPath("$.items[*].customerName").value(contains("Jürgen Klein", "Ana Popescu")));

        mvc.perform(get("/api/packages").param("q", code.toLowerCase()))
                .andExpect(jsonPath("$.items[*].code").value(contains(code)));
        mvc.perform(get("/api/packages").param("q", "popescu"))
                .andExpect(jsonPath("$.items", hasSize(1)));
        mvc.perform(get("/api/packages").param("q", "jurgen"))
                .andExpect(jsonPath("$.items[0].customerName").value("Jürgen Klein"));
        mvc.perform(get("/api/packages").param("q", "0721 123"))     // national format finds +40 721 123...
                .andExpect(jsonPath("$.items[0].customerName").value("Ana Popescu"));
        mvc.perform(get("/api/packages").param("q", "Munich"))
                .andExpect(jsonPath("$.items[0].customerName").value("Ana Popescu"));
        mvc.perform(get("/api/packages").param("q", "cologne"))
                .andExpect(jsonPath("$.items[0].customerName").value("Jürgen Klein"));
        mvc.perform(get("/api/packages").param("q", "nobody"))
                .andExpect(jsonPath("$.total").value(0));
        mvc.perform(get("/api/packages").param("routeId", String.valueOf(other.id())))
                .andExpect(jsonPath("$.items", hasSize(1)))
                .andExpect(jsonPath("$.items[0].customerName").value("Jürgen Klein"));
        mvc.perform(get("/api/packages").param("q", "ana").param("routeId", String.valueOf(other.id())))
                .andExpect(jsonPath("$.total").value(0));
    }

    @Test
    void phoneValidationIsLight() throws Exception {
        createPackage(packageJson("P", "+40 (721) 123-456", route.id(), route.city(0), route.city(1), "10", null))
                .andExpect(status().isCreated());
        createPackage(packageJson("P", "", route.id(), route.city(0), route.city(1), "10", null))
                .andExpect(jsonPath("$.fieldErrors.phone").value("phone.required"));
        createPackage(packageJson("P", "call me", route.id(), route.city(0), route.city(1), "10", null))
                .andExpect(jsonPath("$.fieldErrors.phone").value("phone.invalid"));
    }

    @Test
    void malformedJsonGivesAFriendlyError() throws Exception {
        createPackage("{not json").andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.error").value("request.invalid"));
    }
}
