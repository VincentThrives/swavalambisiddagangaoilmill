package com.vincent.oilmill.web.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record EnquiryRequest(
        @NotBlank(message = "Please enter your name") @Size(max = 80) String name,
        @NotBlank(message = "Please enter your mobile number") String phone,
        @Size(max = 40) String kind,
        @NotBlank(message = "Please write a message") @Size(max = 2000) String message) {}
