package ru.tmobile.generator;

import org.junit.jupiter.api.Test;
import org.springframework.boot.test.context.SpringBootTest;

@SpringBootTest(properties = {
		"generator.api-key=test-key",
		"backend.api.auth.jwt-secret=test-secret-key-with-at-least-32-bytes-length"
})
class GeneratorApplicationTests {

	@Test
	void contextLoads() {
	}

}
