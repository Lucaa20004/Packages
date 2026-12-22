package com.pletl.pack;

import com.jayway.jsonpath.JsonPath;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;

import java.util.List;
import java.util.stream.Collectors;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/** Small helpers so tests read like the user flow. */
public abstract class ApiTestSupport {

    @Autowired
    protected MockMvc mvc;

    @Autowired
    protected JdbcTemplate jdbc;

    protected void clearDatabase() {
        jdbc.update("DELETE FROM packages");
        jdbc.update("DELETE FROM route_cities");
        jdbc.update("DELETE FROM routes");
    }

    /** A created route: its id and its city ids in order. */
    protected record CreatedRoute(long id, List<Long> cityIds, String json) {
        public long city(int index) {
            return cityIds.get(index);
        }
    }

    protected CreatedRoute createRoute(String name, String... cities) throws Exception {
        String json = mvc.perform(post("/api/routes").contentType(MediaType.APPLICATION_JSON)
                        .content(routeJson(name, cities)))
                .andExpect(status().isCreated())
                .andReturn().getResponse().getContentAsString();
        List<Number> ids = JsonPath.read(json, "$.cities[*].id");
        return new CreatedRoute(((Number) JsonPath.read(json, "$.id")).longValue(),
                ids.stream().map(Number::longValue).toList(), json);
    }

    protected static String routeJson(String name, String... cities) {
        String list = java.util.Arrays.stream(cities)
                .map(c -> "{\"name\":" + quote(c) + "}")
                .collect(Collectors.joining(","));
        return "{\"name\":" + quote(name) + ",\"cities\":[" + list + "]}";
    }

    /** Cities as [id or null, name] pairs, for updates. */
    protected ResultActions updateRoute(long routeId, String name, Object[]... cities) throws Exception {
        String list = java.util.Arrays.stream(cities)
                .map(c -> "{\"id\":" + c[0] + ",\"name\":" + quote((String) c[1]) + "}")
                .collect(Collectors.joining(","));
        return mvc.perform(put("/api/routes/" + routeId).contentType(MediaType.APPLICATION_JSON)
                .content("{\"name\":" + quote(name) + ",\"cities\":[" + list + "]}"));
    }

    protected static String packageJson(String name, String phone, Long routeId, Long from, Long to,
                                        String price, String weight) {
        return "{\"customerName\":" + quote(name) + ",\"phone\":" + quote(phone)
                + ",\"routeId\":" + routeId + ",\"fromCityId\":" + from + ",\"toCityId\":" + to
                + ",\"price\":" + quote(price) + ",\"weightKg\":" + quote(weight) + "}";
    }

    protected ResultActions createPackage(String json) throws Exception {
        return mvc.perform(post("/api/packages").contentType(MediaType.APPLICATION_JSON).content(json));
    }

    protected static String quote(String s) {
        return s == null ? "null" : "\"" + s.replace("\\", "\\\\").replace("\"", "\\\"") + "\"";
    }
}
