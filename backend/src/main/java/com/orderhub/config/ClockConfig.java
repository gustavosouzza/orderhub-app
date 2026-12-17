package com.orderhub.config;

import java.time.Clock;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

@Configuration
public class ClockConfig {

    /** Relógio injetável: os testes trocam por um relógio fixo para simular a passagem do tempo. */
    @Bean
    Clock clock() {
        return Clock.systemUTC();
    }
}
