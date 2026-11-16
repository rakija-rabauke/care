package com.backend.backend;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.Map;

@RestController
@RequestMapping("/api")
public class RestTest {
    @GetMapping("/test")
    Map<String, String> test() {
        return Map.of("status", "ok");
    }
}
