package com.pletl.pack.route;

import com.pletl.pack.route.RouteDtos.RouteRequest;
import com.pletl.pack.route.RouteDtos.RouteView;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/routes")
public class RouteController {

    private final RouteService service;

    public RouteController(RouteService service) {
        this.service = service;
    }

    /** GET /api/routes?city=Munich lists only routes containing that city. */
    @GetMapping
    public List<RouteView> list(@RequestParam(required = false) String city) {
        return service.list(city);
    }

    @GetMapping("/{id}")
    public RouteView get(@PathVariable Long id) {
        return service.get(id);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public RouteView create(@RequestBody RouteRequest request) {
        return service.create(request);
    }

    @PutMapping("/{id}")
    public RouteView update(@PathVariable Long id, @RequestBody RouteRequest request) {
        return service.update(id, request);
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@PathVariable Long id) {
        service.delete(id);
    }
}
