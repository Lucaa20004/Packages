package com.pletl.pack.sample;

import com.pletl.pack.ApiTestSupport;
import org.junit.jupiter.api.Test;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.context.TestPropertySource;

import static org.hamcrest.Matchers.hasSize;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/** Runs the real sample migration (in its own database) and removes it again. */
@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
@TestPropertySource(properties = {
        "spring.datasource.url=jdbc:h2:mem:pletl-samples;MODE=PostgreSQL;DATABASE_TO_LOWER=TRUE;DEFAULT_NULL_ORDERING=HIGH;DB_CLOSE_DELAY=-1",
        "spring.flyway.locations=classpath:db/migration,classpath:db/samples"
})
class SampleDataTest extends ApiTestSupport {

    @Test
    void samplesLoadWithMunichAndCanBeRemoved() throws Exception {
        mvc.perform(get("/api/samples"))
                .andExpect(jsonPath("$.routes").value(3))
                .andExpect(jsonPath("$.packages").value(6));
        mvc.perform(get("/api/routes").param("city", "Munich"))
                .andExpect(jsonPath("$", hasSize(2)));
        mvc.perform(get("/api/packages"))
                .andExpect(jsonPath("$.total").value(6));

        // A real package on a sample route keeps that route.
        long routeId = jdbc.queryForObject("SELECT id FROM routes WHERE name = 'Iași – Köln'", Long.class);
        Long from = jdbc.queryForObject("SELECT id FROM route_cities WHERE route_id = ? AND name = 'Iași'", Long.class, routeId);
        Long to = jdbc.queryForObject("SELECT id FROM route_cities WHERE route_id = ? AND name = 'Köln'", Long.class, routeId);
        createPackage(packageJson("Real Customer", "+40 721 000 000", routeId, from, to, "30", null))
                .andExpect(status().isCreated());

        mvc.perform(delete("/api/samples"))
                .andExpect(jsonPath("$.packages").value(6))
                .andExpect(jsonPath("$.routes").value(2));
        mvc.perform(get("/api/samples"))
                .andExpect(jsonPath("$.routes").value(1))
                .andExpect(jsonPath("$.packages").value(0));
        mvc.perform(get("/api/packages"))
                .andExpect(jsonPath("$.items[0].customerName").value("Real Customer"));
    }
}
