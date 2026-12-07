package com.error404.pms;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
public class HelloController {

    @GetMapping("/")
    public String home() {
        return "Server is running";
    }

    @GetMapping("/api/ping")
    public String ping() {
        return "pong";
    }
}