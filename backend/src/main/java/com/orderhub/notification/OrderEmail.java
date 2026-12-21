package com.orderhub.notification;

/** E-mail pronto para envio: destinatário, assunto e corpo em HTML e em texto puro. */
public record OrderEmail(String to, String subject, String html, String text) {
}
