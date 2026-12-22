package com.pletl.pack.sample;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/**
 * The sample routes and packages (sample = TRUE, from db/samples). GET says how many are left,
 * DELETE removes them. A sample route that real packages now use is kept.
 */
@RestController
@RequestMapping("/api/samples")
public class SampleDataController {

    public record SampleCounts(int routes, int packages) {
    }

    private final JdbcTemplate jdbc;

    public SampleDataController(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    @GetMapping
    public SampleCounts count() {
        return new SampleCounts(
                jdbc.queryForObject("SELECT COUNT(*) FROM routes WHERE sample = TRUE", Integer.class),
                jdbc.queryForObject("SELECT COUNT(*) FROM packages WHERE sample = TRUE", Integer.class));
    }

    @DeleteMapping
    @Transactional
    public SampleCounts remove() {
        int packages = jdbc.update("DELETE FROM packages WHERE sample = TRUE");
        int routes = jdbc.update("""
                DELETE FROM routes WHERE sample = TRUE
                AND NOT EXISTS (SELECT 1 FROM packages p WHERE p.route_id = routes.id)""");
        return new SampleCounts(routes, packages);
    }
}
