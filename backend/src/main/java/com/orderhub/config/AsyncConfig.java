package com.orderhub.config;

import org.springframework.context.annotation.Configuration;
import org.springframework.scheduling.annotation.EnableAsync;

/** Liga o @Async: os e-mails saem em outra thread e não atrasam a resposta da API. */
@Configuration
@EnableAsync
public class AsyncConfig {
}
