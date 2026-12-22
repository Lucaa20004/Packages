package com.pletl.pack;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;

@SpringBootApplication
public class PletlPackApplication {

	public static void main(String[] args) {
		// A connection string such as Neon's DATABASE_URL becomes the spring.datasource settings.
		DatabaseUrl.apply(System.getenv());
		SpringApplication.run(PletlPackApplication.class, args);
	}

}
