package com.orderhub.notification;

import com.orderhub.order.OrderStatusChanged;
import jakarta.mail.MessagingException;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.mail.javamail.MimeMessageHelper;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Component;
import org.springframework.transaction.event.TransactionPhase;
import org.springframework.transaction.event.TransactionalEventListener;

/**
 * Envia um e-mail ao cliente a cada mudança de status do pedido.
 * <p>
 * Só roda depois do commit (o e-mail nunca fala de algo que foi desfeito) e em outra thread
 * (a API responde sem esperar o SMTP). Se o envio falhar, o erro vai para o log e o pedido segue normal.
 */
@Component
@ConditionalOnProperty(prefix = "app.mail", name = "enabled", havingValue = "true", matchIfMissing = true)
public class OrderEmailListener {

    private static final Logger log = LoggerFactory.getLogger(OrderEmailListener.class);

    private final OrderEmailComposer composer;
    private final JavaMailSender mailSender;
    private final EmailProperties properties;

    public OrderEmailListener(OrderEmailComposer composer, JavaMailSender mailSender, EmailProperties properties) {
        this.composer = composer;
        this.mailSender = mailSender;
        this.properties = properties;
    }

    @Async
    @TransactionalEventListener(phase = TransactionPhase.AFTER_COMMIT)
    public void onStatusChanged(OrderStatusChanged event) {
        try {
            OrderEmail email = composer.compose(event.orderId(), event.status());
            var message = mailSender.createMimeMessage();
            var helper = new MimeMessageHelper(message, true, "UTF-8");
            helper.setFrom(properties.from());
            helper.setTo(email.to());
            helper.setSubject(email.subject());
            helper.setText(email.text(), email.html());
            mailSender.send(message);
            log.info("E-mail '{}' enviado para {}", email.subject(), email.to());
        } catch (MessagingException | RuntimeException ex) {
            log.warn("Não foi possível enviar o e-mail do pedido {} ({}): {}",
                    event.orderId(), event.status(), ex.getMessage());
        }
    }
}
