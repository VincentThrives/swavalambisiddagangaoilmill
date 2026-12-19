package com.vincent.oilmill.web.dto;

import com.vincent.oilmill.model.CustomerOrder;
import jakarta.validation.Valid;
import jakarta.validation.constraints.*;

import java.util.List;

public record PlaceOrderRequest(
        @NotBlank(message = "Please enter your name") @Size(max = 80) String name,
        @NotBlank(message = "Please enter your mobile number") String phone,
        @Email(message = "Enter a valid email") String email,
        @Size(max = 600) String address,
        @Size(max = 60) String city,
        String pincode,
        CustomerOrder.Fulfilment fulfilment,
        CustomerOrder.Gateway gateway,
        @Size(max = 600) String notes,
        @NotEmpty(message = "Your cart is empty") @Size(max = 30) List<@NotNull(message = "Invalid request") @Valid Line> items) {

    public record Line(@NotNull Long variantId,
                       @Min(value = 1, message = "Quantity must be at least 1")
                       @Max(value = 50, message = "For more than 50 cans, please send a bulk enquiry") int qty) {}
}
