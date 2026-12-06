package ru.tmobile.generator.config;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import org.junit.jupiter.api.Test;

class BackendAuthPropertiesTest {

    @Test
    void rejectsBlankJwtSecret() {
        BackendAuthProperties properties = new BackendAuthProperties();
        properties.setJwtSecret("  ");

        assertThatThrownBy(properties::validate)
                .isInstanceOf(IllegalStateException.class)
                .hasMessageContaining("JWT_SECRET");
    }

    @Test
    void acceptsConfiguredSecret() {
        BackendAuthProperties properties = new BackendAuthProperties();
        properties.setJwtSecret("some-secret");

        properties.validate();

        assertThat(properties.getServiceUserId()).isEqualTo(1L);
        assertThat(properties.getServiceRole()).isEqualTo("ADMIN");
    }
}