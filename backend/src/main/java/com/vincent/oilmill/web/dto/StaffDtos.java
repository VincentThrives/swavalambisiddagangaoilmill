package com.vincent.oilmill.web.dto;

import jakarta.validation.constraints.*;

/** Request/response shapes for admin and super admin logins and team management. */
public final class StaffDtos {
    private StaffDtos() {}

    /** Returned by /api/admin/login and /api/superadmin/login. role: ADMIN or SUPER_ADMIN. */
    public record StaffSession(String token, String username, String name, String role) {}

    public record NewAdmin(
            @NotBlank(message = "Please enter the name") @Size(max = 80) String name,
            @NotBlank(message = "Please choose a username")
            @Pattern(regexp = "[A-Za-z0-9._-]{3,40}", message = "Username: 3 to 40 letters, numbers, dot, dash or underscore") String username,
            @NotBlank(message = "Please choose a password")
            @Size(min = 8, max = 72, message = "Password must be 8 to 72 characters") String password) {}

    public record UpdateAdmin(@Size(max = 80) String name, Boolean active) {}

    public record ResetPassword(
            @NotBlank(message = "Please choose a password")
            @Size(min = 8, max = 72, message = "Password must be 8 to 72 characters") String password) {}
}
