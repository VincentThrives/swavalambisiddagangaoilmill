package com.vincent.oilmill.web.dto;

import com.vincent.oilmill.model.Customer;
import jakarta.validation.constraints.*;

/** Request/response shapes for customer accounts. */
public final class AccountDtos {
    private AccountDtos() {}

    public record Register(
            @NotBlank(message = "Please enter your name") @Size(max = 80) String name,
            @NotBlank(message = "Please enter your mobile number") String phone,
            @Email(message = "Enter a valid email") @Size(max = 120) String email,
            @NotBlank(message = "Please choose a password")
            @Size(min = 8, max = 72, message = "Password must be 8 to 72 characters") String password) {}

    public record Login(
            @NotBlank(message = "Please enter your mobile number") String phone,
            @NotBlank(message = "Please enter your password") String password) {}

    public record Profile(
            @NotBlank(message = "Please enter your name") @Size(max = 80) String name,
            @Email(message = "Enter a valid email") @Size(max = 120) String email) {}

    public record ChangePassword(
            @NotBlank(message = "Enter your current password") String currentPassword,
            @NotBlank(message = "Choose a new password")
            @Size(min = 8, max = 72, message = "Password must be 8 to 72 characters") String newPassword) {}

    public record AddressIn(
            @Size(max = 30) String label,
            @NotBlank(message = "Please enter the name") @Size(max = 80) String name,
            @NotBlank(message = "Please enter the mobile number") String phone,
            @NotBlank(message = "Please enter the address") @Size(max = 600) String address,
            @Size(max = 60) String city,
            @NotBlank(message = "Please enter the pincode") String pincode,
            boolean isDefault) {}

    public record Session(String token, Customer customer) {}
}
