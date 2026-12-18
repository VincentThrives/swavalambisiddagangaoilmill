package com.vincent.oilmill.security;

import com.vincent.oilmill.web.ApiException;
import org.junit.jupiter.api.Test;

import static org.assertj.core.api.Assertions.assertThatCode;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class LoginThrottleTest {

    private final LoginThrottle throttle = new LoginThrottle();

    @Test
    void fourWrongTriesStillAllowAnotherAttempt() {
        for (int i = 0; i < 4; i++) throttle.failed("staff:ravi");
        assertThatCode(() -> throttle.check("staff:ravi")).doesNotThrowAnyException();
    }

    @Test
    void fiveWrongTriesLockTheLogin() {
        for (int i = 0; i < 5; i++) throttle.failed("staff:ravi");
        assertThatThrownBy(() -> throttle.check("staff:ravi"))
                .isInstanceOf(ApiException.class)
                .hasMessageContaining("15 minutes");
    }

    @Test
    void aLockOnOneLoginDoesNotAffectAnother() {
        for (int i = 0; i < 5; i++) throttle.failed("staff:ravi");
        assertThatCode(() -> throttle.check("staff:manju")).doesNotThrowAnyException();
    }

    @Test
    void aSuccessfulLoginClearsTheCount() {
        for (int i = 0; i < 4; i++) throttle.failed("cust:9845012345");
        throttle.succeeded("cust:9845012345");
        for (int i = 0; i < 4; i++) throttle.failed("cust:9845012345");
        assertThatCode(() -> throttle.check("cust:9845012345")).doesNotThrowAnyException();
    }
}
