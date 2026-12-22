package com.pletl.pack.route;

import com.pletl.pack.ApiTestSupport;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.test.context.ActiveProfiles;

import static org.hamcrest.Matchers.contains;
import static org.hamcrest.Matchers.containsInAnyOrder;
import static org.hamcrest.Matchers.hasSize;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class RouteApiTest extends ApiTestSupport {

    @BeforeEach
    void setUp() {
        clearDatabase();
    }

    @Test
    void createsRouteWithCitiesInOrder() throws Exception {
        CreatedRoute route = createRoute("Bucharest – Munich", "București", "Sibiu", "Wien", "München");
        mvc.perform(get("/api/routes/" + route.id()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.name").value("Bucharest – Munich"))
                .andExpect(jsonPath("$.cities[*].name").value(contains("București", "Sibiu", "Wien", "München")));
    }

    @Test
    void citySearchFindsEveryRouteContainingTheCityInAnyLanguage() throws Exception {
        CreatedRoute a = createRoute("A", "București", "Wien", "München");
        CreatedRoute b = createRoute("B", "Iași", "Wien", "Köln");
        createRoute("C", "Brașov", "Budapest");

        mvc.perform(get("/api/routes").param("city", "Munich"))
                .andExpect(jsonPath("$", hasSize(1)))
                .andExpect(jsonPath("$[0].id").value(a.id()))
                .andExpect(jsonPath("$[0].cities", hasSize(3)))
                .andExpect(jsonPath("$[0].matchedCityIds").value(contains((int) a.city(2))));

        mvc.perform(get("/api/routes").param("city", "vienna"))
                .andExpect(jsonPath("$[*].id").value(containsInAnyOrder((int) a.id(), (int) b.id())));
        mvc.perform(get("/api/routes").param("city", "Viena"))
                .andExpect(jsonPath("$", hasSize(2)));
        mvc.perform(get("/api/routes").param("city", "bukarest"))
                .andExpect(jsonPath("$[0].id").value(a.id()));
        mvc.perform(get("/api/routes").param("city", "MÜN"))
                .andExpect(jsonPath("$", hasSize(1)));
        mvc.perform(get("/api/routes").param("city", "Hamburg"))
                .andExpect(jsonPath("$", hasSize(0)));
        mvc.perform(get("/api/routes"))
                .andExpect(jsonPath("$", hasSize(3)));
    }

    @Test
    void rejectsInvalidRoutes() throws Exception {
        mvc.perform(post("/api/routes").contentType(MediaType.APPLICATION_JSON).content(routeJson(" ", "A", "B")))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.fieldErrors.name").value("route.nameRequired"));
        mvc.perform(post("/api/routes").contentType(MediaType.APPLICATION_JSON).content(routeJson("One city", "Wien")))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.fieldErrors.cities").value("route.tooFewCities"));
        mvc.perform(post("/api/routes").contentType(MediaType.APPLICATION_JSON)
                        .content(routeJson("Dupes", "München", "Wien", "Munchen")))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.fieldErrors.cities").value("route.duplicateCity"))
                .andExpect(jsonPath("$.params.city").value("Munchen"));
        mvc.perform(post("/api/routes").contentType(MediaType.APPLICATION_JSON).content(routeJson("Blank", "Wien", " ")))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.fieldErrors.cities").value("route.cityNameRequired"));

        createRoute("Taken", "A", "B");
        mvc.perform(post("/api/routes").contentType(MediaType.APPLICATION_JSON).content(routeJson("TAKEN", "C", "D")))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.fieldErrors.name").value("route.nameTaken"));
    }

    @Test
    void routeUsedByPackagesCannotBeDeleted() throws Exception {
        CreatedRoute route = createRoute("Used", "București", "Wien", "München");
        createPackage(packageJson("Max Test", "+49 170 1234567", route.id(), route.city(0), route.city(2), "50", null))
                .andExpect(status().isCreated());

        mvc.perform(delete("/api/routes/" + route.id()))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.error").value("route.inUse"))
                .andExpect(jsonPath("$.params.count").value(1))
                .andExpect(jsonPath("$.params.route").value("Used"));
        mvc.perform(get("/api/routes/" + route.id())).andExpect(status().isOk());
    }

    @Test
    void unusedRouteCanBeDeleted() throws Exception {
        CreatedRoute route = createRoute("Unused", "A", "B");
        mvc.perform(delete("/api/routes/" + route.id())).andExpect(status().isNoContent());
        mvc.perform(get("/api/routes/" + route.id()))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.error").value("route.notFound"));
    }

    @Test
    void cityUsedByPackageCannotBeRemovedButOthersCan() throws Exception {
        CreatedRoute route = createRoute("R", "București", "Sibiu", "Wien", "München");
        createPackage(packageJson("Max Test", "+49 170 1234567", route.id(), route.city(0), route.city(3), "50", null))
                .andExpect(status().isCreated());

        // Removing München (used as "to") is refused with the city name and count.
        updateRoute(route.id(), "R",
                new Object[]{route.city(0), "București"},
                new Object[]{route.city(1), "Sibiu"},
                new Object[]{route.city(2), "Wien"})
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.error").value("route.cityInUse"))
                .andExpect(jsonPath("$.params.city").value("München"))
                .andExpect(jsonPath("$.params.count").value(1));

        // Removing Sibiu (unused), reordering, renaming and adding a city all work.
        updateRoute(route.id(), "R renamed",
                new Object[]{route.city(3), "München"},
                new Object[]{route.city(2), "Wien"},
                new Object[]{null, "Linz"},
                new Object[]{route.city(0), "Bucuresti"})
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.name").value("R renamed"))
                .andExpect(jsonPath("$.cities[*].name").value(contains("München", "Wien", "Linz", "Bucuresti")))
                .andExpect(jsonPath("$.cities[0].id").value(route.city(3)))
                .andExpect(jsonPath("$.cities[0].packageCount").value(1))
                .andExpect(jsonPath("$.packageCount").value(1));

        // The package follows the renamed city.
        mvc.perform(get("/api/packages"))
                .andExpect(jsonPath("$.items[0].fromCity").value("Bucuresti"));
    }

    @Test
    void cityIdsFromAnotherRouteAreRejected() throws Exception {
        CreatedRoute a = createRoute("A", "X", "Y");
        CreatedRoute b = createRoute("B", "P", "Q");
        updateRoute(a.id(), "A", new Object[]{a.city(0), "X"}, new Object[]{b.city(0), "P"})
                .andExpect(status().isBadRequest());
    }
}
