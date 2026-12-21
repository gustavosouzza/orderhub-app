package com.orderhub.notification;

import org.springframework.boot.context.properties.ConfigurationProperties;

/** Configuração dos e-mails: liga/desliga e o remetente ("Nome <email>"). */
@ConfigurationProperties(prefix = "app.mail")
public record EmailProperties(boolean enabled, String from) {
}
