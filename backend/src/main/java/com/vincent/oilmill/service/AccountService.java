package com.vincent.oilmill.service;

import com.vincent.oilmill.model.Address;
import com.vincent.oilmill.model.Customer;
import com.vincent.oilmill.model.CustomerOrder;
import com.vincent.oilmill.repo.AddressRepository;
import com.vincent.oilmill.repo.CustomerRepository;
import com.vincent.oilmill.repo.OrderRepository;
import com.vincent.oilmill.security.JwtService;
import com.vincent.oilmill.web.ApiException;
import com.vincent.oilmill.web.dto.AccountDtos.*;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Duration;
import java.time.Instant;
import java.util.List;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

/** Customer sign-up, login, profile and saved addresses. */
@Service
public class AccountService {
    private static final int MAX_FAILS = 5;
    private static final Duration LOCK = Duration.ofMinutes(15);
    private static final int MAX_ADDRESSES = 10;

    private final CustomerRepository customers;
    private final AddressRepository addresses;
    private final OrderRepository orders;
    private final PasswordEncoder encoder;
    private final JwtService jwt;
    /** Failed logins per mobile number, to slow down password guessing. */
    private final Map<String, Fails> fails = new ConcurrentHashMap<>();
    /** Hash checked when the number has no account, so timing doesn't reveal which numbers are registered. */
    private final String dummyHash;

    private record Fails(int count, Instant since) {}

    public AccountService(CustomerRepository customers, AddressRepository addresses, OrderRepository orders,
                          PasswordEncoder encoder, JwtService jwt) {
        this.customers = customers;
        this.addresses = addresses;
        this.orders = orders;
        this.encoder = encoder;
        this.jwt = jwt;
        this.dummyHash = encoder.encode("not-a-real-password-" + System.nanoTime());
    }

    @Transactional
    public Session register(Register r) {
        String phone = OrderService.normalisePhone(r.phone());
        if (customers.existsByPhone(phone)) {
            throw new ApiException(HttpStatus.CONFLICT, "An account with this mobile number already exists. Please log in.");
        }
        Customer c = new Customer();
        c.name = r.name().trim();
        c.phone = phone;
        c.email = blankToNull(r.email());
        c.passwordHash = encoder.encode(r.password());
        customers.save(c);
        return new Session(jwt.issueCustomer(c.id), c);
    }

    public Session login(Login l) {
        String phone;
        try {
            phone = OrderService.normalisePhone(l.phone());
        } catch (ApiException e) {
            throw new ApiException(HttpStatus.UNAUTHORIZED, "Wrong mobile number or password");
        }
        if (fails.size() > 10_000) fails.values().removeIf(x -> x.since().plus(LOCK).isBefore(Instant.now()));
        Fails f = fails.get(phone);
        if (f != null && f.count() >= MAX_FAILS && f.since().plus(LOCK).isAfter(Instant.now())) {
            throw new ApiException(HttpStatus.TOO_MANY_REQUESTS, "Too many wrong attempts. Please try again in 15 minutes.");
        }
        Customer c = customers.findByPhone(phone).orElse(null);
        boolean ok = encoder.matches(l.password(), c != null ? c.passwordHash : dummyHash) && c != null;
        if (!ok) {
            fails.merge(phone, new Fails(1, Instant.now()), (old, n) ->
                    old.since().plus(LOCK).isBefore(Instant.now()) ? n : new Fails(old.count() + 1, old.since()));
            throw new ApiException(HttpStatus.UNAUTHORIZED, "Wrong mobile number or password");
        }
        fails.remove(phone);
        return new Session(jwt.issueCustomer(c.id), c);
    }

    public Customer me(long id) {
        return customers.findById(id).orElseThrow(() -> new ApiException(HttpStatus.UNAUTHORIZED, "Please log in again"));
    }

    @Transactional
    public Customer updateProfile(long id, Profile p) {
        Customer c = me(id);
        c.name = p.name().trim();
        c.email = blankToNull(p.email());
        return customers.save(c);
    }

    @Transactional
    public void changePassword(long id, ChangePassword p) {
        Customer c = me(id);
        if (!encoder.matches(p.currentPassword(), c.passwordHash)) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Your current password is not correct");
        }
        c.passwordHash = encoder.encode(p.newPassword());
        customers.save(c);
    }

    public List<CustomerOrder> orders(long id) {
        return orders.findByCustomerIdOrderByCreatedAtDesc(id);
    }

    public List<Address> addresses(long id) {
        return addresses.findByCustomerIdOrderByIsDefaultDescIdAsc(id);
    }

    @Transactional
    public Address addAddress(long id, AddressIn in) {
        if (addresses.countByCustomerId(id) >= MAX_ADDRESSES) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "You can save up to " + MAX_ADDRESSES + " addresses");
        }
        Address a = new Address();
        a.customer = me(id);
        boolean first = addresses.countByCustomerId(id) == 0;
        apply(a, in);
        if (first) a.isDefault = true;
        if (a.isDefault) clearDefault(id);
        return addresses.save(a);
    }

    @Transactional
    public Address updateAddress(long id, long addressId, AddressIn in) {
        Address a = own(id, addressId);
        boolean wasDefault = a.isDefault;
        apply(a, in);
        if (a.isDefault && !wasDefault) clearDefault(id);
        if (wasDefault) a.isDefault = true; // keep one default; pick another to change it
        return addresses.save(a);
    }

    @Transactional
    public void deleteAddress(long id, long addressId) {
        Address a = own(id, addressId);
        addresses.delete(a);
        addresses.flush();
        if (a.isDefault) {
            addresses.findByCustomerIdOrderByIsDefaultDescIdAsc(id).stream().findFirst().ifPresent(n -> {
                n.isDefault = true;
                addresses.save(n);
            });
        }
    }

    private Address own(long id, long addressId) {
        return addresses.findByIdAndCustomerId(addressId, id)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Address not found"));
    }

    private void clearDefault(long id) {
        for (Address x : addresses.findByCustomerIdOrderByIsDefaultDescIdAsc(id)) {
            if (x.isDefault) {
                x.isDefault = false;
                addresses.save(x);
            }
        }
    }

    private static void apply(Address a, AddressIn in) {
        a.label = blankToNull(in.label());
        a.name = in.name().trim();
        a.phone = OrderService.normalisePhone(in.phone());
        a.address = in.address().trim();
        a.city = blankToNull(in.city());
        String pin = in.pincode().trim();
        if (!pin.matches("\\d{6}")) throw new ApiException(HttpStatus.BAD_REQUEST, "Enter a valid 6-digit pincode");
        a.pincode = pin;
        a.isDefault = in.isDefault();
    }

    private static String blankToNull(String s) {
        return s == null || s.isBlank() ? null : s.trim();
    }
}
