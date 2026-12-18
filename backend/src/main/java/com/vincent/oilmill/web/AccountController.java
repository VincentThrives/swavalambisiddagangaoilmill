package com.vincent.oilmill.web;

import com.vincent.oilmill.model.Address;
import com.vincent.oilmill.model.Customer;
import com.vincent.oilmill.model.CustomerOrder;
import com.vincent.oilmill.service.AccountService;
import com.vincent.oilmill.web.dto.AccountDtos.*;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;

/** Customer accounts. /api/auth/* is open; /api/me/* needs a customer token (see SecurityConfig). */
@RestController
@RequestMapping("/api")
public class AccountController {
    private final AccountService accounts;

    public AccountController(AccountService accounts) {
        this.accounts = accounts;
    }

    @PostMapping("/auth/register")
    @ResponseStatus(HttpStatus.CREATED)
    public Session register(@Valid @RequestBody Register r) {
        return accounts.register(r);
    }

    @PostMapping("/auth/login")
    public Session login(@Valid @RequestBody Login l) {
        return accounts.login(l);
    }

    @GetMapping("/me")
    public Customer me(Authentication auth) {
        return accounts.me(id(auth));
    }

    @PutMapping("/me")
    public Customer updateProfile(Authentication auth, @Valid @RequestBody Profile p) {
        return accounts.updateProfile(id(auth), p);
    }

    @PutMapping("/me/password")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void changePassword(Authentication auth, @Valid @RequestBody ChangePassword p) {
        accounts.changePassword(id(auth), p);
    }

    @GetMapping("/me/orders")
    public List<CustomerOrder> orders(Authentication auth) {
        return accounts.orders(id(auth));
    }

    @GetMapping("/me/addresses")
    public List<Address> addresses(Authentication auth) {
        return accounts.addresses(id(auth));
    }

    @PostMapping("/me/addresses")
    @ResponseStatus(HttpStatus.CREATED)
    public Address addAddress(Authentication auth, @Valid @RequestBody AddressIn in) {
        return accounts.addAddress(id(auth), in);
    }

    @PutMapping("/me/addresses/{addressId}")
    public Address updateAddress(Authentication auth, @PathVariable long addressId, @Valid @RequestBody AddressIn in) {
        return accounts.updateAddress(id(auth), addressId, in);
    }

    @DeleteMapping("/me/addresses/{addressId}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deleteAddress(Authentication auth, @PathVariable long addressId) {
        accounts.deleteAddress(id(auth), addressId);
    }

    /** Customer id from the token. Only customer tokens reach /api/me (enforced in SecurityConfig). */
    static long id(Authentication auth) {
        return Long.parseLong(auth.getName());
    }

    /** Customer id if the request carries a customer token, otherwise null (guest). */
    static Long customerIdOrNull(Authentication auth) {
        if (auth == null || auth.getAuthorities().stream().noneMatch(a -> a.getAuthority().equals("ROLE_CUSTOMER"))) {
            return null;
        }
        return Long.parseLong(auth.getName());
    }
}
